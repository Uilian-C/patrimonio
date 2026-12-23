/* do registro do Claude até lançar: OAuth completo e as ações MCP, num servidor local com banco falso */
const test = require('node:test'), assert = require('node:assert/strict');
const crypto = require('crypto');
const { criarBanco } = require('./falso');
const dados = require('./dados');
const { montarApp } = require('../src/app');
const { Client } = require('@modelcontextprotocol/sdk/client/index.js');
const { StreamableHTTPClientTransport } = require('@modelcontextprotocol/sdk/client/streamableHttp.js');

const RET = 'https://claude.ai/api/mcp/auth_callback', PAG = 'https://uilian-c.github.io';
const tokensGoogle = { bom: { email: 'Dono@Exemplo.com', email_verified: true }, outro: { email: 'intruso@exemplo.com', email_verified: true } };
const auth = { verifyIdToken: async t => { const u = tokensGoogle[t]; if (!u) throw new Error('inválido'); return Object.assign({ auth_time: Math.floor(Date.now() / 1000) }, u); } };

async function subir() {
  const db = criarBanco(dados()), app = montarApp({ db, auth, emails: ['dono@exemplo.com'] });
  const srv = await new Promise(r => { const s = app.listen(0, () => r(s)); });
  return { db, srv, url: `http://127.0.0.1:${srv.address().port}` };
}
const post = (url, body, h) => fetch(url, { method: 'POST', redirect: 'manual', headers: Object.assign({ 'content-type': 'application/json' }, h || {}), body: JSON.stringify(body) });
const form = (url, o) => fetch(url, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(o).toString() });

async function conectar(url, idGoogle) {
  const meta = await (await fetch(url + '/.well-known/oauth-authorization-server')).json();
  const reg = await (await post(meta.registration_endpoint.replace(/^https:\/\/[^/]+/, url), { client_name: 'Claude', redirect_uris: [RET] })).json();
  const verif = crypto.randomBytes(32).toString('base64url'), ch = crypto.createHash('sha256').update(verif).digest('base64url');
  const a = await fetch(`${url}/oauth/autorizar?` + new URLSearchParams({ response_type: 'code', client_id: reg.client_id, redirect_uri: RET, code_challenge: ch, code_challenge_method: 'S256', state: 'xyz' }), { redirect: 'manual' });
  const pedido = new URL(a.headers.get('location')).searchParams.get('pedido');
  const ap = await post(url + '/oauth/aprovar', { pedido, idToken: idGoogle }, { origin: PAG });
  return { reg, verif, ap, apJ: await ap.json() };
}

test('OAuth: só o e-mail permitido, com PKCE, e o token renova', async () => {
  const { srv, url } = await subir();
  try {
    assert.equal((await post(url + '/oauth/registrar', { redirect_uris: ['https://malicioso.com/cb'] })).status, 400);
    assert.equal((await post(url + '/oauth/registrar', { redirect_uris: ['https://agent.meta.ai/api/hatch/oauth/callback'] })).status, 201);
    assert.equal((await post(url + '/oauth/registrar', { redirect_uris: ['https://agent.meta.ai/outra'] })).status, 400);
    const ruim = await conectar(url, 'outro'); assert.equal(ruim.ap.status, 403);
    const semOrigem = await post(url + '/oauth/aprovar', { pedido: 'x', idToken: 'bom' }); assert.equal(semOrigem.status, 403);
    const { reg, verif, apJ } = await conectar(url, 'bom');
    const volta = new URL(apJ.redirect); assert.equal(volta.origin + volta.pathname, RET); assert.equal(volta.searchParams.get('state'), 'xyz');
    const code = volta.searchParams.get('code');
    assert.equal((await form(url + '/oauth/token', { grant_type: 'authorization_code', code, client_id: reg.client_id, redirect_uri: RET, code_verifier: 'errado' })).status, 400);
    /* o código é de uso único: a tentativa errada já o consumiu */
    assert.equal((await form(url + '/oauth/token', { grant_type: 'authorization_code', code, client_id: reg.client_id, redirect_uri: RET, code_verifier: verif })).status, 400);
    const c2 = await conectar(url, 'bom'), code2 = new URL(c2.apJ.redirect).searchParams.get('code');
    const tk = await (await form(url + '/oauth/token', { grant_type: 'authorization_code', code: code2, client_id: c2.reg.client_id, redirect_uri: RET, code_verifier: c2.verif })).json();
    assert.ok(tk.access_token && tk.refresh_token);
    const r1 = await (await form(url + '/oauth/token', { grant_type: 'refresh_token', refresh_token: tk.refresh_token, client_id: c2.reg.client_id })).json();
    assert.ok(r1.access_token);
    assert.equal((await form(url + '/oauth/token', { grant_type: 'refresh_token', refresh_token: tk.refresh_token, client_id: c2.reg.client_id })).status, 400); /* renovação gira */
    const sem = await post(url + '/mcp', { jsonrpc: '2.0', id: 1, method: 'tools/list' }, { accept: 'application/json, text/event-stream' });
    assert.equal(sem.status, 401); assert.match(sem.headers.get('www-authenticate'), /resource_metadata=/);
  } finally { srv.close(); }
});

