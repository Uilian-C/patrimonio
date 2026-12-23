/* Regras do conector: as mesmas que o formulário "Novo lançamento" do app usa ao gravar.
   Nada aqui fala com o banco: recebe os dados já lidos e devolve o que gravar.
   A fatura do cartão fica vazia, como no app ("deixe vazio para calcular"):
   o próprio app decide em qual fatura a compra cai, pelo vencimento do cartão. */
const { CATS, CATR, SUBS, CORES, PESSOAS } = require('./padroes');

const r2 = v => Math.round((+v || 0) * 100) / 100;
const norm = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').trim().toLowerCase();
const RE_DIA = /^\d{4}-\d{2}-\d{2}$/, RE_MES = /^\d{4}-\d{2}$/;

/* hoje no fuso do usuário (o app usa a data local do celular) */
function hoje(agora) {
  const p = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(agora || new Date());
  const g = t => p.find(x => x.type === t).value;
  return `${g('year')}-${g('month')}-${g('day')}`;
}
const diaValido = d => RE_DIA.test(d) && !isNaN(new Date(d + 'T12:00:00Z')) && new Date(d + 'T12:00:00Z').toISOString().slice(0, 10) === d;

class ErroUso extends Error {}
const erro = m => { throw new ErroUso(m); };

function cfgDe(raw) {
  const c = Object.assign({ pessoas: PESSOAS, eu: 'p1' }, raw || {});
  c.tags = c.tags || [];
  return c;
}
const eu = cfg => cfg.eu;
const outra = cfg => (cfg.pessoas || []).find(p => p.id !== cfg.eu) || null;

function catList(cfg, tipo) {
  const c = cfg.cats && cfg.cats[tipo];
  if (c && c.length) return c.map(x => ({ nome: x.nome, subs: (x.subs || []).slice(), oculta: !!x.oculta }));
  return (tipo === 'receita' ? CATR : CATS).map(n => ({ nome: n, subs: (SUBS[n] || []).slice(), oculta: false }));
}

const ativos = L => (L || []).filter(x => x.ativo !== false);

/* resumo do que existe, para escolher conta, cartão, categoria e etiqueta certos */
function contexto(D) {
  const cfg = cfgDe(D.cfg), o = outra(cfg), me = (cfg.pessoas || []).find(p => p.id === cfg.eu);
  const dono = id => id === 'casal' ? 'casal' : id === cfg.eu ? 'eu' : o && id === o.id ? 'outra pessoa' : id || '';
  const padr = ((cfg.padrao || {}).conta) || '';
  return {
    eu: me ? me.nome : '',
    outra_pessoa: o ? o.nome : '',
    contas: ativos(D.contas).map(a => ({ id: a.id, nome: a.nome, tipo: a.tipo || 'corrente', dono: dono(a.dono), padrao: a.id === padr || undefined })),
    cartoes: ativos(D.cartoes).map(c => ({ id: c.id, nome: c.nome + (c.final ? ' ·' + c.final : ''), dono: dono(c.dono), fechamento: c.fechamento || undefined, vencimento: c.vencimento || undefined })),
    categorias: {
      despesa: catList(cfg, 'despesa').filter(x => !x.oculta).map(x => ({ nome: x.nome, subcategorias: x.subs })),
      receita: catList(cfg, 'receita').filter(x => !x.oculta).map(x => ({ nome: x.nome, subcategorias: x.subs }))
    },
    etiquetas: cfg.tags.map(t => t.nome),
    hoje: hoje(D.agora)
  };
}

/* categoria e subcategoria do jeito que estão no app (aceita sem acento e em minúsculas) */
function resolverCat(cfg, tipo, catNome, subNome) {
  const cats = catList(cfg, tipo);
  const cat = cats.find(c => norm(c.nome) === norm(catNome)) || erro(`categoria de ${tipo} não existe: ${catNome}. Opções: ${cats.filter(c => !c.oculta).map(c => c.nome).join(', ')}`);
  let sub = '';
  if (subNome) sub = cat.subs.find(s => norm(s) === norm(subNome)) || erro(`subcategoria não existe em ${cat.nome}: ${subNome}. Opções: ${cat.subs.join(', ') || 'nenhuma'}`);
  return { cat: cat.nome, sub, subs: cat.subs };
}
/* etiquetas: reaproveita a grafia que já existe; as novas entram em config/app como o app faz */
function normTags(cfg, lista) {
  const tags = [];
  (lista || []).map(t => String(t).replace(/^#/, '').trim()).filter(Boolean).forEach(t => {
    const ex = cfg.tags.find(x => norm(x.nome) === norm(t)), nome = ex ? ex.nome : t;
    if (!tags.includes(nome)) tags.push(nome);
  });
  return tags;
}

