/* as categorias padrão do conector precisam ser as mesmas do app */
const test = require('node:test'), assert = require('node:assert/strict');
const fs = require('fs'), path = require('path'), vm = require('vm');
const P = require('../src/padroes');
const html = fs.readFileSync(path.join(__dirname, '..', '..', 'index.html'), 'utf8');
const pega = (re) => { const m = re.exec(html); assert.ok(m, 'não achei ' + re); return JSON.parse(JSON.stringify(vm.runInNewContext('(' + m[1] + ')'))); };

test('CATS, CATR e subcategorias iguais às do index.html', () => {
  assert.deepEqual(pega(/const CATS=(\[[^\]]*\]);/), P.CATS);
  assert.deepEqual(pega(/const CATR=(\[[^\]]*\]);/), P.CATR);
  const def = pega(/const CATDEF=(\{[\s\S]*?\]\]\});/);
  assert.deepEqual(Object.fromEntries(Object.entries(def).map(([k, v]) => [k, v[1]])), P.SUBS);
  assert.deepEqual(pega(/const CORES=(\['#17708F'[^\]]*\]);/), P.CORES);
});
