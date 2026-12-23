const test = require('node:test'), assert = require('node:assert/strict');
const { criarBanco } = require('./falso');
const dados = require('./dados');
const B = require('../src/banco');
const E = require('../src/edicao');
const R = require('../src/regras');
const K = require('../src/calendario');

const agora = new Date('2026-12-23T15:00:00Z'), ctx = { cliente: 'claude', quando: '2026-12-23T15:00:00.000Z' };
async function abrir() { const db = criarBanco(dados()); const D = await B.carregar(db); D.agora = agora; return { db, D }; }
const falha = (fn, re) => assert.throws(fn, e => e instanceof R.ErroUso && re.test(e.message));

test('dias úteis e regras do dia como no app', () => {
  assert.equal(K.recDia({ dia: 10, util: 'antes' }, '2027-01'), '2027-01-08'); /* 10/01/2027 é domingo */
  assert.equal(K.recDia({ dia: 31, util: 'ult' }, '2026-12'), '2026-12-30'); /* 31/12 não é dia útil bancário */
  assert.equal(K.recDia({ dia: 31 }, '2027-02'), '2027-02-28');
  assert.equal(K.recDia({ dia: 21, util: 'antes' }, '2027-04'), '2027-04-20'); /* Tiradentes */
});

test('editar lançamento simples: antes/depois, saldo e auditoria', async () => {
  const { D } = await abrir();
  const x = E.editarLanc({ id: 'a1', valor: 120, categoria: 'casa', etiquetas: ['g.q1'] }, D, ctx);
  assert.deepEqual(x.resumo.mudancas.map(m => m.campo), ['valor', 'categoria', 'etiquetas']);
  assert.equal(x.doc.categoria, 'Casa'); assert.deepEqual(x.doc.tags, ['G.Q1']);
  assert.ok(x.resumo.avisos.some(a => /saldo muda/.test(a)));
  assert.equal(x.doc.conector.cliente, 'claude'); assert.equal(x.doc.origem, undefined);
  falha(() => E.editarLanc({ id: 'pf1', valor: 1 }, D, ctx), /app/);
  falha(() => E.editarLanc({ id: 'a1', valor: 100 }, D, ctx), /nada para mudar/);
  falha(() => E.editarLanc({ id: 'a2', divisao: 'comum' }, D, ctx), /receita/);
  falha(() => E.editarLanc({ id: 'nao', valor: 1 }, D, ctx), /não encontrado/);
});

test('mudar de conta para cartão avisa a fatura', async () => {
  const { D } = await abrir();
  const x = E.editarLanc({ id: 'a1', cartao_id: 'itau' }, D, ctx);
  assert.equal(x.doc.conta, ''); assert.equal(x.doc.cartao, 'itau'); assert.equal(x.doc.parcelas, 1);
  assert.ok(x.resumo.avisos.some(a => /fatura muda: fora do cartão → 2027-01/.test(a)));
});

test('parcelado: escopo obrigatório, parcela padrão é a 1ª em fatura não paga', async () => {
  const { D } = await abrir();
  falha(() => E.editarLanc({ id: 'p1', valor: 90 }, D, ctx), /escopo/);
  const p = E.editarLanc({ id: 'p1', valor: 90, escopo: 'parcela' }, D, ctx);
  assert.deepEqual(p.doc.ovr, { 2: { valor: 90 } }); assert.equal(p.doc.valor, 100);
  assert.equal(p.resumo.mudancas[0].parcelas, '2/3');
  const r = E.editarLanc({ id: 'p1', categoria: 'Eletrônicos'.replace('Eletrônicos', 'Lazer'), escopo: 'restantes', numero_parcela: 1 }, D, ctx);
  assert.deepEqual(Object.keys(r.doc.ovr), ['1', '2', '3']);
  falha(() => E.editarLanc({ id: 'p1', data: '2026-11-10', escopo: 'parcela' }, D, ctx), /só mudam com escopo "compra"/);
  const c = E.editarLanc({ id: 'p1', data: '2026-11-10', escopo: 'compra' }, D, ctx);
  assert.ok(c.resumo.avisos.some(a => /fatura 2026-11 .* para 2026-12/.test(a)));
  assert.ok(c.resumo.avisos.some(a => /fatura já paga: parcelas 1\/3/.test(a)));
  falha(() => E.editarLanc({ id: 'p1', conta_id: 'bb', escopo: 'compra' }, D, ctx), /parcelada/);
});