/* um item pedido pelo Claude -> o documento que o app gravaria em lanc/ */
function montarLanc(it, D, agora) {
  const cfg = cfgDe(D.cfg), quando = (agora || new Date()).toISOString();
  const contas = ativos(D.contas), cartoes = ativos(D.cartoes);
  const tipoIn = it.tipo === 'transferencia' ? 'transf' : it.tipo;
  if (!['despesa', 'receita', 'transf'].includes(tipoIn)) erro('tipo deve ser despesa, receita ou transferencia');
  const data = it.data || hoje(agora);
  if (!diaValido(data)) erro(`data inválida: ${it.data} (use AAAA-MM-DD)`);
  const v = +it.valor;
  if (!isFinite(v) || v <= 0) erro('valor deve ser maior que zero');
  const desc = String(it.descricao || '').trim();
  const achaConta = id => contas.find(a => a.id === id) || erro(`conta não encontrada ou inativa: ${id}. Use patrimonio_contexto para ver os ids.`);
  const achaCartao = id => cartoes.find(c => c.id === id) || erro(`cartão não encontrado ou inativo: ${id}. Use patrimonio_contexto para ver os ids.`);

  if (tipoIn === 'transf') {
    if (!it.conta_id || !it.destino_id) erro('transferência precisa de conta_id (origem) e destino_id');
    if (it.conta_id === it.destino_id) erro('origem e destino da transferência são a mesma conta');
    achaConta(it.conta_id); achaConta(it.destino_id);
    return { doc: { tipo: 'transf', data, valor: r2(v), desc: desc || 'Transferência', atualizadoEm: quando, conta: it.conta_id, destino: it.destino_id, origem: 'conector', criadoEm: quando }, tags: [] };
  }

  if (!desc) erro('descricao é obrigatória');
  if (!!it.conta_id === !!it.cartao_id) erro('informe conta_id ou cartao_id (um dos dois)');
  const noCartao = !!it.cartao_id;
  if (noCartao) achaCartao(it.cartao_id); else achaConta(it.conta_id);

  const { cat, sub } = resolverCat(cfg, tipoIn, it.categoria || 'Outros', it.subcategoria);

  let divisao = 'pessoal';
  if (tipoIn === 'despesa') {
    if (!['comum', 'pessoal'].includes(it.divisao)) erro('divisao deve ser comum ou pessoal');
    divisao = it.divisao;
  }

  const n = noCartao && tipoIn === 'despesa' ? Math.round(+it.parcelas || 1) : 1;
  if (n < 1 || n > 48) erro('parcelas deve ficar entre 1 e 48');
  if (!noCartao && +it.parcelas > 1) erro('parcelado fora do cartão vira uma série no app; lance pelo app ou como lançamentos separados');
  const k = noCartao ? Math.min(Math.max(Math.round(+it.parcela_atual || 1), 1), n) : 1;
  const valor = n > 1 && it.valor_e !== 'parcela' ? r2(v / n) : r2(v);
  if (it.fatura && !(noCartao && RE_MES.test(it.fatura))) erro('fatura só vale para cartão, no formato AAAA-MM');
  if (noCartao && it.pendente) erro('compra no cartão não fica pendente: ela entra na fatura');
  if (it.pago_para_outra_pessoa && !outra(cfg)) erro('não há segunda pessoa cadastrada no app');

  /* etiquetas: reaproveita a grafia que já existe; as novas entram em config/app como o app faz */
  const tags = normTags(cfg, it.etiquetas);

  const doc = { tipo: tipoIn, data, valor, desc, atualizadoEm: quando,
    cartao: noCartao ? it.cartao_id : '', conta: noCartao ? '' : it.conta_id, parcelas: n, parcela: k,
    divisao, categoria: cat, subcategoria: sub, tags, fatura: noCartao ? (it.fatura || '') : '', obs: String(it.obs || '').trim() };
  if (!noCartao && it.pendente) doc.pend = true;
  if (it.pago_para_outra_pessoa && tipoIn === 'despesa') doc.para = outra(cfg).id;
  doc.origem = 'conector'; doc.criadoEm = quando;
  return { doc, tags };
}

/* em qual fatura (mês do vencimento) a 1ª parcela cai: mesmo cálculo de baseDue() do app */
const { baseDue: faturaPrevista, ymAdd } = require('./calendario');

