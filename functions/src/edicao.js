/* Editar lançamentos e contas fixas (recorrentes) com as regras do app.
   Nada aqui grava: cada função devolve o que mudar (antes/depois), os avisos e os documentos a gravar. */
const R = require('./regras');
const K = require('./calendario');
const { erro, norm, r2 } = R;

const RE_MES = /^\d{4}-\d{2}$/;
const ativos = L => (L || []).filter(x => x.ativo !== false);
const nomeDe = (L, id) => ((L || []).find(x => x.id === id) || {}).nome || id || '';
const mostra = v => Array.isArray(v) ? (v.length ? v.join(', ') : '(nenhuma)') : (v === '' || v === undefined || v === null ? '(vazio)' : v);
function diffs(antes, depois, rotulos, fmt) {
  const out = [];
  Object.keys(rotulos).forEach(k => {
    const a = antes[k], d = depois[k];
    if (JSON.stringify(a ?? '') !== JSON.stringify(d ?? '')) out.push({ campo: rotulos[k], antes: mostra(fmt ? fmt(k, a) : a), depois: mostra(fmt ? fmt(k, d) : d) });
  });
  return out;
}

/* ===================== lançamentos ===================== */
const ROT_L = { data: 'data', valor: 'valor', desc: 'descrição', categoria: 'categoria', subcategoria: 'subcategoria', divisao: 'divisão', tags: 'etiquetas', obs: 'obs', conta: 'conta', cartao: 'cartão', fatura: 'fatura forçada', destino: 'destino' };
const CAMPOS_PARCELA = ['valor', 'desc', 'categoria', 'subcategoria', 'divisao', 'tags', 'obs'];

/* aplica os campos pedidos sobre uma cópia do lançamento e valida */
function aplicarCampos(l, it, D, cfg) {
  const n = JSON.parse(JSON.stringify(l)); delete n.id;
  const tipo = l.tipo || 'despesa';
  if (it.data !== undefined) { if (!R.diaValido(it.data)) erro(`data inválida: ${it.data} (use AAAA-MM-DD)`); n.data = it.data; }
  if (it.valor !== undefined) { if (!(+it.valor > 0)) erro('valor deve ser maior que zero'); n.valor = r2(it.valor); }
  if (it.descricao !== undefined) { const d = String(it.descricao).trim(); if (!d && tipo !== 'transf') erro('descricao não pode ficar vazia'); n.desc = d || 'Transferência'; }
  if (it.obs !== undefined) n.obs = String(it.obs).trim();
  if (tipo === 'transf') {
    ['categoria', 'subcategoria', 'divisao', 'etiquetas', 'cartao_id', 'fatura'].forEach(k => { if (it[k] !== undefined) erro(`em transferência só dá para mudar data, valor, descrição, obs, conta_id e destino_id`); });
    if (it.conta_id !== undefined) { ativos(D.contas).some(a => a.id === it.conta_id) || erro(`conta não encontrada ou inativa: ${it.conta_id}`); n.conta = it.conta_id; }
    if (it.destino_id !== undefined) { ativos(D.contas).some(a => a.id === it.destino_id) || erro(`conta não encontrada ou inativa: ${it.destino_id}`); n.destino = it.destino_id; }
    if (n.conta === n.destino) erro('origem e destino da transferência são a mesma conta');
    return n;
  }
  if (it.destino_id !== undefined) erro('destino_id só vale para transferência');
  if (it.categoria !== undefined || it.subcategoria !== undefined) {
    const catNome = it.categoria !== undefined ? it.categoria : (l.categoria || 'Outros');
    const sub = it.subcategoria !== undefined ? it.subcategoria : (it.categoria !== undefined ? '' : l.subcategoria);
    const c = R.resolverCat(cfg, tipo, catNome, sub);
    n.categoria = c.cat; n.subcategoria = c.sub;
  }
  if (it.divisao !== undefined) {
    if (tipo !== 'despesa') erro('receita é sempre pessoal: divisao só vale para despesa');
    if (!['comum', 'pessoal'].includes(it.divisao)) erro('divisao deve ser comum ou pessoal');
    n.divisao = it.divisao;
  }
  if (it.etiquetas !== undefined) n.tags = R.normTags(cfg, it.etiquetas);
  if (it.conta_id && it.cartao_id) erro('informe conta_id ou cartao_id, não os dois');
  if (it.cartao_id !== undefined && it.cartao_id) {
    ativos(D.cartoes).some(c => c.id === it.cartao_id) || erro(`cartão não encontrado ou inativo: ${it.cartao_id}`);
    if (tipo === 'receita' && +l.parcelas > 1) erro('receita não fica parcelada no cartão');
    if (!l.cartao) { delete n.pend; delete n.venc; delete n.pagoEm; delete n.lemb; n.parcelas = 1; n.parcela = 1; }
    n.cartao = it.cartao_id; n.conta = '';
  }
  if (it.conta_id !== undefined && it.conta_id) {
    ativos(D.contas).some(a => a.id === it.conta_id) || erro(`conta não encontrada ou inativa: ${it.conta_id}`);
    if (l.cartao && +l.parcelas > 1) erro('compra parcelada no cartão não pode ir para uma conta; lance de novo pelo app');
    if (l.cartao) { n.fatura = ''; delete n.ovr; n.parcelas = 1; n.parcela = 1; }
    n.conta = it.conta_id; n.cartao = '';
  }
  if (it.fatura !== undefined) {
    if (!n.cartao) erro('fatura forçada só vale para compra no cartão');
    if (it.fatura && !RE_MES.test(it.fatura)) erro('fatura no formato AAAA-MM (ou vazio para o app calcular)');
    n.fatura = it.fatura || '';
  }
  /* pago com data de vencimento guardada: o app grava pagoEm igual à data */
  if (it.data !== undefined && n.venc && n.pagoEm) n.pagoEm = n.data;
  return n;
}