test('lista de contas fixas com a próxima ocorrência', async () => {
  const { D } = await abrir();
  const L = E.listarRec(D);
  assert.deepEqual(L.map(r => r.id), ['r1', 'r2']);
  assert.deepEqual(L[0].proxima, { mes: '2027-01', data: '2027-01-10', valor: 120, descricao: 'Internet' }); /* dezembro já gerado */
  assert.deepEqual(L[1].proxima, { mes: '2026-12', data: '2026-12-20', valor: 40, descricao: 'Streaming', fatura: '2027-01' });
  assert.equal(E.listarRec(D, { incluir_pausadas: true }).find(r => r.id === 'r3').proxima, 'pausada');
});

test('editar conta fixa: mudar o dia não tira o mês seguinte da previsão e não mexe no já gerado', async () => {
  const { D } = await abrir();
  const x = E.editarRec({ id: 'r1', dia: 5 }, D, ctx);
  assert.deepEqual(x.resumo.mudancas, [{ campo: 'dia', antes: 'todo dia 10', depois: 'todo dia 5' }]);
  assert.deepEqual(x.resumo.proximas_depois.map(p => p.data), ['2027-01-05', '2027-02-05', '2027-03-05']);
  assert.ok(!(x.resumo.avisos || []).some(a => /sai da previsão/.test(a)));
  assert.ok(x.resumo.avisos.some(a => /2026-12 já gerado .* fica como está/.test(a)));
  assert.equal(x.extra.length, 0);
  const y = E.editarRec({ id: 'r1', dia: 5, valor: 130, aplicar_no_mes_atual: true }, D, ctx);
  assert.equal(y.extra[0].alvo, 'lanc/r1dez'); assert.equal(y.extra[0].doc.data, '2026-12-05'); assert.equal(y.extra[0].doc.valor, 130);
  const p = E.editarRec({ id: 'r1', ativa: false }, D, ctx);
  assert.equal(p.doc.ativo, false); assert.deepEqual(p.resumo.proximas_depois, []);
  falha(() => E.editarRec({ id: 'r1', cartao_id: 'nao' }, D, ctx), /cartão não encontrado/);
  falha(() => E.editarRec({ id: 'r1', dia: 10 }, D, ctx), /nada para mudar/);
  const u = E.editarRec({ id: 'r1', regra_dia: 'ultimo_dia_util' }, D, ctx);
  assert.equal(u.doc.util, 'ult'); assert.equal(u.resumo.proximas_depois[0].data, '2027-01-29');
});

test('cartão: avisa quando a previsão cai em fatura já paga', async () => {
  const { D } = await abrir();
  D.lanc.push({ id: 'pf2', tipo: 'pagfat', cartao: 'itau', fatura: '2027-01', valor: 1, data: '2026-12-20' });
  const x = E.editarRec({ id: 'r2', valor: 45 }, D, ctx);
  assert.ok(x.resumo.avisos.some(a => /2026-12: cai na fatura de 2027-01, que já está paga/.test(a)));
});

test('criar conta fixa', async () => {
  const { D } = await abrir();
  const x = E.criarRec({ tipo: 'despesa', descricao: 'Seguro', valor: 80, dia: 15, conta_id: 'bb', divisao: 'comum', categoria: 'transporte', subcategoria: 'seguro do carro' }, D, ctx);
  assert.equal(x.doc.categoria, 'Transporte'); assert.equal(x.doc.subcategoria, 'Seguro do carro'); assert.equal(x.doc.inicio, '2026-12'); assert.equal(x.doc.origem, 'conector');
  assert.equal(x.resumo.proximas[0].data, '2026-12-15'); assert.ok(x.resumo.avisos.some(a => /atrasada/.test(a)));
  falha(() => E.criarRec({ tipo: 'receita', descricao: 'x', valor: 1, dia: 1, cartao_id: 'itau' }, D, ctx), /receita fixa não vai no cartão/);
  falha(() => E.criarRec({ tipo: 'despesa', descricao: 'x', valor: 1, dia: 1, conta_id: 'bb' }, D, ctx), /divisao/);
});

test('gravar recusa se o lançamento mudou no app depois da conferência', async () => {
  const { db, D } = await abrir();
  const P = B.porItem(E.editarLanc, [{ id: 'p1', valor: 80, escopo: 'compra' }], D, ctx);
  await db.doc('lanc/p1').set(Object.assign((await db.doc('lanc/p1').get()).data(), { atualizadoEm: '2026-12-23T16:00:00.000Z' }));
  await assert.rejects(() => B.gravarTudo(db, P), /mudou depois da conferência/);
  const D2 = await B.carregar(db); D2.agora = agora;
  const ids = await B.gravarTudo(db, B.porItem(E.editarLanc, [{ id: 'p1', valor: 80, escopo: 'compra' }], D2, ctx));
  assert.deepEqual(ids, ['p1']); assert.equal((await db.doc('lanc/p1').get()).data().valor, 80);
});
