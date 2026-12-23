/* OAuth 2.1 mínimo para o Claude (e o Muse) conectarem: registro do cliente, autorização com login Google
   (pela página conectar.html, no mesmo site do app) e emissão de tokens.
   Só os e-mails da lista EMAILS_PERMITIDOS entram. Tokens e códigos ficam guardados só como hash. */
const crypto = require('crypto');

const PAGINA = 'https://uilian-c.github.io/patrimonio/conectar.html';
const ORIGEM_PAGINA = 'https://uilian-c.github.io';
/* só estes assistentes podem receber o código: o Claude e o Muse (Meta) */
const RETORNOS = ['https://claude.ai/api/mcp/auth_callback', 'https://claude.com/api/mcp/auth_callback', 'https://agent.meta.ai/api/hatch/oauth/callback'];
const MIN = 60 * 1000, HORA = 60 * MIN, DIA = 24 * HORA;
const T_PEDIDO = 10 * MIN, T_CODIGO = 5 * MIN, T_ACESSO = HORA, T_RENOVA = 90 * DIA;
const C = { cli: '_conector_clientes', ped: '_conector_pedidos', cod: '_conector_codigos', tok: '_conector_tokens' };

const aleatorio = (n = 32) => crypto.randomBytes(n).toString('base64url');
const hash = s => crypto.createHash('sha256').update(String(s)).digest('hex');
const s256 = v => crypto.createHash('sha256').update(v).digest('base64url');

function base(req) {
  const host = req.get('x-forwarded-host') || req.get('host');
  return /cloudfunctions\.net$/.test(host) ? `https://${host}/conector` : `https://${host}`;
}
function metaRecurso(req) {
  const b = base(req);
  return { resource: b + '/mcp', authorization_servers: [b], bearer_methods_supported: ['header'], resource_name: 'Patrimônio' };
}
function metaServidor(req) {
  const b = base(req);
  return { issuer: b, authorization_endpoint: b + '/oauth/autorizar', token_endpoint: b + '/oauth/token', registration_endpoint: b + '/oauth/registrar',
    response_types_supported: ['code'], grant_types_supported: ['authorization_code', 'refresh_token'], code_challenge_methods_supported: ['S256'],
    token_endpoint_auth_methods_supported: ['none'], scopes_supported: ['patrimonio'] };
}

const falha = (res, st, error, desc) => res.status(st).json({ error, error_description: desc });