/* etiquetas que ainda não existem em config/app, com a cor que o app daria */
function tagsNovas(cfgRaw, nomes) {
  const atual = cfgDe(cfgRaw).tags, novos = [];
  nomes.forEach(n => { if (!atual.some(x => x.nome === n) && !novos.includes(n)) novos.push(n); });
  return novos.map((n, i) => ({ nome: n, cor: CORES[(atual.length + i) % CORES.length] }));
}

/* mesmo cálculo de saldoConta() do app. Em conta de benefício, as recargas automáticas não entram aqui */
const isAbat = x => x && x.tipo === 'abat';
const abForma = x => x && x.forma === 'entrada' ? 'entrada' : 'abat';
const acD = x => isAbat(x) && abForma(x) === 'abat' ? (x.pago ? (x.pagoEm || x.data || '') : '') : (x.data || '');
function saldoConta(a, D, ate) {
  let s = +a.saldoIni || 0; const lim = ate || hoje(D.agora);
  (D.lanc || []).forEach(l => {
    if ((l.data || '') > lim || l.pend) return; const t = l.tipo || 'despesa', v = +l.valor || 0;
    if (l.conta === a.id) { if (t === 'receita' || t === 'ajuste') s += v; else if (t === 'despesa' || t === 'transf' || t === 'pagfat') s -= v; }
    if (t === 'transf' && l.destino === a.id) s += v;
  });
  (D.acertos || []).forEach(x => { const xd = acD(x); if (x.conta !== a.id || !xd || xd > lim) return; const v = +x.valor || 0; if (x.para === a.dono) s += v; else if (x.de === a.dono) s -= v; });
  return r2(s);
}
function saldos(D, contaId) {
  const L = ativos(D.contas).filter(a => !contaId || a.id === contaId);
  if (contaId && !L.length) erro(`conta não encontrada ou inativa: ${contaId}`);
  return L.map(a => ({ id: a.id, nome: a.nome, tipo: a.tipo || 'corrente', saldo: saldoConta(a, D), aviso: a.tipo === 'beneficio' ? 'recargas automáticas do benefício não entram neste número; confira no app' : undefined }));
}

/* lista de lançamentos com filtros simples, mais recentes primeiro */
function listar(D, f) {
  f = f || {};
  const de = f.de || '', ate = f.ate || '', txt = norm(f.texto), tag = norm(f.etiqueta), lim = Math.min(Math.max(+f.limite || 30, 1), 200);
  [de, ate].forEach(d => { if (d && !diaValido(d)) erro(`data inválida: ${d}`); });
  const nm = (L, id) => (L.find(x => x.id === id) || {}).nome || '';
  const out = (D.lanc || []).filter(l => (!de || (l.data || '') >= de) && (!ate || (l.data || '') <= ate)
    && (!f.conta_id || l.conta === f.conta_id || l.destino === f.conta_id) && (!f.cartao_id || l.cartao === f.cartao_id)
    && (!txt || norm(l.desc).includes(txt) || norm(l.obs).includes(txt)) && (!tag || (l.tags || []).some(t => norm(t) === tag))
    && (!f.so_conector || l.origem === 'conector' || l.origem === 'claude'))
    .sort((a, b) => (b.data || '').localeCompare(a.data || '') || (b.criadoEm || '').localeCompare(a.criadoEm || ''));
  return { total: out.length, itens: out.slice(0, lim).map(l => ({ id: l.id, data: l.data, tipo: l.tipo, descricao: l.desc, valor: +l.valor || 0,
    conta: l.conta ? nm(D.contas, l.conta) : undefined, destino: l.destino ? nm(D.contas, l.destino) : undefined, cartao: l.cartao ? nm(D.cartoes, l.cartao) : undefined,
    parcelas: l.parcelas > 1 ? `${l.parcela || 1}/${l.parcelas}` : undefined, divisao: l.divisao, categoria: l.categoria, subcategoria: l.subcategoria || undefined,
    etiquetas: (l.tags || []).length ? l.tags : undefined, pendente: l.pend || undefined, para_outra_pessoa: !!l.para || undefined, obs: l.obs || undefined, via_conector: (l.origem === 'conector' || l.origem === 'claude') ? ((l.conector || {}).cliente || 'claude') : undefined })) };
}

module.exports = { resolverCat, normTags, erro, norm, diaValido, outra, ativos, faturaPrevista, ymAdd, ErroUso, hoje, cfgDe, catList, contexto, montarLanc, tagsNovas, saldoConta, saldos, listar, r2 };