/* qual parcela o app abre por padrão: a primeira em fatura ainda não paga (serieInfo) */
function parcelaPadrao(l, c, F) {
  const y0 = K.baseDue(l, c), k0 = +l.parcela || 1;
  for (let n = k0; n <= +l.parcelas; n++) if (!F.paga(c.id, K.ymAdd(y0, n - k0))) return n;
  return +l.parcelas;
}

function editarLanc(it, D, ctx) {
  const l = (D.lanc || []).find(x => x.id === it.id) || erro(`lançamento não encontrado: ${it.id}`);
  const tipo = l.tipo || 'despesa';
  if (!['despesa', 'receita', 'transf'].includes(tipo)) erro(`lançamento do tipo ${tipo} (pagamento de fatura ou ajuste) se edita pelo app`);
  const cfg = R.cfgDe(D.cfg), F = K.faturas(D), avisos = [];
  const novo = aplicarCampos(l, it, D, cfg);
  const fmt = (k, v) => k === 'conta' || k === 'destino' ? (v ? nomeDe(D.contas, v) : '') : k === 'cartao' ? (v ? nomeDe(D.cartoes, v) : '') : v;
  const cOld = l.cartao ? (D.cartoes || []).find(c => c.id === l.cartao) : null;
  const parcelado = !!(l.cartao && +l.parcelas > 1);
  let doc, mud, escopo = null;

  if (parcelado) {
    const mudou = diffs(Object.assign({}, l, { id: undefined }), novo, ROT_L);
    if (mudou.length && !it.escopo) erro(`compra parcelada em ${l.parcelas}x: diga o escopo ("parcela", "restantes" ou "compra")`);
    escopo = it.escopo || 'compra';
    if (!['parcela', 'restantes', 'compra'].includes(escopo)) erro('escopo deve ser parcela, restantes ou compra');
    const k0 = +l.parcela || 1, N = +l.parcelas, y0 = K.baseDue(l, cOld);
    if (escopo === 'compra') {
      doc = Object.assign({}, novo); delete doc.ovr;
      if (l.ovr && Object.keys(l.ovr).length) avisos.push('esta compra tinha ajustes em parcelas isoladas; com escopo "compra" eles são substituídos pelos novos valores');
      mud = diffs(l, doc, ROT_L, fmt);
      if (it.valor !== undefined) avisos.push(`valor é o de cada parcela: ${N}x de ${r2(doc.valor)} (total ${r2(doc.valor * (N - k0 + 1))} das parcelas ${k0} a ${N})`);
      const cNew = (D.cartoes || []).find(c => c.id === doc.cartao), y1 = K.baseDue(doc, cNew);
      if (cOld && cNew && (y0 !== y1 || cOld.id !== cNew.id)) avisos.push(`a 1ª parcela muda da fatura ${y0} (${cOld.nome}) para ${y1} (${cNew.nome})`);
      const pagas = [];
      for (let j = k0; j <= N; j++) { const ym = K.ymAdd(y0, j - k0); if (cOld && F.paga(cOld.id, ym)) pagas.push(`${j}/${N} (fatura ${ym})`); }
      if (pagas.length && mud.some(m => ['valor', 'data', 'cartão', 'fatura forçada'].includes(m.campo))) avisos.push(`mexe em fatura já paga: parcelas ${pagas.join(', ')}`);
    } else {
      const proibidos = ['data', 'conta', 'cartao', 'fatura'].filter(k => JSON.stringify(l[k] ?? '') !== JSON.stringify(novo[k] ?? ''));
      if (proibidos.length) erro(`data, conta, cartão e fatura só mudam com escopo "compra"`);
      const j0 = it.numero_parcela ? +it.numero_parcela : parcelaPadrao(l, cOld, F);
      if (!(j0 >= k0 && j0 <= N)) erro(`numero_parcela deve ficar entre ${k0} e ${N}`);
      const ate = escopo === 'parcela' ? j0 : N, ov = JSON.parse(JSON.stringify(l.ovr || {})), diff = {};
      CAMPOS_PARCELA.forEach(k => { if (JSON.stringify(novo[k] ?? '') !== JSON.stringify(l[k] ?? '')) diff[k] = novo[k]; });
      for (let j = j0; j <= ate; j++) ov[j] = Object.assign({}, ov[j] || {}, diff);
      doc = Object.assign({}, l); delete doc.id; doc.ovr = ov;
      const efetivo = Object.assign({}, l, (l.ovr || {})[j0] || {});
      mud = diffs(efetivo, Object.assign({}, efetivo, diff), ROT_L, fmt).map(m => Object.assign(m, { parcelas: escopo === 'parcela' ? `${j0}/${N}` : `${j0} a ${N}` }));
      const pagas = [];
      for (let j = j0; j <= ate; j++) { const ym = K.ymAdd(y0, j - k0); if (F.paga(cOld.id, ym)) pagas.push(`${j}/${N} (fatura ${ym})`); }
      if (pagas.length && diff.valor !== undefined) avisos.push(`mexe em fatura já paga: parcelas ${pagas.join(', ')}`);
    }
  } else {
    if (it.escopo && it.escopo !== 'compra') erro('escopo só vale para compra parcelada no cartão');
    doc = novo; mud = diffs(l, doc, ROT_L, fmt);
    const cNew = doc.cartao ? (D.cartoes || []).find(c => c.id === doc.cartao) : null;
    const y0 = cOld ? K.baseDue(l, cOld) : null, y1 = cNew ? K.baseDue(doc, cNew) : null;
    if ((y0 || y1) && (y0 !== y1 || (cOld || {}).id !== (cNew || {}).id)) avisos.push(`fatura muda: ${y0 ? `${y0} (${cOld.nome})` : 'fora do cartão'} → ${y1 ? `${y1} (${cNew.nome})` : 'fora do cartão'}`);
    const pagas = [cOld && y0 && F.paga(cOld.id, y0) ? `${y0} (${cOld.nome})` : null, cNew && y1 && (y1 !== y0 || cNew !== cOld) && F.paga(cNew.id, y1) ? `${y1} (${cNew.nome})` : null].filter(Boolean);
    if (pagas.length && mud.some(m => ['valor', 'data', 'cartão', 'conta', 'fatura forçada'].includes(m.campo))) avisos.push(`mexe em fatura já paga: ${pagas.join(', ')}`);
    if (!l.cartao && !l.pend && mud.some(m => ['valor', 'data', 'conta'].includes(m.campo))) avisos.push('já está efetivado na conta: o saldo muda');
  }
  if (l.rec) avisos.push('veio de uma conta fixa: a mudança vale só para este mês; para os próximos use patrimonio_recorrente_editar');
  if (!mud.length) erro('nada para mudar: os valores pedidos já são os atuais');
  doc.atualizadoEm = ctx.quando;
  doc.conector = { cliente: ctx.cliente, acao: 'editar', em: ctx.quando };
  return { alvo: 'lanc/' + l.id, versao: l.atualizadoEm || l.criadoEm || '', doc, tags: doc.tags || [],
    resumo: { id: l.id, descricao: l.desc, escopo: escopo || undefined, mudancas: mud, avisos: avisos.length ? avisos : undefined } };
}

