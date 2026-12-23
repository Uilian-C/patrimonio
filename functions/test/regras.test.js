const test = require('node:test'), assert = require('node:assert/strict');
const R = require('../src/regras');
const { criarBanco } = require('./falso');
const dados = require('./dados');
const B = require('../src/banco');

const agora = new Date('2026-12-23T15:00:00Z');
async function D() { const db = criarBanco(dados()); const d = await B.carregar(db); d.agora = agora; return d; }

test('despesa em conta grava os mesmos campos do formulário do app', async () => {
  const { doc, tags } = R.montarLanc({ tipo: 'despesa', valor: 82.4, descricao: 'Farmácia', conta_id: 'bb', divisao: 'comum', categoria: 'farmacia', subcategoria: 'remedios', etiquetas: ['#g.q2', 'Nova'] }, await D(), agora);
  assert.deepEqual(Object.keys(doc).sort(), ['atualizadoEm', 'cartao', 'categoria', 'conta', 'criadoEm', 'data', 'desc', 'divisao', 'fatura', 'obs', 'origem', 'parcela', 'parcelas', 'subcategoria', 'tags', 'tipo', 'valor'].sort());
  assert.equal(doc.data, '2026-12-23'); assert.equal(doc.categoria, 'Farmácia'); assert.equal(doc.subcategoria, 'Remédios');
  assert.deepEqual(tags, ['G.Q2', 'Nova']); assert.equal(doc.cartao, ''); assert.equal(doc.fatura, ''); assert.equal(doc.origem, 'conector');
});

test('cartão parcelado divide o total e deixa a fatura para o app', async () => {
  const d = await D();
  const { doc } = R.montarLanc({ tipo: 'despesa', data: '2026-12-04', valor: 300, descricao: 'TV', cartao_id: 'sicredi', parcelas: 3, divisao: 'pessoal', categoria: 'Compras' }, d, agora);
  assert.equal(doc.valor, 100); assert.equal(doc.parcelas, 3); assert.equal(doc.parcela, 1); assert.equal(doc.conta, ''); assert.equal(doc.fatura, '');
  assert.equal(R.faturaPrevista(doc, d.cartoes.find(c => c.id === 'sicredi')), '2026-12'); /* antes do fechamento (5) -> vence 12/12 */
  assert.equal(R.faturaPrevista(Object.assign({}, doc, { data: '2026-12-05' }), d.cartoes.find(c => c.id === 'sicredi')), '2027-01');
  assert.equal(R.faturaPrevista(Object.assign({}, doc, { data: '2026-12-20' }), d.cartoes.find(c => c.id === 'itau')), '2027-01'); /* fecha 25, vence 3 do mês seguinte */
  const m = R.montarLanc({ tipo: 'despesa', valor: 99.9, valor_e: 'parcela', descricao: 'Curso', cartao_id: 'sicredi', parcelas: 10, divisao: 'pessoal', categoria: 'Educação' }, d, agora).doc;
  assert.equal(m.valor, 99.9);
});

test('receita é sempre pessoal; pendente e pago à outra pessoa', async () => {
  const d = await D();
  assert.equal(R.montarLanc({ tipo: 'receita', valor: 10, descricao: 'Reembolso', conta_id: 'nu', categoria: 'Reembolso' }, d, agora).doc.divisao, 'pessoal');
  const x = R.montarLanc({ tipo: 'despesa', valor: 10, descricao: 'Repasse', conta_id: 'bb', divisao: 'pessoal', pendente: true, pago_para_outra_pessoa: true }, d, agora).doc;
  assert.equal(x.pend, true); assert.equal(x.para, 'p2'); assert.equal(x.categoria, 'Outros');
});

test('transferência', async () => {
  const { doc } = R.montarLanc({ tipo: 'transferencia', valor: 50, conta_id: 'bb', destino_id: 'nu' }, await D(), agora);
  assert.deepEqual({ tipo: doc.tipo, desc: doc.desc, conta: doc.conta, destino: doc.destino }, { tipo: 'transf', desc: 'Transferência', conta: 'bb', destino: 'nu' });
});

test('recusa o que o app não aceitaria', async () => {
  const d = await D(), e = it => assert.throws(() => R.montarLanc(it, d, agora), R.ErroUso);
  e({ tipo: 'despesa', valor: 10, descricao: 'x', conta_id: 'velha', divisao: 'comum' });
  e({ tipo: 'despesa', valor: 10, descricao: 'x', conta_id: 'bb' });
  e({ tipo: 'despesa', valor: 10, descricao: 'x', conta_id: 'bb', cartao_id: 'sicredi', divisao: 'comum' });
  e({ tipo: 'despesa', valor: 0, descricao: 'x', conta_id: 'bb', divisao: 'comum' });
  e({ tipo: 'despesa', valor: 10, descricao: 'x', conta_id: 'bb', divisao: 'comum', categoria: 'Inexistente' });
  e({ tipo: 'despesa', valor: 10, descricao: 'x', conta_id: 'bb', divisao: 'comum', data: '2026-02-30' });
  e({ tipo: 'despesa', valor: 10, descricao: 'x', conta_id: 'bb', divisao: 'comum', parcelas: 3 });
  e({ tipo: 'despesa', valor: 10, descricao: 'x', cartao_id: 'sicredi', divisao: 'comum', pendente: true });
  e({ tipo: 'transferencia', valor: 10, conta_id: 'bb', destino_id: 'bb' });
});

test('saldo usa o mesmo cálculo do app', async () => {
  const s = R.saldos(await D());
  /* 1000 - 100 + 500 - 200 (transf) + 30 (acerto) - 100 (pagamento de fatura) ; pendente e futuro fora */
  assert.equal(s.find(x => x.id === 'bb').saldo, 1130);
  assert.equal(s.find(x => x.id === 'nu').saldo, 80); /* 200 da transferência - 120 da internet */
  assert.equal(s.some(x => x.id === 'velha'), false);
});

test('listar filtra e ordena', async () => {
  const L = R.listar(await D(), { de: '2026-12-01', ate: '2026-12-31', conta_id: 'bb' });
  assert.deepEqual(L.itens.map(x => x.id), ['a4', 'a3', 'a2', 'a1']);
});

test('preparar avisa duplicado e gravar põe etiqueta nova em config/app', async () => {
  const db = criarBanco(dados()), d = await B.carregar(db);
  const P = B.preparar([{ tipo: 'despesa', data: '2026-12-01', valor: 100, descricao: 'Mercado de novo', conta_id: 'bb', divisao: 'comum', etiquetas: ['Obra'] }], d);
  assert.ok(P[0].resumo.possivel_duplicado);
  const ids = await B.gravar(db, P);
  const cfg = (await db.doc('config/app').get()).data();
  assert.deepEqual(cfg.tags.map(t => t.nome), ['G.Q1', 'G.Q2', 'Obra']); assert.equal(cfg.tags[2].cor, '#7A5BD0'); assert.equal(cfg.eu, 'p1');
  assert.equal((await db.doc('lanc/' + ids[0]).get()).data().origem, 'conector');
  assert.equal((await db.doc('lanc/' + ids[0]).get()).data().conector.cliente, 'claude');
  const r = await B.desfazer(db, [ids[0], 'a1']);
  assert.equal(r[0].ok, true); assert.equal(r[1].ok, false);
  assert.equal((await db.doc('lanc/a1').get()).exists, true);
});
