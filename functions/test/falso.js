/* Firestore falso, em memória, com o pouco que o conector usa. Só para os testes. */
function criarBanco(inicial) {
  const D = new Map(); let n = 0;
  const copia = o => JSON.parse(JSON.stringify(o));
  Object.entries(inicial || {}).forEach(([p, v]) => D.set(p, copia(v)));
  const snap = (p, v) => ({ id: p.split('/').pop(), exists: v !== undefined, data: () => v === undefined ? undefined : copia(v), ref: docRef(p) });
  function docRef(p) {
    return { id: p.split('/').pop(), path: p,
      get: async () => snap(p, D.get(p)),
      set: async (v, o) => { D.set(p, o && o.merge ? Object.assign({}, D.get(p) || {}, copia(v)) : copia(v)); },
      delete: async () => { D.delete(p); } };
  }
  function colRef(c) {
    const docsDe = () => [...D.keys()].filter(k => k.startsWith(c + '/') && k.split('/').length === 2).map(k => snap(k, D.get(k)));
    const q = filtros => ({ where: (f, op, v) => q(filtros.concat([[f, op, v]])), limit: () => q(filtros),
      get: async () => { const docs = docsDe().filter(s => filtros.every(([f, op, v]) => op === '<' ? s.data()[f] < v : s.data()[f] === v)); return { docs, empty: !docs.length }; } });
    return Object.assign(q([]), { doc: id => docRef(c + '/' + (id || 'auto' + (++n) + Math.random().toString(36).slice(2, 8))) });
  }
  const db = {
    _D: D, collection: colRef, doc: docRef,
    batch: () => { const ops = []; return { set: (r, v, o) => ops.push(() => r.set(v, o)), delete: r => ops.push(() => r.delete()), commit: async () => { for (const f of ops) await f(); } }; },
    runTransaction: async fn => { const ops = []; const tx = { get: r => r.get(), set: (r, v, o) => { ops.push(() => r.set(v, o)); return tx; }, update: (r, v) => { ops.push(() => r.set(v, { merge: true })); return tx; }, delete: r => { ops.push(() => r.delete()); return tx; } };
      const out = await fn(tx); for (const f of ops) await f(); return out; }
  };
  return db;
}
module.exports = { criarBanco };
