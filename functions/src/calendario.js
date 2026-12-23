/* Datas, faturas e contas fixas: os mesmos cálculos do app (index.html), sem tela. */
const pad = n => String(n).padStart(2, '0');
const ymAdd = (ym, n) => { const [y, m] = ym.split('-').map(Number), t = y * 12 + (m - 1) + n; return `${Math.floor(t / 12)}-${pad(t % 12 + 1)}`; };
const lastDay = ym => { const [y, m] = ym.split('-').map(Number); return new Date(Date.UTC(y, m, 0)).getUTCDate(); };
const dayIn = (ym, d) => ym + '-' + pad(Math.min(+d || 1, lastDay(ym)));
const addD = (d, n) => new Date(Date.parse(d + 'T12:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const mdiff = (a, b) => (+b.slice(0, 4) - +a.slice(0, 4)) * 12 + (+b.slice(5, 7) - +a.slice(5, 7));
const r2 = v => Math.round((+v || 0) * 100) / 100;

/* dias úteis: fins de semana + feriados nacionais + 31/12 bancário (igual a feriados() do app) */
function pascoa(y) { const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451), mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1; return new Date(Date.UTC(y, mo - 1, da)); }
const FER = {};
function feriados(y) { if (FER[y]) return FER[y]; const f = ['01-01', '04-21', '05-01', '09-07', '10-12', '11-02', '11-15', '11-20', '12-25', '12-31'].map(x => y + '-' + x), P = pascoa(y), add = n => new Date(P.getTime() + n * 864e5).toISOString().slice(0, 10); f.push(add(-48), add(-47), add(-2), add(60)); return FER[y] = new Set(f); }
const ehUtil = d => { const w = new Date(d + 'T12:00:00Z').getUTCDay(); return w !== 0 && w !== 6 && !feriados(+d.slice(0, 4)).has(d); };
function utilAntes(d) { let x = d, g = 0; while (!ehUtil(x) && g++ < 10) x = addD(x, -1); return x; }
const ultUtil = ym => utilAntes(dayIn(ym, 31));

/* contas fixas (coleção recorrentes) */
function recDia(r, ym) { if (r && r.util === 'ult') return ultUtil(ym); const d = dayIn(ym, (r && r.dia) || 1); return r && r.util === 'antes' ? utilAntes(d) : d; }
const recDiaTxt = r => r.util === 'ult' ? 'último dia útil' : `todo dia ${r.dia || 1}${r.util === 'antes' ? ' (ou dia útil anterior)' : ''}`;
const recN = (r, ym) => r.parcelas ? (+r.parcelaIni || 1) + mdiff(r.inicio || ym, ym) : 0;
const recNome = (r, ym) => r.nome + (r.parcelas ? ` ${recN(r, ym)}/${r.parcelas}` : '');
/* valor previsto: fixo, ou a média dos 3 últimos pagamentos quando o valor varia */
function recV(r, lanc) {
  if (!r.varia) return +r.valor || 0;
  const L = (lanc || []).filter(l => l.rec === r.id && l.tipo !== 'ajuste' && (+l.valor || 0) > 0).sort((a, b) => (b.recYm || b.data || '').localeCompare(a.recYm || a.data || '')).slice(0, 3);
  return L.length ? r2(L.reduce((s, l) => s + (+l.valor || 0), 0) / L.length) : +r.valor || 0;
}

/* fatura do cartão (mês do vencimento) em que uma data cai: baseDue() do app */
function baseDue(l, c) {
  if (l.fatura) return l.fatura;
  if (!c || !l.data) return (l.data || '').slice(0, 7);
  const ym = l.data.slice(0, 7), day = +l.data.slice(8), f = +c.fechamento || 1, v = +c.vencimento || 10, close = (c.fechaInc ? day <= f : day < f) ? ym : ymAdd(ym, 1);
  return v > f ? close : ymAdd(close, 1);
}

/* fatura paga: pagamentos da fatura cobrem o total (com 5% de folga), como fatPaga() do app */
function faturas(D) {
  const t = {}, v = {}, card = id => (D.cartoes || []).find(c => c.id === id);
  (D.lanc || []).forEach(l => {
    if (l.tipo === 'pagfat') { const q = l.cartao + '|' + l.fatura; v[q] = (v[q] || 0) + (+l.valor || 0); return; }
    const tipo = l.tipo || 'despesa'; if (!l.cartao || (tipo !== 'despesa' && tipo !== 'receita')) return;
    const c = card(l.cartao), N = Math.max(+l.parcelas || 1, 1), k0 = Math.min(Math.max(+l.parcela || 1, 1), N), b = baseDue(l, c);
    for (let j = k0; j <= N; j++) { const ov = l.ovr && l.ovr[j], val = +((ov && ov.valor !== undefined) ? ov.valor : l.valor) || 0, q = l.cartao + '|' + ymAdd(b, j - k0); t[q] = (t[q] || 0) + (tipo === 'receita' ? -val : val); }
  });
  return { paga: (cid, ym) => { const q = cid + '|' + ym, p = v[q] || 0; if (!(p > 0)) return false; const tt = t[q] || 0; return p >= tt - Math.max(1, tt * .05); } };
}

/* próximas ocorrências ainda não lançadas de uma conta fixa, como recPrevistos() do app */
function proximas(r, D, n, desde) {
  const out = [], F = faturas(D), c = r.cartao ? (D.cartoes || []).find(x => x.id === r.cartao) : null;
  let ym = desde;
  for (let g = 0; g < 36 && out.length < (n || 3); g++, ym = ymAdd(ym, 1)) {
    if (r.inicio && ym < r.inicio) continue;
    if (r.fim && ym > r.fim) break;
    if (r.meses && r.meses.length && !r.meses.includes(+ym.slice(5))) continue;
    if (r.parcelas && recN(r, ym) > +r.parcelas) break;
    if ((r.pula || []).includes(ym)) continue;
    if ((D.lanc || []).some(l => l.rec === r.id && l.recYm === ym)) continue;
    const data = recDia(r, ym), o = { mes: ym, data, valor: recV(r, D.lanc), descricao: recNome(r, ym) };
    if (c && r.tipo !== 'receita') { o.fatura = baseDue({ data }, c); if (F.paga(c.id, o.fatura)) o.aviso = `cai na fatura de ${o.fatura}, que já está paga: o app não mostra esta previsão`; }
    out.push(o);
  }
  return out;
}

module.exports = { pad, ymAdd, lastDay, dayIn, addD, mdiff, r2, feriados, ehUtil, utilAntes, recDia, recDiaTxt, recN, recNome, recV, baseDue, faturas, proximas };
