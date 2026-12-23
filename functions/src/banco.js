/* Leitura e gravação no Firestore do Patrimônio (mesmas coleções que o app usa). */
const R = require('./regras');
const E = require('./edicao');

async function carregar(db, quais) {
  const q = new Set(quais || ['cfg', 'contas', 'cartoes', 'lanc', 'acertos', 'recs']);
  const col = async n => (await db.collection(n).get()).docs.map(d => Object.assign({ id: d.id }, d.data()));
  const [cfg, contas, cartoes, lanc, acertos, recs] = await Promise.all([
    q.has('cfg') ? db.doc('config/app').get().then(s => s.exists ? s.data() : {}) : {},
    q.has('contas') ? col('contas') : [], q.has('cartoes') ? col('cartoes') : [],
    q.has('lanc') ? col('lanc') : [], q.has('acertos') ? col('acertos') : [], q.has('recs') ? col('recorrentes') : []
  ]);
  return { cfg, contas, cartoes, lanc, acertos, recs, agora: new Date() };
}

/* confere os itens sem gravar: devolve como cada um vai entrar e avisos de possível duplicado */
function preparar(itens, D, ctx) {
  ctx = ctx || { cliente: 'claude' };
  const agora = new Date(), nome = (L, id) => (L.find(x => x.id === id) || {}).nome || id;
  const cfg = R.cfgDe(D.cfg), outra = (cfg.pessoas || []).find(p => p.id !== cfg.eu);
  return itens.map((it, i) => {
    try {
      const { doc, tags } = R.montarLanc(it, D, agora);
      doc.conector = { cliente: ctx.cliente, acao: 'lancar', em: doc.criadoEm };
      const cartao = doc.cartao ? D.cartoes.find(c => c.id === doc.cartao) : null;
      const dup = (D.lanc || []).filter(l => l.data === doc.data && Math.abs((+l.valor || 0) - doc.valor) < .005 && (l.conta || '') === (doc.conta || '') && (l.cartao || '') === (doc.cartao || ''));
      return { n: i + 1, ok: true, doc, tags, resumo: {
        data: doc.data, tipo: it.tipo, descricao: doc.desc, valor: doc.valor,
        total_compra: doc.parcelas > 1 ? R.r2(doc.valor * doc.parcelas) : undefined,
        parcelas: doc.parcelas > 1 ? `${doc.parcela}/${doc.parcelas}` : undefined,
        onde: doc.cartao ? 'cartão ' + nome(D.cartoes, doc.cartao) : nome(D.contas, doc.conta) + (doc.destino ? ' → ' + nome(D.contas, doc.destino) : ''),
        fatura_vencimento: cartao ? R.faturaPrevista(doc, cartao) : undefined,
        divisao: doc.tipo === 'despesa' ? doc.divisao : undefined, categoria: doc.categoria ? doc.categoria + (doc.subcategoria ? ' › ' + doc.subcategoria : '') : undefined,
        etiquetas: tags.length ? tags : undefined, pendente: doc.pend || undefined, pago_para: doc.para && outra ? outra.nome : undefined, obs: doc.obs || undefined,
        possivel_duplicado: dup.length ? dup.map(l => `${l.id}: ${l.desc} ${l.valor}`) : undefined } };
    } catch (e) {
      if (e instanceof R.ErroUso) return { n: i + 1, ok: false, erro: e.message };
      throw e;
    }
  });
}

/* grava tudo de uma vez (ou nada): lançamentos e etiquetas novas */
async function gravar(db, P) {
  return gravarTudo(db, P.map(p => ({ colecao: 'lanc', doc: p.doc, tags: p.tags })));
}

/* edições e criações, tudo ou nada. Se algo mudou no app depois da conferência, não grava. */
async function gravarTudo(db, P) {
  const ids = [];
  await db.runTransaction(async tx => {
    const cref = db.doc('config/app'), cs = await tx.get(cref), cfg = cs.exists ? cs.data() : {};
    const alvos = [].concat(...P.map(p => [p].concat(p.extra || []))).filter(p => p.alvo);
    const snaps = await Promise.all(alvos.map(p => tx.get(db.doc(p.alvo))));
    snaps.forEach((s, i) => {
      const d = s.exists ? s.data() : null;
      if (!d || (d.atualizadoEm || d.criadoEm || '') !== alvos[i].versao) throw new R.ErroUso(`${alvos[i].alvo} mudou depois da conferência (ou foi apagado); confira de novo`);
    });
    const novas = R.tagsNovas(cfg, [].concat(...P.map(p => p.tags || [])));
    if (novas.length) tx.set(cref, { tags: (cfg.tags || []).concat(novas) }, { merge: true });
    P.forEach(p => {
      const ref = p.alvo ? db.doc(p.alvo) : db.collection(p.colecao).doc();
      ids.push(ref.id); tx.set(ref, p.doc);
      (p.extra || []).forEach(x => tx.set(db.doc(x.alvo), x.doc));
    });
  });
  return ids;
}

/* roda uma regra (editar, criar...) em cada item e junta os erros por item */
function porItem(fn, itens, D, ctx) {
  return itens.map((it, i) => {
    try { return Object.assign({ n: i + 1, ok: true }, fn(it, D, ctx)); }
    catch (e) { if (e instanceof R.ErroUso) return { n: i + 1, ok: false, erro: e.message, id: it.id }; throw e; }
  });
}

/* apaga só o que o conector lançou */
async function desfazer(db, ids) {
  const out = [];
  for (const id of ids) {
    const ref = db.doc('lanc/' + id), s = await ref.get();
    if (!s.exists) { out.push({ id, ok: false, erro: 'não existe' }); continue; }
    const l = s.data();
    if (l.origem !== 'conector' && l.origem !== 'claude') { out.push({ id, ok: false, erro: 'não foi lançado pelo conector; apague pelo app' }); continue; }
    await ref.delete(); out.push({ id, ok: true, apagado: `${l.data} ${l.desc} ${l.valor}` });
  }
  return out;
}

module.exports = { carregar, preparar, gravar, gravarTudo, porItem, desfazer, E };
