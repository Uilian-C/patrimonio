/* Rotas HTTP do conector. Separado do index.js para poder testar sem o Firebase. */
const express = require('express');
const { StreamableHTTPServerTransport } = require('@modelcontextprotocol/sdk/server/streamableHttp.js');
const O = require('./oauth');
const F = require('./ferramentas');

function montarApp({ db, auth, emails }) {
  const app = express();
  app.disable('x-powered-by');
  /* no Firebase o corpo já chega lido; fora dele (testes), lemos aqui */
  app.use((req, res, next) => req.body !== undefined ? next() : express.json({ limit: '1mb' })(req, res, () => express.urlencoded({ extended: false })(req, res, next)));
  const lista = () => (typeof emails === 'function' ? emails() : emails).map(e => e.toLowerCase());

  app.get('/', (req, res) => res.type('text').send('Conector do Patrimônio para o Claude. Endereço do conector: ' + O.base(req) + '/mcp'));
  app.get(['/.well-known/oauth-protected-resource', '/.well-known/oauth-protected-resource/mcp'], (req, res) => res.json(O.metaRecurso(req)));
  app.get(['/.well-known/oauth-authorization-server', '/.well-known/openid-configuration'], (req, res) => res.json(O.metaServidor(req)));
  app.post('/oauth/registrar', (req, res, n) => O.registrar(db, req, res).catch(n));
  app.get('/oauth/autorizar', (req, res, n) => O.autorizar(db, req, res).catch(n));
  app.options('/oauth/aprovar', (req, res, n) => O.aprovar(db, auth, lista(), req, res).catch(n));
  app.post('/oauth/aprovar', (req, res, n) => O.aprovar(db, auth, lista(), req, res).catch(n));
  app.post('/oauth/token', (req, res, n) => { if (Math.random() < .1) O.limpar(db).catch(e => console.error(e)); O.token(db, lista(), req, res).catch(n); });

  app.post('/mcp', async (req, res, next) => {
    try {
      const email = await O.conferir(db, lista(), req);
      if (!email) {
        res.set('WWW-Authenticate', `Bearer resource_metadata="${O.base(req)}/.well-known/oauth-protected-resource"`);
        return res.status(401).json({ error: 'invalid_token', error_description: 'Conecte o Patrimônio de novo no Claude.' });
      }
      const server = F.criar(db, email);
      const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
      res.on('close', () => { transport.close(); server.close(); });
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (e) { next(e); }
  });
  app.all('/mcp', (req, res) => res.status(405).set('Allow', 'POST').json({ error: 'method_not_allowed' }));

  app.use((err, req, res, next) => { console.error(err); if (!res.headersSent) res.status(500).json({ error: 'server_error' }); });
  return app;
}

module.exports = { montarApp };