test('MCP: contexto, conferir, lançar, listar, saldo e desfazer', async () => {
  const { srv, url, db } = await subir();
  try {
    const c = await conectar(url, 'bom'), code = new URL(c.apJ.redirect).searchParams.get('code');
    const tk = await (await form(url + '/oauth/token', { grant_type: 'authorization_code', code, client_id: c.reg.client_id, redirect_uri: RET, code_verifier: c.verif })).json();
    const cli = new Client({ name: 'teste', version: '1' });
    await cli.connect(new StreamableHTTPClientTransport(new URL(url + '/mcp'), { requestInit: { headers: { Authorization: 'Bearer ' + tk.access_token } } }));
    const nomes = (await cli.listTools()).tools.map(t => t.name).sort();
    assert.deepEqual(nomes, ['patrimonio_contexto', 'patrimonio_desfazer', 'patrimonio_editar', 'patrimonio_lancar', 'patrimonio_listar', 'patrimonio_recorrente_criar', 'patrimonio_recorrente_editar', 'patrimonio_recorrentes', 'patrimonio_saldo']);
    const J = r => JSON.parse(r.content[0].text);
    const ctx = J(await cli.callTool({ name: 'patrimonio_contexto', arguments: {} }));
    assert.equal(ctx.outra_pessoa, 'Gabrielle'); assert.equal(ctx.contas.length, 2); assert.equal(ctx.contas[0].padrao, true);
    const itens = [{ tipo: 'despesa', valor: 47.66, descricao: 'Farma Ponte', conta_id: 'bb', divisao: 'pessoal', categoria: 'Farmácia', etiquetas: ['G.Q2'], pago_para_outra_pessoa: true, data: '2026-12-17' },
      { tipo: 'despesa', valor: 600, descricao: 'Celular', cartao_id: 'sicredi', parcelas: 6, divisao: 'pessoal', categoria: 'Compras', data: '2026-12-20' }];
    const prev = J(await cli.callTool({ name: 'patrimonio_lancar', arguments: { itens } }));
    assert.equal(prev.gravado, false); assert.equal(prev.itens[1].valor, 100); assert.equal(prev.itens[1].fatura_vencimento, '2027-01'); assert.equal(prev.itens[0].pago_para, 'Gabrielle');
    assert.equal([...db._D.keys()].filter(k => k.startsWith('lanc/')).length, 8);
    const erro = J(await cli.callTool({ name: 'patrimonio_lancar', arguments: { itens: [itens[0], { tipo: 'despesa', valor: 1, descricao: 'x', conta_id: 'nao-existe', divisao: 'comum' }], confirmar: true } }));
    assert.equal(erro.gravado, false); assert.match(erro.itens[1].erro, /conta não encontrada/);
    const ok = J(await cli.callTool({ name: 'patrimonio_lancar', arguments: { itens, confirmar: true } }));
    assert.equal(ok.gravado, true); assert.equal(ok.ids.length, 2);
    const L = J(await cli.callTool({ name: 'patrimonio_listar', arguments: { so_conector: true } }));
    assert.equal(L.total, 2); assert.equal(L.itens[0].parcelas, '1/6');
    const S = J(await cli.callTool({ name: 'patrimonio_saldo', arguments: { conta_id: 'bb' } }));
    assert.equal(S[0].saldo, 1082.34);
    const ed = J(await cli.callTool({ name: 'patrimonio_editar', arguments: { itens: [{ id: 'a1', valor: 110 }] } }));
    assert.equal(ed.gravado, false); assert.deepEqual(ed.itens[0].mudancas, [{ campo: 'valor', antes: 100, depois: 110 }]);
    assert.equal((await db.doc('lanc/a1').get()).data().valor, 100);
    const ed2 = J(await cli.callTool({ name: 'patrimonio_editar', arguments: { itens: [{ id: 'a1', valor: 110 }, { id: 'p1', valor: 90 }], confirmar: true } }));
    assert.equal(ed2.gravado, false); assert.match(ed2.itens[1].erro, /escopo/);
    const ed3 = J(await cli.callTool({ name: 'patrimonio_editar', arguments: { itens: [{ id: 'a1', valor: 110 }], confirmar: true } }));
    assert.equal(ed3.gravado, true); const a1 = (await db.doc('lanc/a1').get()).data();
    assert.equal(a1.valor, 110); assert.equal(a1.conector.cliente, 'claude'); assert.equal(a1.conector.acao, 'editar');
    const rl = J(await cli.callTool({ name: 'patrimonio_recorrentes', arguments: {} }));
    assert.deepEqual(rl.map(r => r.id).sort(), ['r1', 'r2']);
    const re = J(await cli.callTool({ name: 'patrimonio_recorrente_editar', arguments: { itens: [{ id: 'r1', dia: 5 }], confirmar: true } }));
    assert.equal(re.gravado, true); assert.equal((await db.doc('recorrentes/r1').get()).data().dia, 5);
    assert.equal((await db.doc('lanc/r1dez').get()).data().data, '2026-12-10');
    const rc = J(await cli.callTool({ name: 'patrimonio_recorrente_criar', arguments: { itens: [{ tipo: 'despesa', descricao: 'Seguro', valor: 80, dia: 15, conta_id: 'bb', divisao: 'comum', categoria: 'Transporte' }], confirmar: true } }));
    assert.equal(rc.gravado, true); const nr = (await db.doc('recorrentes/' + rc.ids[0]).get()).data();
    assert.equal(nr.origem, 'conector'); assert.equal(nr.conector.cliente, 'claude'); assert.equal(nr.ativo, true);
    const des = J(await cli.callTool({ name: 'patrimonio_desfazer', arguments: { ids: ok.ids } }));
    assert.ok(des.every(x => x.ok));
    await cli.close();
  } finally { srv.close(); }
});

