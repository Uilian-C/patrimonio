/* Conector do Patrimônio para o Claude (servidor MCP remoto).
   Publicar: firebase deploy --only functions  (pergunta EMAILS_PERMITIDOS na primeira vez). */
const { onRequest } = require('firebase-functions/v2/https');
const { defineString } = require('firebase-functions/params');
const admin = require('firebase-admin');
const { montarApp } = require('./src/app');

admin.initializeApp();
const EMAILS = defineString('EMAILS_PERMITIDOS', { description: 'E-mail(s) Google que podem conectar o Claude ao Patrimônio, separados por vírgula' });

let app = null;
exports.conector = onRequest({ region: 'southamerica-east1', memory: '256MiB', timeoutSeconds: 60, maxInstances: 2, invoker: 'public' }, (req, res) => {
  if (!app) app = montarApp({ db: admin.firestore(), auth: admin.auth(), emails: () => EMAILS.value().split(',').map(s => s.trim()).filter(Boolean) });
  return app(req, res);
});