/* ===================== contas fixas (recorrentes) ===================== */
const ROT_R = { nome: 'descrição', valor: 'valor', regra: 'dia', conta: 'conta', cartao: 'cartão', categoria: 'categoria', subcategoria: 'subcategoria', divisao: 'divisão', tags: 'etiquetas', ativo: 'ativa', varia: 'valor varia', inicio: 'início', fim: 'fim' };
const UTIL = { fixo: '', antecipa: 'antes', ultimo_dia_util: 'ult' };
const regra = r => K.recDiaTxt(r);
const fmtR = D => (k, v) => k === 'conta' ? (v ? nomeDe(D.contas, v) : '') : k === 'cartao' ? (v ? nomeDe(D.cartoes, v) : '') : k === 'ativo' ? (v === false ? 'pausada' : 'ativa') : k === 'varia' ? (v ? 'sim' : 'não') : v;
const comRegra = r => Object.assign({}, r, { regra: regra(r) });

function resumoRec(r, D) {
  const desde = R.hoje(D.agora).slice(0, 7), prox = r.ativo === false ? [] : K.proximas(r, D, 1, desde);
  return { id: r.id, tipo: r.tipo || 'despesa', descricao: r.nome, valor: K.recV(r, D.lanc), valor_varia: r.varia || undefined, dia: regra(r),
    conta: r.conta ? nomeDe(D.contas, r.conta) : undefined, conta_id: r.conta || undefined, cartao: r.cartao ? nomeDe(D.cartoes, r.cartao) : undefined, cartao_id: r.cartao || undefined,
    categoria: r.categoria || undefined, subcategoria: r.subcategoria || undefined, divisao: (r.tipo || 'despesa') === 'despesa' ? (r.divisao || 'pessoal') : undefined,
    etiquetas: (r.tags || []).length ? r.tags : undefined, ativa: r.ativo !== false,
    parcelas: r.parcelas ? `${r.parcelas}x, de ${r.inicio || '?'} a ${r.fim || '?'}` : undefined, meses: (r.meses || []).length ? r.meses : undefined, fim: !r.parcelas && r.fim ? r.fim : undefined,
    proxima: r.ativo === false ? 'pausada' : (prox[0] || 'nenhuma prevista') };
}
function listarRec(D, f) {
  f = f || {};
  const t = norm(f.texto);
  return (D.recs || []).filter(r => (f.incluir_pausadas || r.ativo !== false) && (!t || norm(r.nome).includes(t)))
    .sort((a, b) => (a.ativo === false) - (b.ativo === false) || (+a.dia || 0) - (+b.dia || 0) || String(a.nome).localeCompare(String(b.nome)))
    .map(r => resumoRec(r, D));
}