test('Muse: conecta pelo retorno da Meta e cada gravação diz que veio do Muse', async () => {
  const { srv, url, db } = await subir();
  try {
    const MUSE = 'https://agent.meta.ai/api/hatch/oauth/callback';
    const reg = await (await post(url + '/oauth/registrar', { client_name: 'Muse', redirect_uris: [MUSE] })).json();
    const verif = crypto.randomBytes(32).toString('base64url'), ch = crypto.createHash('sha256').update(verif).digest('base64url');
    const a = await fetch(`${url}/oauth/autorizar?` + new URLSearchParams({ response_type: 'code', client_id: reg.client_id, redirect_uri: MUSE, code_challenge: ch, code_challenge_method: 'S256', state: 's' }), { redirect: 'manual' });
    const pedido = new URL(a.headers.get('location')).searchParams.get('pedido');
    const ap = await (await post(url + '/oauth/aprovar', { pedido, idToken: 'bom' }, { origin: PAG })).json();
    const code = new URL(ap.redirect).searchParams.get('code'); assert.ok(ap.redirect.startsWith(MUSE));
    const tk = await (await form(url + '/oauth/token', { grant_type: 'authorization_code', code, client_id: reg.client_id, redirect_uri: MUSE, code_verifier: verif })).json();
    const cli = new Client({ name: 'muse', version: '1' });
    await cli.connect(new StreamableHTTPClientTransport(new URL(url + '/mcp'), { requestInit: { headers: { Authorization: 'Bearer ' + tk.access_token } } }));
    const r = JSON.parse((await cli.callTool({ name: 'patrimonio_lancar', arguments: { itens: [{ tipo: 'despesa', valor: 9, descricao: 'Café', conta_id: 'bb', divisao: 'pessoal' }], confirmar: true } })).content[0].text);
    assert.equal((await db.doc('lanc/' + r.ids[0]).get()).data().conector.cliente, 'muse');
    await cli.close();
  } finally { srv.close(); }
});