async function registrar(db, req, res) {
  const b = req.body || {}, uris = Array.isArray(b.redirect_uris) ? b.redirect_uris : [];
  if (!uris.length || !uris.every(u => RETORNOS.includes(u))) return falha(res, 400, 'invalid_redirect_uri', 'Só o Claude e o Muse podem se conectar a este servidor.');
  const id = aleatorio(18), agora = Date.now();
  await db.collection(C.cli).doc(id).set({ nome: String(b.client_name || 'Claude').slice(0, 80), redirect_uris: uris, criadoEm: agora });
  res.status(201).json({ client_id: id, client_id_issued_at: Math.floor(agora / 1000), client_name: b.client_name || 'Claude', redirect_uris: uris,
    grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'], token_endpoint_auth_method: 'none' });
}

async function autorizar(db, req, res) {
  const q = req.query || {};
  const cli = q.client_id ? await db.collection(C.cli).doc(String(q.client_id)).get() : null;
  if (!cli || !cli.exists) return res.status(400).send('Cliente desconhecido. Conecte de novo pelo Claude.');
  const uri = String(q.redirect_uri || '');
  if (!cli.data().redirect_uris.includes(uri)) return res.status(400).send('Endereço de retorno não autorizado.');
  if (q.response_type !== 'code' || !q.code_challenge || (q.code_challenge_method || 'plain') !== 'S256') {
    const u = new URL(uri); u.searchParams.set('error', 'invalid_request'); if (q.state) u.searchParams.set('state', q.state); return res.redirect(u.toString());
  }
  const id = aleatorio(24);
  await db.collection(C.ped).doc(hash(id)).set({ cliente: String(q.client_id), nome: cli.data().nome, redirect_uri: uri, state: q.state || '',
    challenge: String(q.code_challenge), expira: Date.now() + T_PEDIDO });
  res.redirect(`${PAGINA}?pedido=${encodeURIComponent(id)}`);
}

function cors(req, res) {
  if (req.get('origin') === ORIGEM_PAGINA) { res.set('Access-Control-Allow-Origin', ORIGEM_PAGINA); res.set('Vary', 'Origin'); }
  res.set('Access-Control-Allow-Methods', 'POST'); res.set('Access-Control-Allow-Headers', 'Content-Type');
}

/* a página conectar.html manda o login Google feito agora; se o e-mail é permitido, devolve o retorno para o Claude */
async function aprovar(db, auth, emails, req, res) {
  cors(req, res);
  if (req.method === 'OPTIONS') return res.status(204).end();
  if (req.get('origin') !== ORIGEM_PAGINA) return falha(res, 403, 'forbidden', 'origem não permitida');
  const { pedido, idToken, recusar } = req.body || {};
  if (!pedido) return falha(res, 400, 'invalid_request', 'pedido ausente');
  const pref = db.collection(C.ped).doc(hash(pedido)), ps = await pref.get();
  if (!ps.exists || ps.data().expira < Date.now()) return falha(res, 400, 'expired', 'Este pedido expirou. Volte ao Claude e conecte de novo.');
  const P = ps.data(), volta = new URL(P.redirect_uri);
  if (P.state) volta.searchParams.set('state', P.state);
  if (recusar) { await pref.delete(); volta.searchParams.set('error', 'access_denied'); return res.json({ redirect: volta.toString() }); }
  let u;
  try { u = await auth.verifyIdToken(String(idToken || ''), true); } catch (e) { return falha(res, 401, 'invalid_token', 'Não consegui confirmar o login Google.'); }
  const email = String(u.email || '').toLowerCase();
  if (!u.email_verified || !emails.includes(email)) return falha(res, 403, 'access_denied', 'Este e-mail não tem acesso ao Patrimônio.');
  if (Date.now() / 1000 - (u.auth_time || 0) > 600) return falha(res, 401, 'login_required', 'Entre com o Google de novo para confirmar.');
  const codigo = aleatorio(32);
  await db.runTransaction(async tx => {
    const s = await tx.get(pref); if (!s.exists) throw new Error('pedido já usado');
    tx.delete(pref);
    tx.set(db.collection(C.cod).doc(hash(codigo)), { cliente: P.cliente, redirect_uri: P.redirect_uri, challenge: P.challenge, email, expira: Date.now() + T_CODIGO });
  });
  volta.searchParams.set('code', codigo);
  res.json({ redirect: volta.toString() });
}

/* qual assistente é, pelo endereço de retorno: fica gravado em cada lançamento (auditoria) */
const appDe = uri => /agent\.meta\.ai/.test(String(uri || '')) ? 'muse' : 'claude';

async function emitir(db, cliente, email, app) {
  const acesso = aleatorio(32), renova = aleatorio(48), agora = Date.now(), b = db.batch();
  b.set(db.collection(C.tok).doc(hash(acesso)), { tipo: 'acesso', cliente, app, email, expira: agora + T_ACESSO, criadoEm: agora });
  b.set(db.collection(C.tok).doc(hash(renova)), { tipo: 'renovacao', cliente, app, email, expira: agora + T_RENOVA, criadoEm: agora });
  await b.commit();
  return { access_token: acesso, token_type: 'Bearer', expires_in: T_ACESSO / 1000, refresh_token: renova, scope: 'patrimonio' };
}

async function token(db, emails, req, res) {
  res.set('Cache-Control', 'no-store');
  const b = req.body || {};
  if (b.grant_type === 'authorization_code') {
    const ref = db.collection(C.cod).doc(hash(b.code || ''));
    let c = null;
    await db.runTransaction(async tx => { const s = await tx.get(ref); if (s.exists) { c = s.data(); tx.delete(ref); } });
    if (!c || c.expira < Date.now()) return falha(res, 400, 'invalid_grant', 'código inválido ou expirado');
    if (c.cliente !== b.client_id || c.redirect_uri !== b.redirect_uri) return falha(res, 400, 'invalid_grant', 'cliente ou retorno diferente');
    if (!b.code_verifier || s256(String(b.code_verifier)) !== c.challenge) return falha(res, 400, 'invalid_grant', 'PKCE não confere');
    if (!emails.includes(c.email)) return falha(res, 400, 'invalid_grant', 'e-mail sem acesso');
    return res.json(await emitir(db, c.cliente, c.email, appDe(c.redirect_uri)));
  }
  if (b.grant_type === 'refresh_token') {
    const ref = db.collection(C.tok).doc(hash(b.refresh_token || ''));
    let t = null;
    await db.runTransaction(async tx => { const s = await tx.get(ref); if (s.exists && s.data().tipo === 'renovacao') { t = s.data(); tx.delete(ref); } });
    if (!t || t.expira < Date.now() || (b.client_id && b.client_id !== t.cliente)) return falha(res, 400, 'invalid_grant', 'renovação inválida ou expirada');
    if (!emails.includes(t.email)) return falha(res, 400, 'invalid_grant', 'e-mail sem acesso');
    return res.json(await emitir(db, t.cliente, t.email, t.app || await appDoCliente(db, t.cliente)));
  }
  return falha(res, 400, 'unsupported_grant_type', 'use authorization_code ou refresh_token');
}

async function appDoCliente(db, id) { const s = await db.collection(C.cli).doc(String(id || '')).get(); return appDe(s.exists ? (s.data().redirect_uris || [])[0] : ''); }

/* confere o Bearer de cada chamada ao /mcp; devolve { email, cliente } ou null */
async function conferir(db, emails, req) {
  const m = /^Bearer\s+(\S+)$/i.exec(req.get('authorization') || '');
  if (!m) return null;
  const s = await db.collection(C.tok).doc(hash(m[1])).get();
  if (!s.exists) return null;
  const t = s.data();
  if (t.tipo !== 'acesso' || t.expira < Date.now() || !emails.includes(t.email)) return null;
  return { email: t.email, cliente: t.app || await appDoCliente(db, t.cliente) };
}

/* limpeza: o que expirou sai do banco */
async function limpar(db) {
  const agora = Date.now();
  for (const c of [C.ped, C.cod, C.tok]) {
    const s = await db.collection(c).where('expira', '<', agora).limit(400).get();
    if (s.empty) continue;
    const b = db.batch(); s.docs.forEach(d => b.delete(d.ref)); await b.commit();
  }
}

module.exports = { appDe, metaRecurso, metaServidor, registrar, autorizar, aprovar, token, conferir, limpar, base, hash, s256, RETORNOS, PAGINA, ORIGEM_PAGINA, C };