/* aplica os campos de dia, valor, conta etc. sobre uma conta fixa e valida */
function aplicarRec(base, it, D, cfg) {
  const n = JSON.parse(JSON.stringify(base)); delete n.id;
  const tipo = n.tipo || 'despesa';
  if (it.descricao !== undefined) { const d = String(it.descricao).trim(); if (!d) erro('descricao não pode ficar vazia'); n.nome = d; }
  if (it.valor !== undefined) { if (!(+it.valor > 0)) erro('valor deve ser maior que zero'); n.valor = r2(it.valor); }
  if (it.regra_dia !== undefined) { if (!(it.regra_dia in UTIL)) erro('regra_dia deve ser fixo, antecipa ou ultimo_dia_util'); n.util = UTIL[it.regra_dia]; if (n.util === 'ult') n.dia = 31; }
  if (it.dia !== undefined) { const d = Math.round(+it.dia); if (!(d >= 1 && d <= 31)) erro('dia deve ficar entre 1 e 31'); if (n.util === 'ult' && it.regra_dia === undefined) n.util = ''; n.dia = d; }
  if (it.conta_id && it.cartao_id) erro('informe conta_id ou cartao_id, não os dois');
  if (it.cartao_id) {
    if (tipo === 'receita') erro('receita fixa não vai no cartão');
    const c = ativos(D.cartoes).find(x => x.id === it.cartao_id) || erro(`cartão não encontrado ou inativo: ${it.cartao_id}`);
    n.cartao = c.id; n.conta = ''; n.dono = c.dono || n.dono;
  }
  if (it.conta_id) { const a = ativos(D.contas).find(x => x.id === it.conta_id) || erro(`conta não encontrada ou inativa: ${it.conta_id}`); n.conta = a.id; n.cartao = ''; delete n.isentaUso; n.dono = a.dono || n.dono; }
  if (it.categoria !== undefined || it.subcategoria !== undefined) {
    const c = R.resolverCat(cfg, tipo, it.categoria !== undefined ? it.categoria : (n.categoria || 'Outros'), it.subcategoria !== undefined ? it.subcategoria : (it.categoria !== undefined ? '' : n.subcategoria));
    n.categoria = c.cat; n.subcategoria = c.sub;
  }
  if (it.divisao !== undefined) { if (tipo !== 'despesa') erro('receita é sempre pessoal: divisao só vale para despesa'); if (!['comum', 'pessoal'].includes(it.divisao)) erro('divisao deve ser comum ou pessoal'); n.divisao = it.divisao; }
  if (it.etiquetas !== undefined) n.tags = R.normTags(cfg, it.etiquetas);
  if (it.valor_varia !== undefined) n.varia = !!it.valor_varia;
  if (it.ativa !== undefined) n.ativo = !!it.ativa;
  if (it.inicio !== undefined) { if (it.inicio && !RE_MES.test(it.inicio)) erro('inicio no formato AAAA-MM'); n.inicio = it.inicio || ''; }
  if (it.fim !== undefined) { if (it.fim && !RE_MES.test(it.fim)) erro('fim no formato AAAA-MM (ou vazio para não ter fim)'); if (n.parcelas && it.fim !== base.fim) erro('conta fixa parcelada: o fim vem das parcelas; mude pelo app'); n.fim = it.fim || ''; }
  if (n.inicio && n.fim && n.fim < n.inicio) erro('fim antes do início');
  if (!n.conta && !n.cartao) erro('informe conta_id ou cartao_id');
  return n;
}

function criarRec(it, D, ctx) {
  const cfg = R.cfgDe(D.cfg), cur = R.hoje(D.agora).slice(0, 7);
  if (!['despesa', 'receita'].includes(it.tipo)) erro('tipo deve ser despesa ou receita');
  if (!it.descricao) erro('descricao é obrigatória');
  if (!(+it.valor > 0)) erro('valor deve ser maior que zero');
  if (it.dia === undefined && it.regra_dia !== 'ultimo_dia_util') erro('dia é obrigatório (1 a 31)');
  if (it.tipo === 'despesa' && it.divisao === undefined) erro('divisao é obrigatória em despesa: comum ou pessoal');
  const base = { tipo: it.tipo, nome: '', valor: 0, dia: 1, util: '', dono: cfg.eu, conta: '', cartao: '', divisao: 'pessoal', categoria: 'Outros', subcategoria: '', tags: [],
    inicio: cur, fim: '', parcelas: 0, parcelaIni: 0, meses: [], ativo: true, para: '' };
  const doc = aplicarRec(base, Object.assign({ categoria: 'Outros' }, it, { ativa: true }), D, cfg);
  if (doc.tipo === 'receita') doc.divisao = 'pessoal';
  if (!doc.varia) delete doc.varia;
  doc.origem = 'conector'; doc.criadoEm = ctx.quando; doc.conector = { cliente: ctx.cliente, acao: 'criar', em: ctx.quando };
  const prox = K.proximas(Object.assign({ id: '__novo' }, doc), D, 3, cur);
  const avisos = prox.filter(p => p.aviso).map(p => `${p.mes}: ${p.aviso}`);
  if (prox[0] && prox[0].mes === cur && prox[0].data < R.hoje(D.agora)) avisos.push(`a ocorrência deste mês (${prox[0].data}) já passou: vai aparecer como atrasada até você confirmar ou pular`);
  return { alvo: null, colecao: 'recorrentes', doc, tags: doc.tags,
    resumo: { tipo: doc.tipo, descricao: doc.nome, valor: doc.valor, dia: regra(doc), onde: doc.cartao ? 'cartão ' + nomeDe(D.cartoes, doc.cartao) : nomeDe(D.contas, doc.conta),
      categoria: doc.categoria + (doc.subcategoria ? ' › ' + doc.subcategoria : ''), divisao: doc.tipo === 'despesa' ? doc.divisao : undefined, etiquetas: doc.tags.length ? doc.tags : undefined,
      inicio: doc.inicio, fim: doc.fim || undefined, proximas: prox, avisos: avisos.length ? avisos : undefined } };
}

function editarRec(it, D, ctx) {
  const r = (D.recs || []).find(x => x.id === it.id) || erro(`conta fixa não encontrada: ${it.id}`);
  const cfg = R.cfgDe(D.cfg), cur = R.hoje(D.agora).slice(0, 7), hoje = R.hoje(D.agora), avisos = [];
  const doc = aplicarRec(r, it, D, cfg), novo = Object.assign({ id: r.id }, doc);
  const mud = diffs(comRegra(r), comRegra(doc), ROT_R, fmtR(D));
  if (!mud.length) erro('nada para mudar: os valores pedidos já são os atuais');
  const antes = r.ativo === false ? [] : K.proximas(r, D, 3, cur), depois = doc.ativo === false ? [] : K.proximas(novo, D, 3, cur);
  depois.filter(p => p.aviso).forEach(p => avisos.push(`${p.mes}: ${p.aviso}`));
  /* a projeção do mês seguinte não pode sumir: compara os meses previstos antes e depois */
  const sumiu = antes.map(p => p.mes).filter(m => !depois.some(p => p.mes === m) && doc.ativo !== false);
  if (sumiu.length) avisos.push(`sai da previsão: ${sumiu.join(', ')}`);
  if (doc.ativo === false) avisos.push('pausada: deixa de aparecer na previsão até ser reativada');
  if (depois[0] && depois[0].mes === cur && depois[0].data < hoje && (!antes[0] || antes[0].data >= hoje)) avisos.push(`a ocorrência deste mês passa para ${depois[0].data}, que já passou: vai aparecer como atrasada`);

  /* o lançamento já gerado deste mês só muda com aplicar_no_mes_atual */
  const lAtual = (D.lanc || []).find(l => l.rec === r.id && l.recYm === cur), extra = [];
  if (lAtual && !it.aplicar_no_mes_atual) avisos.push(`o lançamento de ${cur} já gerado (${lAtual.desc}, ${lAtual.valor}) fica como está; use aplicar_no_mes_atual para mudar também`);
  if (it.aplicar_no_mes_atual) {
    if (!lAtual) avisos.push(`não há lançamento gerado em ${cur}: a regra nova já vale para a previsão deste mês`);
    else {
      const F = K.faturas(D), c = lAtual.cartao ? (D.cartoes || []).find(x => x.id === lAtual.cartao) : null;
      if (c && F.paga(c.id, K.baseDue(lAtual, c))) erro(`o lançamento de ${cur} está numa fatura já paga (${K.baseDue(lAtual, c)}); mude pelo app ou sem aplicar_no_mes_atual`);
      const u = JSON.parse(JSON.stringify(lAtual)); delete u.id;
      const suf = (String(u.desc || '').match(/\s\d{1,3}\/\d{1,3}$/) || [''])[0];
      if (it.descricao !== undefined) u.desc = doc.nome + suf;
      if (it.valor !== undefined) u.valor = doc.valor;
      ['categoria', 'subcategoria', 'divisao', 'tags'].forEach(k => { if (JSON.stringify(doc[k] ?? '') !== JSON.stringify(r[k] ?? '')) u[k] = doc[k]; });
      if (it.conta_id || it.cartao_id) { if (doc.cartao) { u.cartao = doc.cartao; u.conta = ''; u.parcelas = 1; u.parcela = 1; delete u.pend; } else { u.conta = doc.conta; u.cartao = ''; u.fatura = ''; } }
      if (it.dia !== undefined || it.regra_dia !== undefined) { u.data = K.recDia(doc, cur); if (u.venc && u.pagoEm) { u.venc = u.data; } }
      u.atualizadoEm = ctx.quando; u.conector = { cliente: ctx.cliente, acao: 'editar', em: ctx.quando };
      const lm = diffs(lAtual, u, ROT_L, (k, v) => k === 'conta' ? nomeDe(D.contas, v) : k === 'cartao' ? nomeDe(D.cartoes, v) : v);
      if (lm.length) extra.push({ alvo: 'lanc/' + lAtual.id, versao: lAtual.atualizadoEm || lAtual.criadoEm || '', doc: u, mudancas_mes_atual: lm });
      if (!lAtual.cartao && !lAtual.pend && lm.some(m => ['valor', 'data', 'conta'].includes(m.campo))) avisos.push(`o lançamento de ${cur} já está efetivado: o saldo muda`);
    }
  }
  doc.atualizadoEm = ctx.quando; doc.conector = { cliente: ctx.cliente, acao: 'editar', em: ctx.quando };
  return { alvo: 'recorrentes/' + r.id, versao: r.atualizadoEm || r.criadoEm || '', doc, tags: doc.tags || [], extra,
    resumo: { id: r.id, descricao: r.nome, mudancas: mud, proximas_antes: antes, proximas_depois: depois,
      mes_atual: extra.length ? extra[0].mudancas_mes_atual : undefined, avisos: avisos.length ? avisos : undefined } };
}

module.exports = { editarLanc, listarRec, criarRec, editarRec, resumoRec };
