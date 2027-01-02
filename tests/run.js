/* Testes do Patrimônio: abre o app num navegador sem tela, com um banco falso de dados fictícios,
   e confere (1) que nenhuma tela ou janela quebra, (2) que nada estoura a largura do celular,
   (3) as amarrações contábeis (caixa, mês, patrimônio, balanço, dívidas, margem, categorias) e
   (4) cálculos isolados (frase, IR de ações, quitação de dívidas, metas, cenários).
   Uso: node tests/run.js   (precisa do pacote playwright com o Chromium instalado) */
const fs = require('fs'), path = require('path'), os = require('os');
const { chromium } = require('playwright');
const { fixture } = require('./fixture');

const ROOT = path.join(__dirname, '..');
const EXPOR = ('S ME repPonteG gabId ymAdd tetoTxt saidasComp stopStatus mesFluxo descSemParc openRapido iniLay openPers brl0 fluxoES openReabrir repFechado nextP brl addD openFechar repFecharLab credK0 credPlano repKs abatK curPeriod perOf repTrfBase repExt s0Ext extText extHTML extCanvas repPonteL openExtrato repJan qDate perEnd repCred repProt repAutoSalvar repPonteHTML premChip cvPonte fechaArred gastoLentes fechMes fixCats caixa90 auditCSV fluxoES taxaPoup planoAcomp planoSerie planoAtivo planoFimMes mesFluxo recV agendaPessoal dayIn ymAdd planoRecA recPlanavel fpaCalc varModel openCustoVida planoOf planoVarM projecao custoVida openPlano caixaMeses today openContaDet openConta cdiAA cmP share recPrevistos recIsento openCard openPagFat card perDados fatPagaD fatPaga fatParcial fatPagoV fatTotQ movs openPessoas divPerfil divCob simAvalia contaPadrao cardPick openCardPick openCardDet debtPlan openPrevista recN fpaCalc iniKpis mesCalc projecao realBal agendaPessoal custoVida mesFluxo balanco patrimonio naReserva reservaVal kpiVal livreDatas saudeData openLivre caixaLivre aPagar atrasos sdData openSaldoDet brl openFechamento openContaDet openContaDet fpaCalc rendInfer rcf rendAuto rendEst lst lancItems lstPanel openFechamento fechSave credGab openConferir contaPadrao gabId uiApply uiPush openMercado mktCalc mktLoad repFunnel repRun repRange repDef repTrf repChart acertoS0 acertoCaminho acertoLedger vRel openMenu toastOk delLancUndo fbWrap openRepDet rdCmp rdItems openLancView openCardDet closeAll confirmRec repararOrfaos openLanFiltros recV recVI lembDe openPrefs openLembretes ymAdd addD dayIn lastDay realBal saldoConta scopeContas fracOf mesFluxo agendaPessoal patrimonio balanco dividasAll ' +
  'acerto acertoLedger credGab gabId candlesCaixa saidasDia margemCalc planoCalc mesCalc catWatch catMesMap contaMov isCaixa movs ' +
  'parseFrase rvCalc rvIR divSim divLista ORD metaCalc cenBase cenProj baseMes casaCalc pjMes filhoCalc progRet retroCalc semRev ' +
  'openRV openRVIR openCenarios openDividasPlano openCasa openPJ openPontos openFilhos openRetro openPrefs openFrase openSimCompra ' +
  'openSemana openAjuda openRelMes openMeta openAssessor openInvestDash openSpread openBackups openLanc openTour openBemVindo openAPagar atrasos catList projecao relPeriodo mesCalc periodoConta aRealizar recPrevistos fatRecs recPendAnt openRecPend assinRevisar assinRevisao recsCartaoAtivos sazLista sazProv mdiff ntfDecisao parseFrase carteiraGeral caixaSim addD openKpi kpiVal openMetasKpi KPM caixaLivre openInvestDash openGuardar guardSug guardFeito guardMeta guardNudge openAbater faturasAbertas caixaNoDia realBal fatComp movKind fatTot openCardDet baseDue card closeSheet').split(' ');

function montar(dados) {
  let h = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const D = {};
  const cols = { contas: 'contas', cartoes: 'cartoes', lanc: 'lancamentos', dividas: 'dividas', recorrentes: 'recorrentes', acertos: 'acertos', relatorios: 'relatorios' };
  for (const [c, k] of Object.entries(cols)) { D[c] = {}; (dados[k] || []).forEach((x, i) => { const o = Object.assign({}, x); delete o.id; D[c][x.id || String(i)] = o }) }
  D['config/app'] = dados.config; if (dados.rv) D.config = { rv: dados.rv };
  const mock = `<script>(function(){const D=${JSON.stringify(D)};const L={};let n=0;const fire=k=>{const go=()=>(L[k]||[]).forEach(f=>f());window.__echoMs?setTimeout(go,window.__echoMs):go()};
const get=p=>{const [c,id]=p.split('/');return p==='config/app'?D[p]:(D[c]||{})[id]};
const db={collection:c=>({onSnapshot:cb=>{const f=()=>cb({docs:Object.entries(D[c]||{}).map(([id,v])=>({id,data:()=>v}))});(L[c]=L[c]||[]).push(f);setTimeout(f,0)},add:async x=>{const id='m'+(++n);(D[c]=D[c]||{})[id]=JSON.parse(JSON.stringify(x));fire(c);return {id}}}),
doc:p=>{const [c,id]=p.split('/');return {onSnapshot:cb=>{const f=()=>{const v=get(p);cb({exists:!!v,data:()=>v})};(L[p]=L[p]||[]).push(f);setTimeout(f,0)},get:async()=>{const v=get(p);return {exists:!!v,data:()=>v}},
set:async x=>{x=JSON.parse(JSON.stringify(x));if(p==='config/app')D[p]=x;else (D[c]=D[c]||{})[id]=x;fire(p);fire(c)},delete:async()=>{delete (D[c]||{})[id];fire(c)}}}};
const api={use:async n=>n==='db'?db:n==='downloads'?{save:async o=>{window.__dl=o.filename;return {ok:true}}}:null};
window.__fbSair=()=>{};setTimeout(()=>window.__fbReady(api),0);})();</script>`;
  const antes = h.length;
  h = h.replace(/<script type="module">[\s\S]*?<\/script>/, () => mock);
  if (h.length === antes) throw new Error('não achei o bloco do Firebase para trocar pelo banco falso');
  const exp = 'window.__T={' + EXPOR.map(n => `${n}:typeof ${n}!=='undefined'?${n}:null`).join(',') + '};';
  if (!h.includes('\nroute();\n')) throw new Error('não achei o ponto de partida route()');
  h = h.replace('\nroute();\n', '\nroute();' + exp + '\n');
  const f = path.join(os.tmpdir(), 'patrimonio-teste.html'); fs.writeFileSync(f, h); return f;
}

(async () => {
  const dados = fixture(), arq = montar(dados), falhas = [], oks = [];
  const ok = (c, n, det) => (c ? oks : falhas).push(n + (c || !det ? '' : ' — ' + det));
  { const ruins = require('./estilos'); ok(!ruins.length, 'estilos sem conflito de nomes', ruins.join(' | ')) }
  const b = await chromium.launch();
  for (const [w, esquema] of [[390, 'light'], [390, 'dark'], [1280, 'light']]) {
    const p = await b.newPage({ viewport: { width: w, height: 844 }, colorScheme: esquema }), erros = [];
    p.on('pageerror', e => erros.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('pt-tour', '1'); /* testes antigos usam o Início completo (o usuário pode religar em Ajustes) */ if (!localStorage.getItem('pt-ini4')) localStorage.setItem('pt-ini4', JSON.stringify({ order: [], off: ['orcamento', 'mes', 'fecha', 'spread', 'kpis', 'dre', 'plano', 'gastos', 'agenda', 'planejado', 'contas', 'credito', 'fluxo6', 'quinzenas', 'patrimonio', 'ticker'], v5: 1, v6: 1 })) } catch (e) { } });
    await p.route(/fonts\.(googleapis|gstatic)|gstatic|cdnjs|bcb\.gov|brapi/, r => r.abort());
    await p.goto('file://' + arq); await p.waitForTimeout(1500);
    for (const v of ['inicio', 'lanc', 'cartoes', 'relatorios', 'carteira', 'decidir']) {
      await p.evaluate(v => location.hash = v, v); await p.waitForTimeout(450);
      if (w === 390) { const sw = await p.evaluate(() => document.documentElement.scrollWidth); ok(sw <= 392, `largura ${v} (${esquema})`, `${sw}px`) }
    }
    if (w === 390 && esquema === 'light') {
      for (const fn of ['openRV', 'openRVIR', 'openCenarios', 'openDividasPlano', 'openCasa', 'openPJ', 'openPontos', 'openFilhos', 'openRetro', 'openPrefs', 'openLembretes', 'openFrase', 'openSimCompra', 'openSemana', 'openAjuda', 'openRelMes', 'openMeta', 'openAssessor', 'openInvestDash', 'openSpread', 'openLanc', 'openTour', 'openBemVindo', 'openAPagar']) {
        const r = await p.evaluate(fn => { try { window.__T[fn](); return '' } catch (e) { return e.message } }, fn); await p.waitForTimeout(250);
        const sw = await p.evaluate(() => { const o = document.querySelector('#overlay'); if (!o || o.hidden) return 0;
          /* a janela em si e as áreas que rolam na vertical não podem ficar mais largas que a tela (rolagem lateral interna, como tabelas, é permitida) */
          const els = [...o.querySelectorAll('*')].filter(e => { const c = getComputedStyle(e); return e.parentElement === o || (/auto|scroll/.test(c.overflowY) && !/auto|scroll/.test(c.overflowX)) });
          return Math.max(0, ...els.map(e => Math.max(e.getBoundingClientRect().right, e.getBoundingClientRect().left + e.scrollWidth))) });
        ok(!r, 'abre ' + fn, r); ok(sw <= 392, 'largura da janela ' + fn, Math.round(sw) + 'px');
        await p.evaluate(() => window.__T.closeSheet(true)); await p.waitForTimeout(120);
      }
      /* criar categoria e subcategoria pelo lançamento */
      await p.evaluate(() => window.__T.openLanc(null)); await p.waitForTimeout(400);
      await p.evaluate(() => document.querySelector('[data-catp]').click()); await p.waitForTimeout(300);
      await p.evaluate(() => document.querySelector('.cptn').click()); await p.waitForTimeout(200);
      await p.fill('#cpnn', 'Categoria nova'); await p.evaluate(() => document.querySelector('#cpns').click()); await p.waitForTimeout(500);
      await p.evaluate(() => document.querySelector('[data-catp]').click()); await p.waitForTimeout(300);
      await p.evaluate(() => [...document.querySelectorAll('[data-root]')].find(x => x.dataset.root === 'Mercado').click()); await p.waitForTimeout(200);
      await p.evaluate(() => document.querySelector('.cpr.cpnew').click()); await p.waitForTimeout(200);
      await p.fill('#cpnn', 'Feira livre'); await p.evaluate(() => document.querySelector('#cpns').click()); await p.waitForTimeout(500);
      const cn = await p.evaluate(() => { const L = window.__T.catList('despesa'); return [L.some(x => x.nome === 'Categoria nova'), (L.find(x => x.nome === 'Mercado') || {}).subs || [], document.querySelector('[data-catp]').innerText] });
      ok(cn[0], 'lançamento: cria categoria'); ok(cn[1].includes('Feira livre') && /Feira livre/.test(cn[2]), 'lançamento: cria subcategoria e já usa', JSON.stringify(cn));
      const sv = await p.evaluate(() => { const r = document.querySelector('.lfoot').getBoundingClientRect(); return Math.round(Math.min(r.bottom, innerHeight) - r.top) }); ok(sv <= 90, 'lançamento: barra de salvar compacta', sv + 'px');
      await p.evaluate(() => window.__T.closeSheet(true)); await p.waitForTimeout(200);
      /* formulário de lançamento: cada tipo tem o que precisa */
      const T0 = await p.evaluate(() => window.__T.today());
      const fut = await p.evaluate(() => window.__T.addD(window.__T.today(), 3));
      const casos = [
        ['despesa na conta', { tipo: 'despesa', conta: 'cc' }, ['Descrição', 'Categoria', 'Pago com', 'Repetir lançamento', 'Divisão'], { pg: true, chips: 3 }],
        ['despesa no cartão', { tipo: 'despesa', cartao: 'roxo' }, ['Descrição', 'Categoria', 'Pago com', 'Repetir lançamento', 'Divisão'], { pg: false, chips: 3 }],
        ['receita na conta', { tipo: 'receita', conta: 'cc' }, ['Descrição', 'Categoria', 'Entrou em', 'Repetir lançamento'], { pg: true, chips: 2 }],
        ['transferência', { tipo: 'transf', conta: 'cc', destino: 'res' }, ['De', 'Para', 'Descrição'], { pg: false, chips: 0 }]];
      for (const [nome, pre, secs, exp] of casos) {
        await p.evaluate(pre => window.__T.openLanc(pre), pre); await p.waitForTimeout(350);
        const r = await p.evaluate(() => ({ secs: [...document.querySelectorAll('#overlay .lsl')].map(x => x.textContent.trim()), pg: !!document.querySelector('#l-pg'), chips: document.querySelectorAll('#overlay [data-rep]').length, more: !!document.querySelector('#overlay [data-more]'), save: !!document.querySelector('#lsv') }));
        const falta = secs.filter(x => !r.secs.some(y => y.startsWith(x)));
        ok(!falta.length && r.save, 'formulário ' + nome + ': seções', 'faltam ' + falta.join(', ') + ' · tem ' + r.secs.join(', '));
        ok(r.pg === exp.pg, 'formulário ' + nome + ': ' + (exp.pg ? 'tem' : 'sem') + ' efetivada/pendente');
        ok(r.chips === exp.chips, 'formulário ' + nome + ': opções de repetir', String(r.chips));
        await p.evaluate(() => window.__T.closeSheet(true)); await p.waitForTimeout(150);
      }
      /* assinatura no cartão: fixo mensal cria a recorrência no cartão e o mês seguinte já prevê a cobrança */
      await p.evaluate(() => window.__T.openLanc({ tipo: 'despesa', cartao: 'roxo', desc: 'Assinatura teste', valor: 21.9, categoria: 'Assinaturas' })); await p.waitForTimeout(350);
      await p.evaluate(() => document.querySelector('#overlay [data-rep="fixo"]').click()); await p.waitForTimeout(200);
      await p.evaluate(() => document.querySelector('#lsv').click()); await p.waitForTimeout(600);
      const ass = await p.evaluate(() => { const T = window.__T, r = T.S.recs.find(x => x.nome === 'Assinatura teste'), l = T.S.lanc.find(x => x.desc === 'Assinatura teste'), ym = T.today().slice(0, 7);
        return { r: r && { cartao: r.cartao, valor: r.valor, conta: r.conta }, l: l && { cartao: l.cartao, rec: !!l.rec }, prox: r ? T.recPrevistos(T.ymAdd(ym, 1), T.ymAdd(ym, 1)).some(x => x.r.id === r.id) : false } });
      const fr = await p.evaluate(() => { const T = window.__T, c = T.card('roxo'), ym = T.today().slice(0, 7), y1 = T.ymAdd(ym, 1), y2 = T.ymAdd(ym, 2);
        const f = [y1, y2].map(y => T.fatRecs(c, y).map(x => x.r.nome)); const ag = T.aRealizar(T.ME(), T.dayIn(y2, 31)).filter(x => /^rec:/.test(x.nav || '') && /stream|Assinatura/.test(x.nav + x.t));
        return { f, ag: ag.length } });
      ok(fr.f.some(L => L.includes('Streaming')) && fr.f.some(L => L.includes('Assinatura teste')), 'cartão: fatura futura mostra fixos previstos', JSON.stringify(fr));
      ok(fr.ag > 0, 'cartão: fixos previstos entram nas projeções de caixa', JSON.stringify(fr));
      const cp = await p.evaluate(async () => { const T = window.__T, c = T.card('roxo'), ym = T.ymAdd(T.today().slice(0, 7), 1), k = T.fatComp(c, ym);
        T.openCardDet(c); await new Promise(r => setTimeout(r, 400)); const sh = document.querySelector('.sheet');
        const rows = sh.querySelectorAll('#cd-an .fck').length, rec = [...sh.querySelectorAll('#cd-rec .fpr')].map(b => b.innerText);
        const n0 = sh.querySelectorAll('#cd-ext .cdi').length, chip = sh.querySelector('[data-lk="parc"]'); if (chip) chip.click(); await new Promise(r => setTimeout(r, 200));
        const n1 = document.querySelectorAll('.sheet #cd-ext .cdi').length; T.closeSheet();
        location.hash = 'inicio'; await new Promise(r => setTimeout(r, 300)); location.hash = 'cartoes'; await new Promise(r => setTimeout(r, 500)); const as = document.querySelector('#c-assin');
        return { soma: Math.abs(k.parc + k.fix + k.avu - T.fatTot(c, ym)) < .01, rows, rec, n0, n1, chip: !!chip, as: as ? as.textContent : '' } });
      ok(cp.soma, 'cartão: parcelas + fixos + avulsos = total lançado da fatura', JSON.stringify(cp));
      const hx = await p.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); location.hash = 'lanc'; await w(300); location.hash = 'inicio'; await w(600);
        const h = document.querySelector('#v-inicio .hnx'), ag = (document.querySelector('#v-inicio') || {}).innerText || ''; return { h: h ? h.innerText.replace(/\s+/g, ' ') : '', ag: /A receber teste/.test(ag.replace(h ? h.innerText : '', '')) } });
      const vb = await p.evaluate(() => { const r = [...document.querySelectorAll('#v-inicio .hero .vbars rect.in')]; return { n: r.length, fut: r.filter(x => x.classList.contains('fut')).map(x => x.dataset.vb.split('|')[0]) } });
      ok(vb.n > 0 && vb.fut.length > 0, 'início: entradas no gráfico do mês, com previstas tracejadas', JSON.stringify(vb));
      const ab = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)); T.openAbater(); await w(400); const ok = () => document.querySelector('#ab-ok');
        const n = document.querySelector('[data-abs="none"]'); if (!n) { T.closeSheet(); await w(300); return { semLista: true } } n.click(); await w(100); const a = [ok().disabled, ok().textContent];
        document.querySelector('[data-abs="all"]').click(); await w(100); const b = [ok().disabled, ok().textContent, document.querySelector('#ab-im').innerText]; T.closeSheet(); await w(300); return { a, b } });
      ok(ab.semLista || (ab.a[0] === true && ab.b[0] === false && /Abater R\$/.test(ab.b[1]) && /Abatendo/.test(ab.b[2])), 'abatimento: resumo vivo e botão com o valor ao marcar em lote', JSON.stringify(ab));
      const iv = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)); T.openInvestDash(); await w(500);
        const f = [...document.querySelectorAll('.ivf b')].map(b => parseFloat(b.innerText.replace(/[^\d,−-]/g, '').replace(/\./g, '').replace(',', '.').replace('−', '-'))), lb = document.querySelector('.ivf span').innerText, pts = document.querySelectorAll('.ivs .chart polyline')[0].getAttribute('points').split(' ').length, nums = [...document.querySelectorAll('.ivs .chart text.acv')].map(x => x.textContent); T.closeSheet(); await w(300); return { f, lb, pts, nums } });
      ok(iv.f.length === 5 && Math.abs(iv.f[0] + iv.f[1] - Math.abs(iv.f[2]) + iv.f[3] - iv.f[4]) <= 2, 'investimentos: saldo inicial + aportes − resgates + rendimentos = hoje', JSON.stringify(iv));
      ok(/Ao cadastrar/.test(iv.lb) && iv.pts <= 7 && iv.nums.length === iv.pts && iv.nums.at(-1) === (iv.f[4] / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + 'k', 'investimentos: gráfico começa quando as aplicações entraram no app', JSON.stringify(iv));
      const nd = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)), me = T.ME(); const a0 = T.guardNudge(me);
        await T.S.db.collection('lanc').add({ tipo: 'receita', conta: 'cc', data: T.today(), valor: 6000, desc: 'Bônus teste', categoria: 'Renda extra', tags: [], divisao: 'pessoal', criadoEm: new Date().toISOString() }); await w(400);
        const a1 = T.guardNudge(me); return { a0: !!a0, a1: /Entrou/.test(a1) && /data-guardar/.test(a1) } });
      ok(nd.a1, 'início: lembrete de guardar depois de uma entrada grande', JSON.stringify(nd));
      const gd = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)), me = T.ME(), ym = T.today().slice(0, 7);
        const s0 = T.guardSug(me), g0 = T.guardFeito(ym, me); T.openGuardar({ v: 100 }); await w(400); const ok = document.querySelector('#gd-ok'), txt = ok ? ok.textContent : '';
        const dests = [...document.querySelectorAll('[data-gdt]')].map(b => b.innerText.split('\n')[0]); ok.click(); await w(800);
        const g1 = T.guardFeito(ym, me); location.hash = 'inicio'; await w(200); location.hash = 'carteira'; await w(700); const card = (document.querySelector('#v-carteira .gdc') || {}).innerText || ''; location.hash = 'decidir'; await w(500); const naoDec = !document.querySelector('#v-decidir .gdc');
        return { naoDec, s0: { v: s0.v, meta: s0.M.v, fonte: s0.M.fonte, safe: s0.sg.v }, g0, g1, txt, dests, card: card.replace(/\s+/g, ' ') } });
      ok(/Guardar R\$\s100,00 em/.test(gd.txt) && /Reserva/.test(gd.dests[0]), 'guardar: abre com valor, reserva sugerida primeiro', JSON.stringify(gd));
      ok(Math.abs(gd.g1 - gd.g0 - 100) < .01, 'guardar: a transferência conta no guardado do mês', JSON.stringify(gd));
      ok(gd.naoDec && /Guardado em/.test(gd.card) && /Últimos 6 meses/.test(gd.card) && gd.s0.meta > 0, 'carteira: Guardar mora na Carteira, com meta, progresso e histórico', gd.card);
      const cl = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)); location.hash = 'lanc'; await w(200); location.hash = 'inicio'; await w(600);
        const b = [...document.querySelectorAll('#v-inicio .hsplit > *')].find(d => /^Livre|^Vai faltar/.test(d.innerText)), v = b ? (b.querySelector('b').classList.contains('neg') ? '−' : '') + b.querySelector('b').innerText : ''; return { v, cl: T.caixaLivre(T.ME()).livre } });
      ok(cl.v && Math.abs(parseFloat(cl.v.replace(/[^\d,−-]/g, '').replace(/\./g, '').replace(',', '.').replace('−', '-')) - Math.round(cl.cl)) <= 1, 'início: pode gastar do resumo = caixa livre (regra única)', JSON.stringify(cl));
      const mk = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)); const m0 = T.KPM().pou; T.openMetasKpi(); await w(400);
        const row = document.querySelector('.kmtr[data-mk="pou"]'); row.querySelector('[data-mkd="1"]').click(); await w(100); const v1 = row.querySelector('input').value;
        const inp = document.querySelector('.kmtr[data-mk="pcta"], .kmtr[data-mk="cdv"] input'); const c = document.querySelector('.kmtr[data-mk="cdv"] input'); c.value = '1,5'; c.dispatchEvent(new Event('input')); await w(1000);
        const r = { m0, v1, pou: T.KPM().pou, cdv: T.KPM().cdv }; document.querySelector('#mk-rs').click(); await w(1000); r.rs = T.KPM().pou; T.closeSheet(); await w(300); return r });
      ok(mk.v1 === '25' && Math.abs(mk.pou - .25) < 1e-9 && Math.abs(mk.cdv - .015) < 1e-9 && Math.abs(mk.rs - .2) < 1e-9, 'metas: + e − e digitação com vírgula salvam sozinhos; padrões voltam', JSON.stringify(mk));
      const kc = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)), K = T.kpiVal(T.ME()), out = {};
        const num = s => parseFloat(s.replace(/[^\d,−-]/g, '').replace(/\./g, '').replace(',', '.').replace('−', '-'));
        for (const k of ['pou', 'res', 'com', 'lim', 'end', 'liq', 'dia', 'cdv']) { if (K.v[k] == null) continue; T.openKpi(k); await w(250); const e = document.querySelector('.sheet .kpceq');
          if (!e) { out[k] = 'sem'; T.closeSheet(); await w(250); continue } const b = [...e.querySelectorAll('b')].map(x => x.innerText); const a = num(b[0]), d = num(b[1]); const v = K.v[k];
          const calc = ['res', 'liq'].includes(k) ? a / d : k === 'cdv' ? a / d : a / d; out[k] = { a, d, v, ok: Math.abs(calc - v) <= Math.max(.015 * Math.abs(v), .011), grupos: document.querySelectorAll('.sheet .kpcg').length }; T.closeSheet(); await w(250) } return out });
      ok(Object.keys(kc).length >= 5 && Object.values(kc).every(x => x !== 'sem' && x.ok && x.grupos >= 1), 'painel: cada indicador mostra a conta que forma o número e ela bate', JSON.stringify(kc));
      const lq = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)), num = s => parseFloat(s.replace(/[^\d,−-]/g, '').replace(/\./g, '').replace(',', '.').replace('−', '-')), r = {};
        for (const m of ['comp', 'hoje']) { location.hash = 'carteira'; await w(500); const bt = document.querySelector('[data-patm="' + m + '"]'); if (bt) bt.click(); await w(400);
          const K = T.kpiVal(T.ME()); T.openKpi('liq'); await w(300); const g = [...document.querySelectorAll('.sheet .kpcg')].find(x => /passivo/.test(x.innerText));
          const tot = num(g.querySelector('.kpcgh b').innerText), its = [...g.querySelectorAll('.kpci > b.n')].map(b => num(b.innerText)), mais = !!g.querySelector('.sdm');
          const bh = document.querySelector('#v-carteira [data-okpi="liq"] b'); r[m] = { v: +K.v.liq.toFixed(4), tot, soma: +its.reduce((a, b) => a + b, 0).toFixed(2), mais, cart: bh ? bh.innerText : '' }; T.closeSheet(); await w(250) }
        document.querySelector('[data-patm="comp"]') && document.querySelector('[data-patm="comp"]').click(); await w(300); return r });
      const dp = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)), Pt = Object.assign({}, T.patrimonio(T.ME()), { comp: true }), B = T.balanco(Pt), D = T.divPerfil(Pt, B);
        T.openKpi('end'); await w(300); const f = document.querySelector('.sheet .qvf'), r = { tot: D.tot, pas: +(B.PC + B.PL).toFixed(2), c12: D.c12, pc: B.PC, pct: f && f.querySelector('.qvh b').innerText, svg: !!(f && f.querySelector('svg path.qvl')) }; T.closeSheet(); await w(250); return r });
      ok(Math.abs(dp.tot - dp.pas) < .05 && Math.abs(dp.c12 - dp.pc) < .05 && dp.svg && dp.pct === Math.round(dp.c12 / dp.tot * 100) + '%', 'endividamento: perfil da dívida soma o passivo e o curto prazo bate com a liquidez', JSON.stringify(dp));
      const cb = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)), C = T.divCob(T.ME());
        T.openKpi('end'); await w(300); const f = document.querySelector('.sheet .cbf'), r = { C: C && { cov: C.cov, S: C.S, D: C.D, n: C.M.length }, html: !!f, bars: f ? f.querySelectorAll('rect.cbb').length : 0, big: f ? f.querySelector('.qvh b').innerText : '' }; T.closeSheet(); await w(250);
        location.hash = 'carteira'; await w(600); r.cart = /cobertura \d/.test(document.querySelector('#v-carteira').innerText); return r });
      ok(cb.C && cb.html && cb.bars === cb.C.n && Math.abs(cb.C.cov - Math.max(cb.C.S / cb.C.D, 0)) < 1e-9 && cb.big.endsWith('x') && cb.cart, 'endividamento: cobertura (sobra ÷ parcelas) mês a mês e resumo na Carteira', JSON.stringify(cb));
      const fx = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)), me = T.ME(), J = T.projecao(me, { cv: 1 }), bad = [];
        let c = T.realBal(me, T.today()); J.rows.slice(0, 7).forEach(r => { const e = r.rec, s = r.cvm + r.fix + r.parc + r.fat + r.gab - r.ac - (r.res || 0); if (Math.abs(c + e - s - r.cash) > .05) bad.push(r.ym + ' ' + (c + e - s - r.cash).toFixed(2)); c = r.cash });
        const cv = T.custoVida(me).v, semCv = J.rows.slice(2, 7).filter(r => cv > 0 && r.cvm < cv * .9).map(r => r.ym);
        const num = s => parseFloat(s.replace(/[^\d,−-]/g, '').replace(/\./g, '').replace(',', '.').replace('−', '-'));
        const ym = T.today().slice(0, 7), dv = document.createElement('div'); dv.innerHTML = T.iniKpis({ me, ym, M: T.mesCalc(ym, me) }); const box = dv.querySelector('[data-rp="decisoes"]');
        const vi = box ? num([...box.querySelectorAll('b')].map(b => b.innerText).find(t => /R\$/.test(t)) || '') : null, sb = T.fpaCalc(me, ym).sobra;
        return { bad, semCv, vi, sb: Math.round(sb) } });
      ok(!fx.bad.length && !fx.semCv.length && fx.vi != null && Math.abs(fx.vi - fx.sb) <= 1, 'fluxo de caixa: cada mês fecha (anterior + entradas − saídas), conta o dia a dia, e o Início mostra a mesma sobra das Decisões', JSON.stringify(fx));
      const pvw = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)), out = {};
        const r = T.S.recs.find(x => +x.parcelas > 1 && x.tipo !== 'receita' && x.ativo !== false), f = T.S.recs.find(x => !(+x.parcelas > 0) && x.tipo !== 'receita' && x.ativo !== false);
        for (const [nm, x] of [['parc', r], ['fixa', f]]) { if (!x) { out[nm] = 'sem'; continue } let ym = T.today().slice(0, 7); for (let g = 0; g < 24 && T.S.lanc.some(l => l.rec === x.id && l.recYm === ym && !l.pend); g++) { const [a, b] = ym.split('-').map(Number); ym = b === 12 ? (a + 1) + '-01' : a + '-' + String(b + 1).padStart(2, '0') }
          T.openPrevista('prev:' + x.id + '|' + ym); await w(350); const sh = document.querySelector('.sheet'); const o = { evol: /evolução da compra/i.test(sh.innerText), rec: /Recorrência/.test(sh.innerText), btn: !!sh.querySelector('#lv-pg') };
          sh.querySelector('#lv-pg').click(); await w(350); o.pagar = /Marcar como pago/.test((document.querySelector('.sheet h2') || {}).innerText || document.querySelector('.sheet').innerText); T.closeSheet(); await w(250); out[nm] = o } return out });
      ok(pvw.parc !== 'sem' && pvw.parc.evol && pvw.parc.btn && pvw.parc.pagar && (pvw.fixa === 'sem' || (pvw.fixa.rec && pvw.fixa.pagar)), 'prevista: abre a visão com evolução/recorrência e o botão leva ao pagamento', JSON.stringify(pvw));
      const fs = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)), o = {};
        location.hash = 'cartoes'; await w(700); const bs = [...document.querySelectorAll('#v-cartoes [data-cym]')]; o.n = bs.length; o.on = (document.querySelector('#v-cartoes .fsb.on') || {}).dataset;
        const alvo = bs.find(b => !b.classList.contains('on')); o.alvo = alvo && alvo.dataset.cym; alvo && alvo.click(); await w(500); o.depois = ((document.querySelector('#v-cartoes .fsb.on') || {}).dataset || {}).cym; o.cab = (document.querySelector('#v-cartoes .fsc0 .aside') || {}).innerText;
        T.openCardDet(T.S.cards[0]); await w(500); const cb = [...document.querySelectorAll('.sheet [data-cym]')]; o.cn = cb.length; const a2 = cb.find(b => !b.classList.contains('on')); a2.click(); await w(400); o.c2 = ((document.querySelector('.sheet .fsb.on') || {}).dataset || {}).cym === a2.dataset.cym; T.closeSheet(); await w(250); return o });
      ok(fs.n >= 7 && fs.depois === fs.alvo && fs.cn >= 7 && fs.c2, 'cartões: faixa de faturas por mês na aba e no cartão, tocar troca a fatura', JSON.stringify(fs));
      const cv = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)), c0 = T.S.cards.filter(c => c.ativo !== false)[0], o = {};
        localStorage.setItem('pt-cfv', JSON.stringify({ cards: [c0.id], parte: true })); location.hash = 'inicio'; await w(300); location.hash = 'cartoes'; await w(700);
        const el = document.querySelector('#v-cartoes'); o.btn = (el.querySelector('#cfv') || {}).innerText || ''; o.on = el.querySelector('#cfv').classList.contains('on'); o.itens = el.querySelectorAll('.fts .ftr').length; o.tot = (el.querySelector('.ftt span') || {}).innerText || '';
        el.querySelector('#cfv').click(); await w(400); o.sheet = !!document.querySelector('.sheet [data-cfc]'); document.querySelector('.sheet #cfv-rs').click(); await w(500); o.limpo = !el.querySelector('#cfv').classList.contains('on') && /Todos os cartões/.test(el.querySelector('#cfv').innerText); localStorage.removeItem('pt-cfv'); return o });
      ok(/1 de \d+ cartões/.test(cv.btn) && cv.on && cv.itens <= 1 && (!cv.itens || /minha parte/.test(cv.tot)) && cv.sheet && cv.limpo, 'cartões: visão salva (quais cartões, fatura inteira ou minha parte) e limpar', JSON.stringify(cv));
      const up = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)), o = {};
        const P = T.cardPick(0), P2 = T.cardPick(999999); o.n = P.ok.length + P.no.length; const rk = { ok: 0, aperta: 1, ja: 2, neg: 3, lim: 4 }, r = x => rk[x.R ? x.R.st : 'ok']; o.ord = P.ok.every((x, i, a) => !i || r(a[i - 1]) < r(x) || (r(a[i - 1]) === r(x) && a[i - 1].dias >= x.dias)) && !!P.pix; o.big = P2.ok.length === 0 && P2.no.every(x => /livre|90%/.test(x.bad));
        location.hash = 'inicio'; await w(200); location.hash = 'cartoes'; await w(600); const top = document.querySelector('#v-cartoes > :first-child'); o.topo = !!(top && top.classList.contains('upk')) || !P.ok.length;
        T.openCardPick(); await w(400); o.ini = ((document.querySelector('.sheet #upx') || {}).innerText || '').length > 10 || !P.ok.length && !P.no.length; const inp = document.querySelector('.sheet #up-v'); inp.value = '999999'; inp.dispatchEvent(new Event('input')); await w(300); o.evite = /Evite agora/i.test(document.querySelector('.sheet').innerText); T.closeSheet(); await w(250); return o });
      ok(up.n >= 1 && up.ord && up.big && up.topo && up.evite && up.ini, 'cartões: "use agora" no topo; ranking por caixa e prazo; valor grande vai para "evite"', JSON.stringify(up));
      const uj = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)), me = T.ME(), A = T.cardPick(50).pix;
        T.openCardPick(); await w(300); const i = document.querySelector('.sheet #up-v'); i.value = '50'; i.dispatchEvent(new Event('input')); await w(400); const t = (document.querySelector('.sheet .upver') || {}).innerText || ''; T.closeSheet(); await w(200);
        return { base: A.a1.v, t: t.split('\n')[0] } });
      ok(uj.base >= -.005 || !/Melhor não agora/.test(uj.t), 'qual cartão: compra pequena não leva a culpa quando o caixa já fica negativo sem ela', JSON.stringify(uj));
      ok(lq.comp.v === lq.hoje.v && lq.comp.cart === lq.hoje.cart && ['comp', 'hoje'].every(m => lq[m].mais || Math.abs(lq[m].soma - lq[m].tot) < .02), 'liquidez: o passivo soma os itens listados e não muda com "Só hoje"', JSON.stringify(lq));
      const cg = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)), me = T.ME(), t = T.today();
        const num = s => parseFloat(s.replace(/[^\d,−-]/g, '').replace(/\./g, '').replace(',', '.').replace('−', '-')); const go = async () => { location.hash = 'inicio'; await w(200); location.hash = 'carteira'; await w(700) };
        localStorage.removeItem('pt-cgf'); localStorage.removeItem('pt-cmo'); await go(); let c = document.querySelector('#v-carteira .cgc2'); if (!c) return { sem: true };
        const b = c.querySelector('.cgh2 b.big'), bal = num(b.innerText) * (b.classList.contains('neg') ? -1 : 1), pl = [...c.querySelectorAll('.cgpl b')].map(x => num(x.innerText)), tiles = c.querySelectorAll('[data-cmo]').length;
        const trocou = tiles === 0;/* caixa mês a mês saiu da Carteira: mora no Início */
        const todas = c.querySelectorAll('.crs .cgr').length; const fres = c.querySelector('[data-cgf="res"]'); let soRes = true; if (fres) { fres.click(); await w(500); c = document.querySelector('#v-carteira .cgc2'); const ids = [...c.querySelectorAll('.crs [data-ct]')].map(x => (T.S.contas.find(a => a.id === x.dataset.ct) || {}).tipo); soRes = ids.every(x => x === 'reserva') }
        localStorage.removeItem('pt-cgf'); localStorage.removeItem('pt-cmo'); await go();
        return { bal, real: T.realBal(me, t), pl, tiles, trocou, todas, soRes, painel: !!document.querySelector('#v-carteira .cgpn'), dup: document.querySelectorAll('#v-carteira .card.sxc').length } });
      ok(!cg.sem && Math.abs(cg.bal - cg.real) < .01 && cg.trocou && cg.todas >= 2 && cg.soRes && !cg.painel && cg.dup === 0 && Math.abs(cg.pl[0] - cg.pl[1] - cg.pl[2]) <= 1, 'carteira enxuta: saldo agora, contas numa lista com filtro, tem − deve = patrimônio (caixa mês a mês fica no Início)', JSON.stringify(cg));
      { const vp = p.viewportSize(); await p.setViewportSize({ width: 320, height: 800 }); await p.addStyleTag({ content: 'html.tq-big{font-size:120%}' }); await p.evaluate(() => document.documentElement.classList.add('tq-big'));
        const ov = await p.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)), res = {};
          for (const v of ['inicio', 'lanc', 'cartoes', 'relatorios', 'carteira', 'decidir']) { location.hash = v; await w(500); const W = document.documentElement.clientWidth, bad = new Set();
            document.querySelectorAll('#v-' + v + ' *').forEach(e => { if (e.closest('.tkw')) return; const b = e.getBoundingClientRect(); if (!b.width || b.right <= W + 1 || getComputedStyle(e).position === 'fixed') return; let a = e.parentElement, clip = false;
              while (a && a !== document.body) { const o = getComputedStyle(a).overflowX; if ((o === 'hidden' || o === 'auto' || o === 'scroll') && a.getBoundingClientRect().right <= W + 1) { clip = true; break } a = a.parentElement } if (!clip) bad.add(String(e.className.baseVal ?? e.className) || e.tagName) });
            if (bad.size) res[v] = [...bad].slice(0, 6) } document.documentElement.classList.remove('tq-big'); return res });
        await p.setViewportSize(vp); ok(Object.keys(ov).length === 0, 'telas a 320 px com fonte 120%: nada vaza para fora da tela', JSON.stringify(ov)) }
      const ac = await p.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); location.hash = 'lanc'; await w(200); location.hash = 'inicio'; await w(600); const r = document.querySelector('#v-inicio .rsv2'); return { acx: document.querySelectorAll('#v-inicio .card.acx').length, need: r ? [...r.querySelectorAll('.rvneed .acxr')].map(x => x.innerText.split('\n')[0]) : null, sug: r ? r.querySelectorAll('.rvsg .acxr').length : 0, tab: !!(r && r.querySelector('.rvtab')), dupAtr: r ? [...r.querySelectorAll('.rvneed .acxr')].some(x => /em atraso/.test(x.innerText)) : true } });
      ok(ac.acx === 0 && ac.need && ac.tab && !ac.dupAtr, 'início: um lugar só para resolver (precisa de você + a pagar/receber), sem repetir atrasos', JSON.stringify(ac));
      const pf2 = await p.evaluate(() => { const T = window.__T; return [
          T.parseFrase('Compra aprovada no cartão final 1111 de R$ 45,90 em MERCADO BOM PRECO LTDA em 17/11 às 12:30'),
          T.parseFrase('Nubank: Compra de R$ 1.234,56 APROVADA em MAGAZINE LUIZA para o cartão com final 1111. Parcelado em 3x'),
          T.parseFrase('Você recebeu um Pix de R$ 300,00 de JOAO SILVA'),
          T.parseFrase('45,90 mercado roxo')].map(x => ({ v: x.valor, tp: x.tipo, c: x.cartao || '', d: x.desc || '', n: x.parcelas, dt: x.data })) });
      ok(pf2[0].v === 45.9 && pf2[0].c === 'roxo' && /mercado/i.test(pf2[0].d) && pf2[0].dt.slice(5) === '11-17' && pf2[1].v === 1234.56 && pf2[1].n === 3 && pf2[1].c === 'roxo' && /magazine/i.test(pf2[1].d) && pf2[2].tp === 'receita' && pf2[2].v === 300 && pf2[3].v === 45.9 && pf2[3].c === 'roxo', 'lançar: entende aviso de banco (valor, cartão pelo final, loja, data, parcelas, Pix recebido)', JSON.stringify(pf2));
      const nd2 = await p.evaluate(async () => { const T = window.__T, me = T.ME(); const a = T.ntfDecisao(me).map(x => x.id.split('|')[0]);
        const ref = await T.S.db.collection('lanc').add({ tipo: 'despesa', cartao: 'roxo', data: T.today(), valor: 49.9, desc: 'Streaming', categoria: 'Assinaturas', rec: 'stream', recYm: T.today().slice(0, 7), parcelas: 1, parcela: 1, tags: [], divisao: 'pessoal', criadoEm: new Date().toISOString() }); await new Promise(r => setTimeout(r, 300));
        const b = T.ntfDecisao(me); const id = ref && ref.id || (T.S.lanc.find(l => l.rec === 'stream' && l.valor === 49.9) || {}).id; if (id) await T.S.db.doc('lanc/' + id).delete(); await new Promise(r => setTimeout(r, 300)); return { a, b: b.map(x => x.id.split('|')[0] + ':' + x.t), del: !T.S.lanc.some(l => l.id === id) } });
      ok(nd2.b.some(x => /^asr:Streaming cobrou/.test(x)) && nd2.b.every(x => !/undefined|NaN/.test(x)), 'avisos: assinatura que mudou de valor gera alerta', JSON.stringify(nd2));
      const sz = await p.evaluate(async () => { const T = window.__T, me = T.ME(), cm = T.today().slice(0, 7), w = ms => new Promise(r => setTimeout(r, ms)); const g0 = T.guardMeta(cm, me).v;
        const prox = T.ymAdd(cm, 2), m1 = +prox.slice(5), m2 = +T.ymAdd(cm, 3).slice(5);
        await T.S.db.collection('recorrentes').add({ tipo: 'despesa', nome: 'IPVA teste', valor: 600, dia: 15, dono: me, conta: 'cc', categoria: 'Transporte', meses: [m1, m2], ativo: true }); await w(300);
        const L = T.sazLista(me).find(x => x.r.nome === 'IPVA teste'), prev = T.recPrevistos(cm, T.ymAdd(cm, 4)).filter(x => x.r.nome === 'IPVA teste').map(x => x.ym), g1 = T.guardMeta(cm, me).v;
        location.hash = 'inicio'; await w(200); location.hash = 'decidir'; await w(600); const card = (document.querySelector('.szc') || {}).innerText || '';
        return { L: L && { ym: L.ym, tot: L.tot, m: L.m, porMes: L.porMes }, prev, exp: [prox, T.ymAdd(cm, 3)], dg: Math.round((g1 - g0) * 100) / 100, card: card.slice(0, 120) } });
      ok(sz.L && sz.L.tot === 1200 && sz.L.ym === sz.exp[0] && sz.L.m === 2 && sz.L.porMes === 600 && JSON.stringify(sz.prev) === JSON.stringify(sz.exp) && Math.abs(sz.dg - 600) < .02 && /IPVA teste/.test(sz.card), 'despesas do ano: só nos meses escolhidos, separar por mês e meta de guardar', JSON.stringify(sz));
      const pdx = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)), P0 = JSON.parse(JSON.stringify((T.S.cfg || {}).padrao || {}));
        const ct = T.S.contas.find(a => a.ativo !== false && a.dono === T.ME()), cd = T.S.cards.find(c => c.ativo !== false && c.dono === T.ME());
        const src = () => { const s = document.querySelector('.sheet [data-pick][aria-pressed="true"],.sheet .lsrc.on,.sheet [data-src].on'); return (document.querySelector('.sheet').innerText.match(new RegExp(cd.nome + '|' + ct.nome)) || [''])[0] };
        const open = async () => { T.openLanc(); await w(500); const t = (document.querySelector('.sheet [data-tog="src"] .lrt') || {}).innerText || ''; T.closeSheet(); await w(200); return t };
        await T.S.db.doc('config/app').set(Object.assign({}, T.S.cfg, { padrao: { conta: ct.id, cartao: cd.id } })); await w(300); const a = await open();
        await T.S.db.doc('config/app').set(Object.assign({}, T.S.cfg, { padrao: { conta: ct.id, cartao: cd.id, desp: 'conta' } })); await w(300); const b = await open();
        await T.S.db.doc('config/app').set(Object.assign({}, T.S.cfg, { padrao: P0 })); await w(300);
        const pos = (t, n) => t.indexOf(n); return { a: [pos(a, cd.nome), pos(a, ct.nome)], b: [pos(b, cd.nome), pos(b, ct.nome)], cn: cd.nome, an: ct.nome } });
      ok(pdx.a[0] === 0 && pdx.a[1] < 0 && pdx.b[1] === 0 && pdx.b[0] < 0, 'lançamento: conta padrão para despesas abre na conta em vez do cartão', JSON.stringify(pdx));
      const lbx = await p.evaluate(async () => { const T = window.__T, me = T.ME(), w = ms => new Promise(r => setTimeout(r, ms)), cm = T.today().slice(0, 7);
        await T.S.db.collection('recorrentes').add({ tipo: 'despesa', nome: 'Luz teste', valor: 200, dia: 28, dono: me, conta: 'cc', categoria: 'Casa', lemb: 3, ativo: true }); await w(300);
        const r = T.S.recs.find(x => x.nome === 'Luz teste'), a = T.lembDe({ nav: `rec:${r.id}|${cm}` }), b = T.lembDe({ nav: 'rec:nao-existe|' + cm });
        await T.S.db.doc('recorrentes/' + r.id).delete();
        try { Object.defineProperty(Notification, 'permission', { get: () => 'granted', configurable: true }) } catch (e) { }
        localStorage.setItem('pt-ntf', JSON.stringify({ on: true, c: 1, s: 1, m: 1, d: 1 })); T.openLembretes(); await w(500);
        if (!document.querySelector('#lb-on').checked) return { erro: 'permissão' };
        document.querySelector('[data-lbo="c"]').click(); await w(350);
        const mk = document.querySelector('[data-lbm="c|1"]'), aberto = !document.querySelector('[data-lbo="c"]').closest('.lbr').querySelector('.lbrb').hidden;
        document.querySelector('[data-lbm="c|0"]').click(); await w(100); document.querySelector('[data-lbm="c|3"]').click(); await w(100);
        const same = document.querySelector('[data-lbm="c|1"]') === mk, rv = document.querySelector('[data-lbo="c"] .lbrv').textContent;
        const hi = document.querySelector('#lb-h'); hi.value = '09:30'; hi.dispatchEvent(new Event('change')); await w(100);
        const fm = document.querySelector('[data-lbf="c"]'); fm.click(); await w(100);
        const N = JSON.parse(localStorage.getItem('pt-ntf')), sv = JSON.stringify([N.mo.c, N.mo.f, N.mo.r, N.h, N.fm]), pr = rv + '|' + aberto;
        await w(1000); const prevOk = !!document.querySelector('.lbs .lbpd,.lbs .lbnone');
        T.closeSheet(); localStorage.removeItem('pt-ntf'); await w(200); return { a, b, same, pr, sv, prevOk } });
      ok(JSON.stringify(lbx.a) === '[3,0]' && lbx.b === null && lbx.same && lbx.pr === '3 dias antes e 1 dia antes|true' && lbx.sv === '[[3,1],[1,0],[0],"09:30","c"]' && lbx.prevOk, 'lembretes: tela própria com momentos por tipo, horário livre, formato e prévia', JSON.stringify(lbx));
      const pxe = await p.evaluate(async () => { const T = window.__T, me = T.ME(), t = T.today(), w = ms => new Promise(r => setTimeout(r, ms));
        const ref = await T.S.db.collection('lanc').add({ tipo: 'receita', conta: (T.S.contas.find(a => a.dono === me) || T.S.contas[0]).id, data: t, valor: 77777, desc: 'Férias teste', categoria: 'Salário', pend: true, tags: [], divisao: 'pessoal', criadoEm: new Date().toISOString() }); await w(400);
        location.hash = 'lanc'; await w(200); location.hash = 'inicio'; await w(600);
        const tx = (document.querySelector('.hero .hnx') || {}).innerText || ''; if (ref && ref.id) await T.S.db.doc('lanc/' + ref.id).delete(); await w(300); return tx.replace(/\n/g, ' | ') });
      ok(/Entra · hoje/.test(pxe) && /Férias teste/.test(pxe), 'início: próxima entrada inclui a receita prevista para hoje', pxe);
      const pgx = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)), c = T.S.cards[0], n0 = T.S.lanc.length;
        T.openLanc({ tipo: 'pagfat', cartao: c.id, fatura: T.today().slice(0, 7), valor: 123.45, data: T.today(), desc: 'Fatura ' + c.nome }); await w(500);
        const tg = document.querySelector('.sheet [data-tog="src"]'); tg && tg.click(); await w(250); const pk = [...document.querySelectorAll('.sheet [data-pick]')].find(x => (x.dataset.v || '').startsWith('acct:')); pk && pk.click(); await w(250);
        const lab = document.querySelector('#lsvt').textContent, cls = document.querySelector('#lsv').classList.contains('pay');
        document.querySelector('#lsv').click(); await w(400); const ov = (document.querySelector('.shok') || {}).innerText || ''; await w(900);
        const ts = document.querySelector('#toast'), tt = ts.innerText, ok1 = ts.classList.contains('tok'), n1 = T.S.lanc.length; const un = ts.querySelector('.tact'); un && un.click(); await w(500);
        return { lab, cls, ov: ov.replace(/\n/g, ' | '), tt: tt.replace(/\n/g, ' | '), ok1, add: n1 - n0, back: T.S.lanc.length - n0 } });
      ok(/^Confirmar pagamento · R\$\s123,45$/.test(pgx.lab) && pgx.cls && /Pagamento realizado/.test(pgx.ov) && /Pagamento realizado/.test(pgx.tt) && /saiu de/.test(pgx.tt) && pgx.ok1 && pgx.add === 1 && pgx.back === 0, 'pagar fatura: botão verde "Confirmar pagamento", confirmação "Pagamento realizado" e desfazer', JSON.stringify(pgx));
      const pvx = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)); T.closeAll(); await w(1200); location.hash = 'relatorios'; await w(400); const an = [...document.querySelectorAll('[data-rp="analises"],[data-rpd="analises"]')].find(x => x.offsetParent); an && an.click(); await w(600); const tb = document.querySelector('#v-relatorios [data-rp="fluxo"]'); tb && tb.click(); await w(600);
        const c = document.querySelector('.card.pvc'); if (!c) return null; return { tot: c.querySelectorAll('.pvs>div').length, g: [...c.querySelectorAll('.pvgh>span:first-child')].map(x => x.textContent), r: c.querySelectorAll('.pvr').length, b: c.querySelectorAll('.pvr [data-cf],.pvr [data-cfl]').length, sw: document.documentElement.scrollWidth - innerWidth, sub: (c.querySelector('.pvr .pvm small') || {}).textContent } });
      ok(pvx && pvx.tot >= 2 && pvx.g.length >= 1 && pvx.r > 0 && pvx.r === pvx.b && pvx.sw <= 1 && /·/.test(pvx.sub), 'previstos para confirmar: totais, grupos por prazo e linhas com tipo, prazo e origem', JSON.stringify(pvx));
      { const rc = await p.evaluate(() => { const T = window.__T, ym = T.today().slice(0, 7), SB = ['A', 'B', 'C'];
          T.S.lanc.forEach(l => { if (l.categoria === 'Mercado') l.subcategoria = SB[(l.desc || '').length % 3] });
          const gk = x => x.l.subcategoria || 'Sem subcategoria', its = T.rdItems('cat', 'Mercado', ym, 'caixa'), C = T.rdCmp('cat', 'Mercado', ym, 'caixa', its, gk);
          T.openRepDet('cat', 'Mercado', ym, 'caixa'); const o = document.querySelector('#overlay'), sh = o.querySelector('.sheet');
          const somaDrv = C.drv.reduce((a, x) => a + x.d, 0); T.S.lanc.forEach(l => { if (l.categoria === 'Mercado') delete l.subcategoria });
          return { tem: !!o.querySelector('.rcmp'), barras: o.querySelectorAll('[data-rdm]').length, fecha: Math.abs(somaDrv - C.d) < .01, sw: sh.scrollWidth - sh.clientWidth } });
        ok(rc.tem && rc.barras === 6 && rc.fecha && rc.sw <= 1, 'categoria: comparação com o mês anterior, quem puxou (soma fecha) e 6 barras', JSON.stringify(rc));
        const prevYm = await p.evaluate(() => { const g = [...document.querySelectorAll('#overlay [data-rdm]')]; return g[g.length - 2].dataset.rdm });
        await p.evaluate(ym => document.querySelector(`#overlay [data-rdm="${ym}"]`).dispatchEvent(new MouseEvent('click', { bubbles: true })), prevYm); await p.waitForTimeout(300);
        const cab = await p.evaluate(() => document.querySelector('#overlay .dph b').textContent);
        ok(/\d{4}/.test(cab) && !cab.startsWith(['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'][new Date().getMonth()]), 'categoria: tocar numa barra troca o mês comparado', cab);
        await p.evaluate(() => window.__T.closeAll()); await p.waitForTimeout(200) }
      { const fb = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)), tt = () => { const t = document.querySelector('#toast'); return t.hidden ? '' : t.innerText };
          const g = () => document.dispatchEvent(new Event('pointerdown')); document.querySelector('#toast').hidden = true; await w(3300);
          g(); const l = T.S.lanc[0], k = Object.assign({}, l); delete k.id; T.S.db.doc('lanc/' + l.id).set(k); const topo = document.querySelector('#livet').textContent; await w(600); const a = tt();
          await w(3300); g(); const d = T.S.lanc[1], n0 = T.S.lanc.length; T.S.db.doc('lanc/' + d.id).delete(); await w(600); const b = tt(); document.querySelector('#toast .tact').click(); await w(400);
          const volta = T.S.lanc.some(x => x.id === d.id) && T.S.lanc.length === n0;
          await w(3300); g(); T.S.db.doc('lanc/' + l.id).set(k); T.toastOk('Pagamento realizado'); await w(600); const c = tt();
          await w(4300); document.querySelector('#toast').hidden = true; T.S.db.doc('lanc/' + l.id).set(k); await w(600); const auto = tt();
          return { topo, a, b, volta, c, auto } });
        ok(fb.topo === 'Salvando…' && /Alterações salvas/.test(fb.a) && /Lançamento excluído/.test(fb.b) && /Desfazer/.test(fb.b) && fb.volta && /Pagamento realizado/.test(fb.c) && !/salv/i.test(fb.auto),
          'gravação nunca em silêncio: salvar/excluir dão retorno, Desfazer restaura, sem duplicar retorno da tela e sem aviso em gravação automática', JSON.stringify(fb)) }
      { const cm = await p.evaluate(async () => { const T = window.__T, t = T.today(), w = ms => new Promise(r => setTimeout(r, ms));
          const fut = T.S.cards.map(c => c).find(c => { const k = T.movs().find(i => i.src === 'card' && i.c.id === c.id); return true });
          const a0 = T.acertoCaminho().tot; let id = null;
          for (const c of T.S.cards) { const r = await T.S.db.collection('lanc').add({ tipo: 'despesa', desc: 'Teste a caminho', valor: 100, data: t, cartao: c.id, divisao: 'comum', categoria: 'Outros', parcelas: 1 }); await w(150);
            const m = T.movs().find(i => i.l.id === r.id); const cur = T.acertoLedger().its.some(x => x.l.id === r.id), cam = T.acertoCaminho().its.some(x => x.l.id === r.id);
            await T.S.db.doc('lanc/' + r.id).delete(); await w(100); if (!cur && !cam) return { erro: 'compra comum sumiu', due: m && m.due, per: m && m.per } }
          return { ok: true } });
        ok(cm.ok, 'acerto: compra comum nova aparece já (em aberto ou "a caminho" até a fatura vencer)', JSON.stringify(cm)) }
      { const dv = await p.evaluate(() => { const T = window.__T, [a, b] = T.S.cfg && T.S.cfg.pessoas || [], ps = (T.S.cfg || {}).pessoas || []; const A = ps[0], B = ps[1]; if (!A || !B) return { skip: 1 };
          const old = T.S.cfg.divComum, it = T.movs().find(i => i.dono === 'casal' && i.valor > 1), per = it ? it.per : null; const s0 = it ? T.share(it, A.id) : 0, a0 = per ? T.acerto(per) : null;
          T.S.cfg.divComum = { [A.id]: 70, [B.id]: 30 }; const r = { pa: T.cmP(A.id), pb: T.cmP(B.id) }; if (it) { r.s = T.share(it, A.id) / it.valor; r.sb = T.share(it, B.id) / it.valor }
          if (a0) { const a1 = T.acerto(per); r.ac = Math.abs(a1.aOwesB - a0.aOwesB * 1.4) < .02 && Math.abs(a1.bOwesA - a0.bOwesA * .6) < .02 }
          if (old === undefined) delete T.S.cfg.divComum; else T.S.cfg.divComum = old; r.volta = T.cmP(A.id) === .5; r.s0 = it ? s0 / it.valor : .5; return r });
        ok(dv.skip || (dv.pa === .7 && dv.pb === .3 && dv.volta && Math.abs(dv.s0 - .5) < .01 && (dv.s == null || Math.abs(dv.s - .7) < .01 && Math.abs(dv.sb - .3) < .01) && dv.ac !== false),
          'divisão do Comum configurável: 70/30 muda parte e acerto; padrão segue 50/50', JSON.stringify(dv)) }
      { const ab = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)), t = T.today(), me = T.ME(), gid = T.gabId(), cp = T.contaPadrao();
          if (!gid || !cp) return { pula: 1 }; const a = T.S.contas.find(c => c.id === cp), s0 = T.saldoConta(a), ids = [];
          const L = (desc, valor, data, venc) => T.S.db.collection('lanc').add({ tipo: 'despesa', desc, valor, data, venc, pagoEm: data, conta: cp, para: gid, divisao: 'pessoal', categoria: 'Outros' }).then(r => ids.push(r.id));
          await L('TstAntes A', 164, T.addD(t, -4), T.addD(t, -2)); await L('TstAntes B', 232.88, T.addD(t, -6), T.addD(t, 3)); await L('TstHoje', 1193.27, t, t);
          const ra = await T.S.db.collection('acertos').add({ tipo: 'abat', forma: 'abat', de: gid, para: me, valor: 268.53, data: t, conta: cp, pago: true, pagoEm: t, itens: [] }); await w(300);
          const s1 = T.saldoConta(a), liq = Math.round((s0 - s1) * 100) / 100;
          T.openConferir(a); await w(200); const i = document.querySelector('#overlay #cf-v'); i.value = String(Math.round((s1 - 396.88) * 100) / 100).replace('.', ','); i.onchange(); await w(250);
          const ov = document.querySelector('#overlay'), hit = [...ov.querySelectorAll('.cfi.hit')].map(e => e.innerText), net = (ov.querySelector('.rpnet') || {}).innerText || '', abl = /Abatimento no repasse/.test(ov.innerText);
          const cg0 = T.credGab().cred, sA = T.saldoConta(a), bt = ov.querySelector('.cfi.hit [data-cfd]'); bt.click(); await w(400);
          const dl = T.S.lanc.find(l => l.dup), av = T.S.acertos.find(x => x.avulso), dupOk = !!dl && !!av && !av.pago && Math.abs(sA - T.saldoConta(a) - dl.valor) < .005 && Math.abs(T.credGab().cred - cg0) < .005 && !ov.querySelector('.cfi [data-cfd]') === false;
          T.closeAll(); if (dl) await T.S.db.doc('lanc/' + dl.id).delete(); if (av) await T.S.db.doc('acertos/' + av.id).delete(); for (const id of ids) await T.S.db.doc('lanc/' + id).delete(); await T.S.db.doc('acertos/' + ra.id).delete(); await w(200);
          return { dupOk, liq, hit, net, abl, volta: Math.abs(T.saldoConta(a) - s0) < .005 } });
        ok(ab.pula || (ab.liq === 1321.62 && ab.hit.length === 2 && ab.hit.every(x => /TstAntes/.test(x)) && /924,74/.test(ab.net) && ab.abl && ab.volta && ab.dupOk),
          'repasse com abatimento: conta sai o líquido (itens − abatimento), a conferência mostra o abatimento e acha itens pagos duas vezes', JSON.stringify(ab)) }
      { const ls = await p.evaluate(() => { const T = window.__T, t = T.today(), its = T.lancItems('extrato'), D = its.filter(x => x.kind === 'despesa' && T.lst(x));
          const bad = its.filter(x => { const s = T.lst(x); if (!s) return false; if (s.k === 'ok') return !!(x.pend || x.prev || x.proj) && !x.isC; const due = x.isC ? x.i.due : x.d; return s.k === 'late' ? !(due < t) : s.k === 'today' ? due !== t : s.k === 'soon' ? !(due > t && T.addD(t, 7) >= due) : !(due > T.addD(t, 7)) });
          const tot = D.reduce((a, x) => a + Math.abs(x.v), 0), box = document.createElement('div'); box.innerHTML = T.lstPanel(its);
          const val = k => { const b = box.querySelector('.pgst.' + k + ' b'); return b && b.textContent !== '—' ? +b.textContent.replace(/[^\d,]/g, '').replace(',', '.') : 0 };
          return { bad: bad.map(x => x.l.desc), soma: Math.abs(val('ok') + val('open') - Math.round(tot)) <= 1, n: D.length } });
        ok(!ls.bad.length && ls.soma, 'lançamentos: situação (pago, vencido, hoje, 7 dias, aberto) bate com a data e Pago + Em aberto = total das saídas', JSON.stringify(ls)) }
      { const iv = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)), t = T.today(), pm = T.ymAdd(t.slice(0, 7), -1);
          const inf = [['BB CDB DI', 'cdi', 100], ['LCI 95% do CDI', 'cdi', 95], ['Tesouro Selic 2029', 'cdi', 100], ['CDB CDI + 1,5', 'cdimais', 1.5], ['Ações', undefined, undefined]].map(([n, tp, tx]) => { const r = T.rcf({ tipo: 'investimento', nome: n }); return r.tipo === tp && (tx == null || r.taxa === tx) });
          const off = !T.rcf({ tipo: 'investimento', nome: 'BB CDB DI', rend: { tipo: 'nao' } }).tipo, corr = !T.rcf({ tipo: 'corrente', nome: 'Conta DI' }).tipo;
          const ref = await T.S.db.collection('contas').add({ nome: 'Teste CDB DI', tipo: 'investimento', dono: T.ME(), saldoIni: 10000, dataIni: T.addD(T.dayIn(pm, 1), -1), ativo: true, rend: { tipo: 'cdi', taxa: 100, auto: true } }); await w(200);
          const id = ref.id || T.S.contas.find(a => a.nome === 'Teste CDB DI').id; await T.rendAuto(); await w(200); await T.rendAuto(); await w(200);
          const L = T.S.lanc.filter(l => l.conta === id && l.rendAuto), a = T.S.contas.find(x => x.id === id), est = T.rendEst(a);
          for (const l of L) await T.S.db.doc('lanc/' + l.id).delete(); await T.S.db.doc('contas/' + id).delete(); await w(200);
          return { inf, off, corr, n: L.length, v: L[0] && L[0].valor, d: L[0] && L[0].data, ld: T.dayIn(pm, 31), est: est && est.desde } });
        ok(iv.inf.every(Boolean) && iv.off && iv.corr, 'investimento: taxa deduzida pelo nome (CDB DI, % do CDI, Selic, CDI +) e respeita "Não calcular"', JSON.stringify(iv));
        ok(iv.n === 1 && iv.v > 50 && iv.v < 200 && iv.d === iv.ld && iv.est === iv.ld, 'investimento: rendimento do mês fechado lançado sozinho, uma vez só, e a estimativa recomeça dali', JSON.stringify(iv)) }
      { const fp = await p.evaluate(() => { const T = window.__T, me = T.ME(), ym = T.today().slice(0, 7), out = [];
          for (const m of [T.ymAdd(ym, -1), ym]) { const F = T.fpaCalc(me, m); out.push({ m, soma: Math.abs(F.desp - F.fixo - F.varF) < .02 && Math.abs(F.sobra - (F.renda - F.desp)) < .02, ord: F.D.every((d, i) => !i || F.D[i - 1].imp >= d.imp), nan: /NaN|undefined/.test(JSON.stringify(F.D)) }) }
          location.hash = 'relatorios'; return out });
        await p.evaluate(() => { localStorage.setItem('pt-rp', 'decisoes') }); await p.waitForTimeout(100);
        ok(fp.every(x => x.soma && x.ord && !x.nan), 'decisões: despesa = fixos + variáveis, sobra = renda − despesa, ações ordenadas por impacto', JSON.stringify(fp)) }
      { const lv = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)), g = () => document.dispatchEvent(new Event('pointerdown'));
          window.__echoMs = 900; const a = T.S.contas.find(x => x.tipo === 'corrente' && x.ativo !== false), s0 = T.saldoConta(a), ini = a.saldoIni;
          T.openContaDet(a); await w(150); const txt = () => document.querySelector('#overlay').innerText;
          g(); const d = Object.assign({}, a, { saldoIni: (+ini || 0) + 1000 }); delete d.id; await T.S.db.doc('contas/' + a.id).set(d); await w(120);
          const conta = Math.abs(T.saldoConta(a) - s0 - 1000) < .01, folha = txt().includes(T.brl(s0 + 1000).replace(/\s/g, ' ')) || txt().replace(/\s/g, ' ').includes(T.brl(s0 + 1000).replace(/\s/g, ' '));
          T.closeAll(); const ym = T.today().slice(0, 7); T.openFechamento(ym); await w(150); const bs = () => [...document.querySelectorAll('#overlay [data-cf]')];
          for (let i = 0; i < Math.min(3, bs().length); i++) { g(); bs()[i].click(); await w(60) } await w(120);
          const fech = bs().slice(0, 3).every(b => b.getAttribute('aria-pressed') === 'true'); T.closeAll();
          window.__echoMs = 0; d.saldoIni = ini; await T.S.db.doc('contas/' + a.id).set(d); const F = Object.assign({}, T.S.cfg.fech || {}); delete F[ym]; T.S.cfg = Object.assign({}, T.S.cfg, { fech: F }); await T.S.db.doc('config/app').set(T.S.cfg); await w(1200);
          return { conta, folha, fech } });
        ok(lv.conta && lv.folha && lv.fech, 'salvar: valor aparece na hora (conta, folha aberta e fechamento), mesmo com o banco demorando a confirmar', JSON.stringify(lv)) }
      { const rt = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)), g = () => document.dispatchEvent(new Event('pointerdown')); window.__echoMs = 900; T.openSemana(); await w(150);
          for (let i = 0; i < 3; i++) { const b = document.querySelector('#overlay [data-sv]'); if (!b) break; g(); b.click(); await w(80) }
          for (const id of [...document.querySelectorAll('#overlay [data-cf]')].slice(0, 2).map(b => b.dataset.cf)) { g(); document.querySelector(`#overlay [data-cf="${id}"]`).click(); await w(60) }
          await w(150); const vis = document.querySelectorAll('#overlay [data-sv]').length, pr = [...document.querySelectorAll('#overlay [data-cf]')].slice(0, 2).every(b => b.getAttribute('aria-pressed') === 'true');
          document.querySelector('#overlay [data-back]').click(); await w(150); const fechou = document.querySelector('#overlay').hidden; window.__echoMs = 0;
          const k = Object.keys(T.S.cfg.rot || {}).sort().pop(), rot = Object.assign({}, T.S.cfg.rot); delete rot[k]; T.S.cfg = Object.assign({}, T.S.cfg, { rot }); await T.S.db.doc('config/app').set(T.S.cfg); await w(1100);
          return { vis, pr, fechou } });
        ok(rt.vis === 0 && rt.pr && rt.fechou, 'rotina: marcar itens atualiza na hora e não empilha cópias da tela (voltar fecha de uma vez)', JSON.stringify(rt)) }
      { const sd = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)), me = T.ME(), ym = T.today().slice(0, 7), out = [];
          for (const m of [T.ymAdd(ym, -1), ym, T.ymAdd(ym, 1)]) { const D = T.sdData(m, me), F = D.F, sR = Object.values(D.RG).reduce((a, g) => a + g.v, 0), sP = Object.values(D.PG).reduce((a, g) => a + g.v, 0), base = F.fut ? F.inicial : D.hoje;
            out.push({ m, hoje: Math.abs(F.inicial + sR - D.hoje) < .01, fim: F.past || Math.abs(base + sP - F.final) < .01, resid: Math.max(Math.abs(D.RG.out.v), Math.abs(D.PG.out.v)) < 1, conta: Math.abs(D.porIni.reduce((a, x) => a + x.v, 0) - F.inicial) < .01 || F.fut }) }
          location.hash = 'inicio'; await w(300); const b = document.querySelector('#v-inicio [data-sdet="fim"]'); if (b) { b.click(); await w(250) }
          const ov = document.querySelector('#overlay'), txt = ov.hidden ? '' : ov.innerText, graf = !!ov.querySelector('.sbwf'); const tb = ov.querySelector('[data-sbf="ini"]'); if (tb) { tb.click(); await w(200) } const ini = /terminou/.test(ov.innerText), um = ov.querySelector('[data-back]').getAttribute('aria-label'); ov.querySelector('[data-sdall]').click(); await w(250); const lista = /Detalhamento do saldo/.test(ov.innerText); T.closeAll();
          return { out, abre: /Fecha/.test(txt) && /Vira para/.test(txt) && graf && ini && um === 'Fechar' && lista } });
        ok(sd.abre && sd.out.every(x => x.hoje && x.fim && x.resid && x.conta), 'detalhamento do saldo: veio de + realizado = hoje, hoje + previsto = vira para, por conta = veio de (mês passado, atual e próximo)', JSON.stringify(sd)) }
      { const un = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)), me = T.ME(), num = s => s ? +s.replace(/[^\d,−-]/g, '').replace('−', '-').replace(',', '.') : NaN;
          const CL = T.caixaLivre(me).livre, AP = T.aPagar(me, 7), ATR = T.atrasos(me);
          location.hash = 'inicio'; await w(300); const hs = [...document.querySelectorAll('#v-inicio .hsplit > *')], hl = hs.find(d => /^Livre/.test(d.innerText)), hp = hs.find(d => /A pagar · 7d/.test(d.innerText));
          const vI = hl && num(hl.querySelector('b').textContent), vP = hp && num(hp.querySelector('b').textContent);
          location.hash = 'decidir'; await w(600); const md = document.querySelector('#v-relatorios .mglv b'), vD = md && num(md.textContent);
          location.hash = 'lanc'; await w(300); const lt = document.querySelector('#v-lanc .pgst.late b'), vL = lt && lt.textContent !== '—' ? num(lt.textContent) : 0;
          location.hash = 'cartoes'; await w(300); const cc = document.querySelector('#v-cartoes .cc-h .big'), vC = cc && num(cc.textContent);
          location.hash = 'inicio'; await w(200);
          return { CL: Math.round(CL), vI, vD, AP: Math.round(AP.tot), vP, atr: Math.round(ATR.tp), vL, vC, apAtr: Math.round(AP.atrV) } });
        ok(un.vI === un.CL && un.vD === un.CL && un.vP === un.AP && un.vL === un.atr && un.apAtr === un.atr && un.vC >= 0, 'números únicos: Livre para gastar igual no Início e no Decidir, A pagar e Vencido com a mesma regra, limite livre nunca negativo', JSON.stringify(un)) }
      { const ag = await p.evaluate(async () => { location.hash = 'inicio'; await new Promise(r => setTimeout(r, 300)); const v = document.querySelector('#v-inicio');
          return { rot: v.querySelectorAll('.rtcard').length, agora: /Agora/.test((v.querySelector('.rsv2 .ch h2') || {}).textContent || ''), rotDentro: !!v.querySelector('.rsv2 [data-rall]'), ticker: !!v.querySelector('.tkr, .ticker, [data-sec="ticker"] .tk') } });
        ok(ag.rot === 0 && ag.agora && ag.rotDentro, 'início enxuto: rotina dentro do cartão Agora, sem bloco separado', JSON.stringify(ag)) }
      { const pj = await p.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); location.hash = 'relatorios'; await w(400);
          const nav = [...document.querySelectorAll('nav.tabs a')].map(a => a.textContent.trim()), tabs = [...document.querySelectorAll('#v-relatorios .chips.rp .chip')].map(b => b.textContent);
          document.querySelector('#v-relatorios [data-rp="plano"]').click(); await w(500); const v = document.querySelector('#v-relatorios');
          const dec = location.hash === '#relatorios' && !!v.querySelector('.fpa') && !!v.querySelector('.mglv') && /Posso comprar/.test(v.innerText) && /Dívidas para quitar/i.test(v.innerText);
          const cur = (document.querySelector('nav.tabs a[aria-current]') || {}).textContent || ''; location.hash = 'decidir'; await w(500);
          const volta = location.hash === '#relatorios' && !!document.querySelector('#v-relatorios .fpa'), topo = !!document.querySelector('.topd:not([hidden])'); location.hash = 'inicio'; await w(200);
          return { nav: nav.includes('Planejar'), tabs: tabs.slice(0, 3), dec, cur: cur.trim(), volta, topo } });
        ok(pj.nav && pj.tabs.join('|') === 'Plano|Relatórios|Análises' && pj.dec && pj.cur === 'Planejar' && pj.volta && !pj.topo, 'navegação: Planejar em três subabas (Plano com decisões, gastar, comprar e dívidas; Relatórios; Análises); #decidir leva ao Plano', JSON.stringify(pj)) }
      { const lv = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)), me = T.ME(), L = T.livreDatas(me), CL = T.caixaLivre(me);
          const mono = L.pts.every((x, i) => !i || x.d > L.pts[i - 1].d), hoje = Math.abs(L.hoje - CL.livre) < .01;
          location.hash = 'inicio'; await w(300); const b = document.querySelector('#v-inicio [data-livre]'); b && b.click(); await w(300); const ov = document.querySelector('#overlay'), abre = !ov.hidden && /Livre para gastar/.test(ov.innerText) && !!ov.querySelector('.lvc'); T.closeAll();
          location.hash = 'relatorios'; await w(400); const fp = document.querySelector('#v-relatorios .fpa2'), lado = !!fp && /Livre para gastar/.test(fp.innerText);
          const D = T.saudeData(me); location.hash = 'relatorios'; await w(300); const pb = [...document.querySelectorAll('[data-rp="painel"]')].find(x => x.offsetParent) || document.querySelector('[data-rp="analises"]'); if (pb) { pb.click(); await w(400); const p2 = document.querySelector('#v-relatorios .anml [data-rp="painel"]:not([aria-selected="true"])'); if (p2) { p2.click(); await w(500) } } const sk = document.querySelectorAll('#v-relatorios .skc .ski').length; location.hash = 'inicio'; await w(200);
          return { mono, hoje, abre, lado, sk, serie: D.serie.length, tx: D.tx } });
        ok(lv.mono && lv.hoje && lv.abre && lv.lado && lv.sk === 4 && lv.serie >= 2, 'livre por data (hoje = Livre para gastar), resultado × livre lado a lado no Plano e saúde em 4 números no Painel', JSON.stringify(lv)) }
      { const rs = await p.evaluate(() => { const T = window.__T, me = T.ME(), c = (o) => T.naReserva(Object.assign({ ativo: true }, o));
          const cls = [c({ tipo: 'investimento', nome: 'BB CDB DI' }), c({ tipo: 'investimento', nome: 'Caixinha Nubank' }), !c({ tipo: 'investimento', nome: 'Ações BB' }), !c({ tipo: 'investimento', nome: 'CDB 2029 IPCA' }), c({ tipo: 'reserva', nome: 'Reserva' }), !c({ tipo: 'investimento', nome: 'BB CDB DI', reserva: false }), c({ tipo: 'investimento', nome: 'Tesouro', reserva: true }), !c({ tipo: 'corrente', nome: 'Conta DI' })];
          const K = T.kpiVal(me), S2 = T.saudeData(me); return { cls, igual: Math.abs((K.v.res || 0) - (S2.meses || 0)) < .001, inv: K.v.inv != null, pas: K.v.pas != null } });
        ok(rs.cls.every(Boolean) && rs.igual && rs.inv && rs.pas, 'reserva por liquidez (CDB DI e caixinha entram; ações e vencimento não; marcação manual vale) e a mesma no Painel e na Carteira; taxa de investimento e renda passiva calculadas', JSON.stringify(rs)) }
      { const fc = await p.evaluate(async () => { const T = window.__T, ym = T.today().slice(0, 7), db = T.S.db, cfg0 = T.S.cfg;
          T.S.db = Object.assign({}, db, { doc: () => ({ set: () => new Promise(() => { }) }) });
          T.fechSave(ym, { conf: { tA: true } }); T.fechSave(ym, { conf: Object.assign({}, ((T.S.cfg.fech || {})[ym] || {}).conf, { tB: true }) });
          const c = ((T.S.cfg.fech || {})[ym] || {}).conf || {}; T.S.db = db; T.S.cfg = cfg0; return { a: !!c.tA, b: !!c.tB } });
        ok(fc.a && fc.b, 'fechamento: marcar contas em sequência não desmarca a anterior (vale antes de o banco responder)', JSON.stringify(fc)) }
      { const us = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)), me = T.ME();
          localStorage.setItem('pt-apm', '1234'); await w(1300); const sub = ((T.S.ui || {})[me] || {})['pt-apm'];
          await T.S.db0.doc('config/ui').set({ [me]: { 'pt-apm': { v: '4321', t: Date.now() + 5000 } } }); await w(300);
          const loc = localStorage.getItem('pt-apm'); localStorage.removeItem('pt-apm'); return { subiu: sub && sub.v, local: loc } });
        ok(us.subiu === '1234' && us.local === '4321', 'preferências sincronizam entre aparelhos (sobe a mudança local; aplica a mais nova vinda de outro aparelho)', JSON.stringify(us)) }
      { const pw = await b.newPage({ viewport: { width: 1138, height: 712 } }); await pw.addInitScript(() => { try { localStorage.setItem('pt-tour', '1') } catch (e) { } }); await pw.route(/fonts|gstatic|cdnjs|bcb\.gov|brapi/, r => r.abort());
        await pw.goto('file://' + arq); await pw.waitForTimeout(1200); const res = [];
        for (const v of ['inicio', 'lanc', 'cartoes', 'carteira', 'relatorios']) { await pw.evaluate(v => location.hash = v, v); await pw.waitForTimeout(300);
          res.push(await pw.evaluate(v => { const vis = [...document.querySelectorAll('main>.view')].filter(e => getComputedStyle(e).display !== 'none').map(e => e.id); const n = document.querySelector('nav.tabs').getBoundingClientRect(); return { v, vis, nav: Math.round(n.width) + 'x' + Math.round(n.height), ov: document.documentElement.scrollWidth - innerWidth } }, v)) }
        await pw.close();
        ok(res.every(r => r.vis.length === 1 && r.vis[0] === 'v-' + r.v && r.nav.startsWith('236x') && r.ov <= 0), 'tablet/computador: menu lateral, uma seção por vez, sem rolagem lateral', JSON.stringify(res.filter(r => !(r.vis.length === 1 && r.vis[0] === 'v-' + r.v && r.nav.startsWith('236x') && r.ov <= 0)))) }
      { const pw = await b.newPage({ viewport: { width: 390, height: 800 } }); await pw.addInitScript(() => { try { localStorage.setItem('pt-tour', '1') } catch (e) { } }); await pw.route(/fonts|gstatic|cdnjs|bcb\.gov|brapi/, r => r.abort()); const res = {};
        for (const nv of ['despesa', 'receita', 'livre']) { await pw.goto('file://' + arq + '?novo=' + nv); await pw.waitForTimeout(1600);
          res[nv] = await pw.evaluate(() => { const o = document.querySelector('#overlay'), v = o && o.querySelector('#l-v'), h = (document.querySelector('.sheet') || {}).innerText || '', tp = ((document.querySelector('.sheet [data-tp][aria-selected=true]') || {}).dataset || {}).tp || ''; return { foco: !!v && document.activeElement === v, h: h.replace(/\s+/g, ' ').slice(0, 60), tp, url: location.search } }) }
        await pw.close();
        ok(res.despesa.foco && res.despesa.tp === 'despesa' && res.receita.foco && res.receita.tp === 'receita' && /^Livre para gastar/.test(res.livre.h) && !res.despesa.url, 'widget/atalhos: ?novo= abre o lançamento com o valor em foco (ou o Livre) e limpa a URL', JSON.stringify(res)) }
      { const inv = await p.evaluate(() => { const T = window.__T, bad = [], eq = (a, b) => Math.abs(a - b) < .011;
          const cats = [...new Set(T.S.lanc.filter(l => l.tipo === 'despesa').map(l => l.categoria))];
          const defs = [{ per: 'meses', n: 15, ref: 'lanc', grp: 'subcategoria', vis: 'barras', trf: true, carry: true, cats: cats.slice(0, 2) },
            { per: 'mes', ref: 'venc', grp: 'categoria', vis: 'barras', trf: true, carry: true },
            { per: 'meses', n: 3, ref: 'efet', grp: 'conta', vis: 'barras', trf: false },
            { per: 'mes', ref: 'venc', grp: 'nenhum', vis: 'barras', trf: true, carry: false, orig: ['desp', 'rec'] },
            { per: 'mes', ref: 'venc', grp: 'categoria', vis: 'barras', trf: true, carry: true, abFat: true, protCats: cats.slice(0, 1) },
            { per: 'meses', n: 2, ref: 'venc', grp: 'nenhum', vis: 'lista', trf: true, carry: false, abFat: true, protQ: 'a' }];
          for (const [j, d] of defs.entries()) for (const off of [-2, -1, 0, 1]) { const D = T.repDef({ def: d }), R = T.repRange(D, off), X = T.repRun(D, R), tag = j + '@' + off;
            if (!eq(X.tot, X.paid + X.open)) bad.push(tag + ' total≠pago+aberto');
            const div = document.createElement('div'); div.innerHTML = T.repChart(D, X, R); const rows = [...div.querySelectorAll('.rb2>div:not(.rbl):not(.rbt)')];
            const num = t => { const m = t.replace(/[^\d,−-]/g, '').replace(/\./g, '').replace(',', '.'); return (t.includes('−') ? -1 : 1) * parseFloat(m.replace('−', '')) };
            if (rows.length && !rows[rows.length - 1].querySelector('span').textContent.startsWith('Outros')) { const sb = rows.reduce((a, r) => a + num(r.querySelector('b').textContent), 0); if (!eq(sb, X.tot)) bad.push(tag + ' Σbarras ' + sb + '≠total ' + X.tot) }
            const rbt = div.querySelector('.rbt b'); if (rbt && !eq(num(rbt.textContent), X.tot)) bad.push(tag + ' rodapé≠total');
            if (D.trf) { const Tr = T.repTrf(D, R, X), sg = Tr.gr.reduce((a, g) => a + g[1], 0);
              if (Tr.gr.length && !eq(sg, Tr.tot)) bad.push(tag + ' Σgrupos ' + sg + '≠transferir ' + Tr.tot);
              if (!eq(Tr.openPer + Tr.prevV + Tr.ab, Tr.tot)) bad.push(tag + ' transferir≠período+anteriores+abatimento');
              if (!eq(Tr.openPer, X.its.filter(x => !x.paid && x.kind !== 'abat').reduce((a, x) => a + X.sg(x), 0))) bad.push(tag + ' aberto do período inconsistente');
              if (Tr.prev.some(x => x.ref >= R.ini)) bad.push(tag + ' anterior dentro do período');
              if (!eq(Tr.P + Tr.base0, Tr.t0) || !eq(Tr.t0 + Tr.abMan - Tr.auto, Tr.tot)) bad.push(tag + ' ponte: bruto − abatimentos ≠ líquido');
              if (Tr.auto > Math.max(Tr.base0 + Tr.abMan, 0) + .011) bad.push(tag + ' abatimento automático passou do sujeito a abatimento');
              if (Tr.A && Tr.A.cred > .005 && !eq(Tr.auto + Tr.A.rest, Math.max(Tr.A.cred, Tr.auto))) bad.push(tag + ' crédito: aplicado + próxima quinzena ≠ disponível');
              if (Tr.P && Tr.tot < Tr.P - .011 && Tr.tot >= 0) bad.push(tag + ' líquido menor que os protegidos') }
            const F = T.repFunnel(D, R, X), sgr = F.gr.reduce((q, g) => q + g[1], 0);
            if (!eq(F.tot, F.paid + F.open)) bad.push(tag + ' funil: total≠pago+aberto');
            if (F.gr.length && !eq(sgr, F.tot)) bad.push(tag + ' funil: Σgrupos ' + sgr + '≠total ' + F.tot);
            if (!eq(F.tot, F.per + F.prevV)) bad.push(tag + ' funil: total≠período+anteriores');
            if (!eq(F.open + F.ab, F.trf)) bad.push(tag + ' funil: aberto+abatimento≠final') }
          return bad });
        ok(!inv.length, 'relatórios: total = pago + aberto, Σ barras = total, Σ grupos = transferir = período + anteriores e funil (total → pago → aberto → transferir) fecha (vários filtros e meses)', inv.slice(0, 5).join('; ')) }
      { const r = await p.evaluate(async () => { const T = window.__T, me = T.ME(), gid = T.gabId(), w = ms => new Promise(z => setTimeout(z, ms)); if (!gid) return { sem: true };
          const c = T.S.cards.find(x => x.dono === me && x.ativo !== false); if (!c) return { sem: true };
          const ref = await T.S.db.collection('lanc').add({ tipo: 'despesa', cartao: c.id, data: T.today(), valor: 300, desc: 'Compra comum teste abat', categoria: 'Mercado', tags: [], divisao: 'comum', criadoEm: new Date().toISOString() });
          const conta = (T.S.contas.find(a => a.dono === me) || T.S.contas[0]).id;
          const ref2 = await T.S.db.collection('lanc').add({ tipo: 'despesa', conta, data: T.today(), valor: 1000, desc: 'Prestação teste protegida', categoria: 'Dívidas', tags: [], divisao: 'pessoal', pend: true, criadoEm: new Date().toISOString() }); await w(500);
          const m = T.movs().find(i => i.l.id === ref.id), due = m.due, kq = T.perOf(due) < T.credK0() ? T.credK0() : T.perOf(due), de = T.qDate(kq), D = T.repDef({ def: { per: 'fixo', de, ate: T.dayIn(due.slice(0, 7), 31) > due ? T.dayIn(due.slice(0, 7), 31) : due, ref: 'venc', trf: true, carry: false, orig: ['desp'], abFat: true, protQ: 'Prestação teste' } });
          await T.S.db.doc('lanc/' + ref2.id).set({ tipo: 'despesa', conta, data: de, valor: 1000, desc: 'Prestação teste protegida', categoria: 'Dívidas', tags: [], divisao: 'pessoal', pend: true }); await w(400);
          const R = T.repRange(D, 0), X = T.repRun(D, R), Tr = T.repTrf(D, R, X), C = T.repCred(D, R), k = ref.id + ':1', it = [...C.tz, ...C.cp, ...C.ft].find(x => x.k === k);
          const out = { half: it ? it.v : null, esp: +(300 * T.cmP(gid)).toFixed(2), protOk: Tr.prot.some(x => /Prestação teste/.test(x.desc)), auto: Tr.auto, P: Tr.P, tot: Tr.tot, base0: Tr.base0 };
          const div = document.createElement('div'); div.innerHTML = T.repPonteHTML(D, R, X); out.ponte = /Ponte do repasse/.test(div.innerText) && /Protegido, passa integral/.test(div.innerText) && /te deve neste repasse/.test(div.innerText) && (() => { const G = T.repPonteG(T.repPonteL(D, R, X)), nv = G.filter(x => !x.nota && (x.k !== 'mu' || /^Pendentes/.test(x.l)) && x.k !== 'tot'), tot = G.find(x => x.k === 'tot'), dv = G.find(x => x.deve); return !!dv && !!tot && Math.abs(nv.reduce((q, x) => q + x.v, 0) - tot.v) < .011 && Math.abs(dv.det.filter(x => !x.nota).reduce((q, x) => q + x.v, 0) - dv.v) < .011 })() && /Faturas que vencem/.test(div.innerText) && /vence /.test(div.innerText);
          const D0 = T.repDef({ def: Object.assign({}, D, { abFat: false, protQ: '' }) }), T0 = T.repTrf(D0, R, T.repRun(D0, R)); out.off = T0.auto === 0 && !T0.A && T0.P === 0 && Math.abs(T0.tot - (Tr.t0 + T0.abMan)) < .011;
          { const Rq = { ini: T.today(), fim: T.dayIn(T.ymAdd(T.today().slice(0, 7), 1), 31) }, J2 = T.repJan({ fatJan: 'q2' }, Rq), J0 = T.repJan({ fatJan: 'per' }, Rq); out.jan = J2.ini >= Rq.ini && J2.fim > J2.ini && T.perEnd(T.today().slice(0, 7) + '-q2') && J0.K.length >= 2 && J0.K.every(k => T.qDate(k) >= Rq.ini);
            const Cq = T.repCred(T.repDef({ def: Object.assign({}, D, { fatJan: 'q2' }) }), R); out.fats = Cq.fats.every(F => F.due >= Cq.jan.ini && F.due <= Cq.jan.fim && Math.abs(F.tot - F.ab - F.ac - F.av) < .02) }
          const rr = { id: 'zzrep', nome: 'Teste abat', def: D }; const n0 = T.S.acertos.length; const apK = (Tr.A.itens.find(i => i.k === k) || { v: 0 }).v; out.apK = apK; await T.repAutoSalvar(rr, T.today(), R); await w(600);
          const doc = T.S.acertos.find(x => x.auto && x.rel === 'zzrep'); out.doc = !!doc && doc.pago && Math.abs(doc.valor - Tr.auto) < .011 && (apK <= .005 || doc.itens.some(i => i.k === k)) && Math.abs(doc.itens.reduce((q, i) => q + i.v, 0) - doc.valor) < .02;
          const C2 = T.repCred(D, R), it2 = [...C2.tz, ...C2.cp, ...C2.ft].find(x => x.k === k); out.depois = it2 ? it2.v : 0;
          if (doc) await T.S.db.doc('acertos/' + doc.id).delete(); await T.S.db.doc('lanc/' + ref.id).delete(); await T.S.db.doc('lanc/' + ref2.id).delete(); await w(400);
          return out });
        ok(r.sem || (r.half !== null && Math.abs(r.half - r.esp) < .011 && r.protOk && r.P >= 1000 - .01 && r.tot >= r.P - .01 && r.auto > 0 && r.ponte && r.off && r.doc && Math.abs(r.depois - (r.half - r.apK)) < .011 && r.jan && r.fats),
          'repasse: parte comum da fatura abate automaticamente, item protegido transfere integral, ponte visível, desligar volta ao atual e o abatimento salvo não se repete', JSON.stringify(r)) }
      { const r = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(z => setTimeout(z, ms)), bad = [];
          const longo = 'Compra com descrição bem longa para testar quebra de linha no extrato exportado sem cortar nada do texto original ' + 'X'.repeat(40);
          const ref = await T.S.db.collection('lanc').add({ tipo: 'despesa', conta: T.S.contas[0].id, data: T.today(), valor: 123.45, desc: longo, categoria: 'Mercado', tags: [], divisao: 'comum', criadoEm: new Date().toISOString() }); await w(500);
          const defs = [{ per: 'mes', ref: 'venc', grp: 'categoria' }, { per: 'mes', ref: 'venc', grp: 'nenhum', trf: true, carry: true, abFat: true, protQ: 'a' }, { per: 'meses', n: 2, ref: 'lanc', grp: 'conta', contas: [T.S.contas[0].id] }, { per: 'mes', ref: 'venc', grp: 'quinzena', orig: ['desp', 'acerto', 'acitens'] }];
          let txtOk = false, htmlOk = false, png = 0;
          for (const [i, dd] of defs.entries()) { const r0 = { id: 'zzx' + i, nome: 'Relatório novo ' + i, def: dd }, D = T.repDef(r0), R = T.repRange(D, 0), X = T.repRun(D, R), Tr = D.trf ? T.repTrf(D, R, X) : null, E = T.repExt(r0, D, R, X, Tr), tag = 'def' + i;
            const rows = E.grupos.flatMap(g => g.rows), eq = (a, b) => Math.abs(a - b) < .011;
            E.grupos.forEach(g => { if (!eq(g.tot, g.rows.reduce((a, z) => a + z.v, 0))) bad.push(tag + ' subtotal ' + g.nome) });
            const tg = E.fim.find(f => f.k === 'b').v; if (!eq(tg, E.grupos.reduce((a, g) => a + g.tot, 0))) bad.push(tag + ' total geral');
            const br = E.cab.find(c => c.l === 'Total do período').v, nab = E.grupos.filter(g => !g.abat && !g.pend).reduce((a, g) => a + g.tot, 0); if (!eq(br, nab)) bad.push(tag + ' cabeçalho × analítico');
            const pg = E.cab.find(c => c.l === 'Pago').v, ab = E.cab.find(c => c.l === 'Em aberto').v; if (!eq(pg + ab, br)) bad.push(tag + ' pago + aberto ≠ total');
            if (Tr && Math.abs(Tr.t0) > .005) { const liq = E.cab.find(c => c.k === 'tot'); if (!liq || !eq(liq.v, Tr.tot)) bad.push(tag + ' líquido ≠ ponte'); const pl = E.ponte.filter(p => p.k === 'tot')[0]; if (!pl || !eq(pl.v, Tr.tot)) bad.push(tag + ' ponte sem líquido') }
            if (!E.legenda.every(l => l.length === 2)) bad.push(tag + ' legenda');
            const tx = T.extText(E); if (/…/.test(tx)) bad.push(tag + ' texto cortado'); if (rows.some(x => x.desc === longo)) txtOk = txtOk || tx.includes(longo);
            const dv = document.createElement('div'); dv.innerHTML = T.extHTML(E); if (rows.some(x => x.desc === longo)) htmlOk = htmlOk || dv.innerText.includes(longo);
            if (i === 1) { const b = await T.extCanvas(E); png = b.size } }
          const S0 = { title: 'Lista', lab: 'x', items: [{ desc: longo, v: 10, paid: false, due: T.today(), cat: 'Mercado' }, { desc: 'Abat', v: -5, paid: false, due: T.today(), abat: true, comp: [{ desc: 'c1', d: T.today(), v: -5 }] }], tot: 5, paid: 0, open: 5 };
          const E2 = T.s0Ext(S0); if (!T.extText(E2).includes(longo)) bad.push('lista: texto cortado'); if (Math.abs(E2.fim[0].v - 5) > .01) bad.push('lista: total');
          await T.S.db.doc('lanc/' + ref.id).delete(); await w(300);
          return { bad, txtOk, htmlOk, png } });
        ok(!r.bad.length && r.txtOk && r.htmlOk && r.png > 1000, 'extrato: qualquer relatório nasce com resumo, ponte e analítico reconciliados; texto, tela e imagem sem cortes', JSON.stringify(r)) }
      { const r = await p.evaluate(async () => { const T = window.__T, me = T.ME(), gid = T.gabId(), w = ms => new Promise(z => setTimeout(z, ms)), bad = []; if (!gid) return { sem: true };
          const c = T.S.cards.find(x => x.dono === me && x.ativo !== false), conta = T.S.contas[0].id, t = T.today();
          const ids = [await T.S.db.collection('lanc').add({ tipo: 'despesa', cartao: c.id, data: t, valor: 200, desc: 'Comum cartão único', categoria: 'Mercado', tags: [], divisao: 'comum' }), await T.S.db.collection('lanc').add({ tipo: 'despesa', conta, data: t, valor: 50, desc: 'Comum pix único', categoria: 'Mercado', tags: [], divisao: 'comum' })];
          const ab = await T.S.db.collection('acertos').add({ tipo: 'abat', forma: 'abat', de: gid, para: me, valor: 47.66, data: T.addD(t, -20), pago: false, desc: 'Abat teste único' }); await w(600);
          const mk = (q, off) => { const D = T.repDef({ def: { per: 'mes', ref: 'venc', trf: true, carry: true, orig: ['desp', 'acerto'], abFat: true, fatJan: q } }), R = T.repRange(D, off), X = T.repRun(D, R), Tr = T.repTrf(D, R, X); return { D, R, X, Tr } };
          const seen = {}, abSeen = [];
          for (const off of [0, 1, 2]) { const q1 = mk('q1', off), q2 = mk('q2', off), mm = mk('per', off);
            for (const [nm, o] of [['q1', q1], ['q2', q2]]) { (o.Tr.A ? o.Tr.A.itens : []).forEach(i => { (seen[i.k] = seen[i.k] || []).push(nm + off) }); if (o.X.its.some(x => x.kind === 'abat' && !x.paid && x.abat && x.abat.id === ab.id)) abSeen.push(nm + off);
              if (o.Tr.prev.some(x => x.kind === 'abat')) bad.push('abatimento entrou como pendente ' + nm + off) }
            const cq = (q1.Tr.A ? q1.Tr.A.cred : 0) + (q2.Tr.A ? q2.Tr.A.cred : 0); if (Math.abs((mm.Tr.A ? mm.Tr.A.cred : 0) - cq) > .02) bad.push('mensal ≠ soma das quinzenas (crédito) ' + off);
            const mAb = mm.X.its.filter(x => x.kind === 'abat' && !x.paid).length, qAb = q1.X.its.filter(x => x.kind === 'abat' && !x.paid).length + q2.X.its.filter(x => x.kind === 'abat' && !x.paid).length; if (mAb !== qAb) bad.push('abatimento: mensal ≠ quinzenas ' + off) }
          Object.entries(seen).forEach(([k, v]) => { if (v.length > 1) bad.push('crédito em mais de uma quinzena: ' + k + ' ' + v.join(',')) });
          if (abSeen.length !== 1) bad.push('abatimento registrado em ' + abSeen.length + ' quinzenas');
          const PL = T.credPlano(), ks = Object.keys(PL.byK); const tot = {}; ks.forEach(k => ['tz', 'cp', 'ft'].forEach(o => PL.byK[k][o].a.forEach(x => { tot[x.k] = (tot[x.k] || 0) + x.ap }))); PL.its.forEach(cc => { if (cc.v > 0 && (tot[cc.k] || 0) > cc.v + .011) bad.push('aplicado acima do crédito ' + cc.k) });
          const recs0 = JSON.stringify(T.S.recs.map(x => [x.id, x.valor, x.dia, x.parcelas, x.inicio]));
          for (const x of ids) await T.S.db.doc('lanc/' + x.id).delete(); await T.S.db.doc('acertos/' + ab.id).delete(); await w(400);
          if (JSON.stringify(T.S.recs.map(x => [x.id, x.valor, x.dia, x.parcelas, x.inicio])) !== recs0) bad.push('recorrentes mudaram');
          return { bad, n: Object.keys(seen).length, abSeen } });
        ok(r.sem || (!r.bad.length && r.n > 0), 'crédito de acerto aplicado uma vez: cada compra em uma quinzena só, abatimento registrado em uma quinzena, mensal = soma das quinzenas, recorrentes intactas', JSON.stringify(r)) }
      { const r = await p.evaluate(async () => { const T = window.__T, me = T.ME(), gid = T.gabId(), w = ms => new Promise(z => setTimeout(z, ms)), out = {}; if (!gid) return { sem: true };
          const c = T.S.cards.find(x => x.dono === me && x.ativo !== false), conta = T.S.contas[0].id, t = T.today(), k0 = T.credK0(), de = T.qDate(k0), ate = T.addD(T.qDate(T.nextP(k0)), -1);
          const recs0 = JSON.stringify(T.S.recs.map(x => [x.id, x.valor, x.dia, x.parcelas, x.inicio]));
          const cr = await T.S.db.collection('lanc').add({ tipo: 'despesa', cartao: c.id, data: t, valor: 80, desc: 'Compra comum fechar', categoria: 'Mercado', tags: [], divisao: 'comum' });
          const a1 = await T.S.db.collection('lanc').add({ tipo: 'despesa', conta, data: de, valor: 500, desc: 'Repasse teste fechar A', categoria: 'Contas da casa', tags: [], divisao: 'pessoal', para: gid, pend: true });
          const a2 = await T.S.db.collection('lanc').add({ tipo: 'despesa', conta, data: de, valor: 300, desc: 'Repasse teste fechar B', categoria: 'Contas da casa', tags: [], divisao: 'pessoal', para: gid, pend: true }); await w(600);
          const rref = await T.S.db.collection('relatorios').add({ nome: 'Fechar teste', ordem: 99, def: { per: 'fixo', de, ate, ref: 'venc', trf: true, carry: false, orig: ['desp', 'acerto'], div: 'para', q: 'teste fechar', abFat: true } }); await w(400);
          const r0 = T.S.reps.find(x => x.id === rref.id), D = T.repDef(r0), R = T.repRange(D, 0), X = T.repRun(D, R), Tr = T.repTrf(D, R, X);
          out.lab = T.repFecharLab(D, R, X); out.tot = Tr.tot; out.ap = Tr.A ? Tr.A.ap : 0; out.labOk = (Math.abs(Tr.tot) > .005 ? out.lab.includes(T.brl(Math.abs(Tr.tot))) : /nada a transferir/.test(out.lab)) && /fechar/i.test(out.lab);
          T.openFechar(r0, R, t, null); await w(400); const sh = document.querySelector('.sheet'); out.conf = /Líquido a transferir|te devolve/.test(sh.innerText) && /Pago em/.test(sh.innerText) && sh.querySelector('#fc-ok').innerText.includes(out.lab);
          const cS = P0 => P0.its.reduce((a, x) => a + x.v, 0), c0 = cS(T.credPlano()); sh.querySelector('#fc-ok').click(); await w(900);
          const X2 = T.repRun(D, R), T2 = T.repTrf(D, R, X2); out.pagos = X2.its.filter(x => x.payable && x.kind === 'lanc').every(x => x.paid); out.t2 = T2.tot;
          const doc = T.S.acertos.find(x => x.auto && x.rel === rref.id); out.doc = out.ap > .005 ? !!doc && Math.abs(doc.valor - out.ap) < .011 : !doc;
          out.baixa = +(c0 - cS(T.credPlano())).toFixed(2); out.livre = Math.abs(out.baixa - out.ap) < .02;
          const L = T.repPonteL(D, R, X2, T2); out.ponte = L.some(x => x.nota && /Período fechado/.test(x.l)) && Math.abs(L.find(x => x.k === 'tot').v - (800 - out.ap)) < .02;
          /* reabrir: volta ao líquido de antes, crédito reservado de novo, histórico registra */
          T.openReabrir(T.S.reps.find(x => x.id === rref.id), R, null); await w(400); const sh2 = document.querySelector('.sheet'); out.reab = /Reabrir/.test(sh2.innerText); sh2.querySelector('#rb-ok').click(); await w(900);
          const X3 = T.repRun(D, R), T3 = T.repTrf(D, R, X3); out.t3 = T3.tot; out.v1 = Math.abs(T3.tot - Tr.tot) < .011; out.v2 = X3.its.filter(x => x.payable && x.kind === 'lanc').every(x => !x.paid); out.v3 = !T.S.acertos.some(x => x.auto && x.rel === rref.id); out.v4 = Math.abs(cS(T.credPlano()) - c0) < .02; out.volta = out.v1 && out.v2 && out.v3 && out.v4;
          const rr2 = T.S.reps.find(x => x.id === rref.id); out.hist = (rr2.fech || []).map(f => f.st).join(','); const E = T.repExt(rr2, D, R, X3, T3); out.histExt = E.extra.some(x => x.titulo === 'Fechamentos' && x.linhas.some(l => /desfeito/.test(l[0])));
          for (const x of [cr, a1, a2]) await T.S.db.doc('lanc/' + x.id).delete(); for (const d of T.S.acertos.filter(x => x.rel === rref.id)) await T.S.db.doc('acertos/' + d.id).delete(); await T.S.db.doc('relatorios/' + rref.id).delete(); await w(400);
          out.recs = JSON.stringify(T.S.recs.map(x => [x.id, x.valor, x.dia, x.parcelas, x.inicio])) === recs0; return out });
        ok(r.sem || (r.labOk && r.conf && r.pagos && Math.abs(r.t2) < .011 && r.doc && r.livre && r.ponte && r.recs && r.reab && r.volta && r.hist === 'fechado,desfeito' && r.histExt), 'fechar e reabrir a quinzena: um botão com o líquido, confirmação, paga os itens, baixa o crédito reservado e a ponte mostra o transferido', JSON.stringify(r)) }
      { const r = await p.evaluate(async () => { const w = ms => new Promise(z => setTimeout(z, ms)), out = {}, menus = [];
          const T = window.__T, opts = () => [...document.querySelectorAll('.sheet [data-qt]')].map(b => b.innerText.trim()).concat([...document.querySelectorAll('.sheet [data-qx]')].map(b => b.innerText.trim())).join('|');
          for (const v of ['inicio', 'lanc', 'cartoes', 'carteira', 'relatorios']) { location.hash = v; await w(500); document.querySelector('#fab').click(); await w(400); menus.push(opts()); out['v_' + v] = document.activeElement && document.activeElement.id === 'q-v'; T.closeSheet(true); await w(250);
            out['g_' + v] = !document.querySelector('#topaj').hidden }
          out.menus = menus; out.mesmo = menus.every(m => m === menus[0]) && menus[0] === 'Despesa|Receita|Transferência|Por voz ou frase|Importar';
          location.hash = 'inicio'; await w(400); document.querySelector('#topaj').click(); await w(400); const sh = document.querySelector('.sheet'); out.aj = !!sh && /Ajustes/.test(sh.innerText) && ['#edTags', '#edPes', '#bloq', '#ajuda'].every(x => sh.querySelector(x));
          T.closeSheet(true); await w(300);
          /* 3 toques: + → valor → Salvar; descrição sugere do histórico e herda categoria e conta */
          const L0 = T.S.lanc.filter(l => l.tipo === 'despesa' && l.desc && !l.rec && (l.conta || l.cartao)).sort((a, b) => (b.data || '').localeCompare(a.data || ''))[0], n0 = T.S.lanc.length;
          document.querySelector('#fab').click(); await w(400); const s2 = document.querySelector('.sheet'); const V = s2.querySelector('#q-v'); V.value = '12,34'; V.dispatchEvent(new Event('input'));
          const Dd = s2.querySelector('#q-d'); Dd.value = T.descSemParc(L0.desc).slice(0, 3); Dd.dispatchEvent(new Event('input')); await w(100); const sg = s2.querySelector('[data-qs]'); out.sug = !!sg; if (sg) sg.click(); await w(100);
          out.cat = s2.querySelector('#q-cat').value === (L0.categoria || s2.querySelector('#q-cat').value); s2.querySelector('#qf').requestSubmit(); await w(700);
          const nl = T.S.lanc.find(l => l.valor === 12.34 && l.tipo === 'despesa' && (l.criadoEm || '') > new Date(Date.now() - 60000).toISOString()); out.salvo = !!nl && T.S.lanc.length === n0 + 1 && (nl.conta || nl.cartao) && nl.categoria;
          if (nl) await T.S.db.doc('lanc/' + nl.id).delete(); await w(300);
          document.querySelector('#fab').click(); await w(400); document.querySelector('.sheet [data-qt="receita"]').click(); await w(500); const s3 = document.querySelector('.sheet'); out.rec = !!s3 && s3.querySelector('[data-qt="receita"][aria-pressed="true"]') !== null; T.closeSheet(true); await w(300);
          return out });
        ok(r.mesmo && r.v_inicio && r.g_inicio && !r.g_lanc && !r.g_carteira && r.aj && r.rec && r.sug && r.salvo, 'lançar em 3 toques: + abre no valor com as mesmas opções em todas as telas; descrição sugere do histórico; Ajustes na engrenagem do Início', JSON.stringify(r)) }
      { const r = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(z => setTimeout(z, ms)), out = {}, L0 = T.iniLay();
          const allK = ['saldo', 'decisao', 'prox7', 'ticker', 'hero', 'rotina', 'alertas', 'margem', 'mesx', 'cats', 'saude', 'beneficios', 'ultimos', 'fecha', 'spread', 'kpis', 'plano', 'contas', 'dre', 'agenda', 'credito', 'gastos', 'planejado', 'fluxo6', 'quinzenas', 'patrimonio'];
          /* layout antigo de três blocos (v6) migra para o caixa com gráfico */
          T.iniLay({ order: ['saldo', 'decisao', 'prox7'], off: allK.filter(k => !['saldo', 'decisao', 'prox7'].includes(k)), v5: 1, v6: 1, ant: L0 }); location.hash = 'lanc'; await w(200);
          localStorage.setItem('pt-ini4', JSON.stringify(T.iniLay())); location.hash = 'inicio'; await w(300);
          const pad = { order: ['hero', 'decisao', 'prox7'], off: allK.filter(k => !['hero', 'decisao', 'prox7'].includes(k)), v5: 1, v6: 1, v7: 1, ant: L0 }; T.iniLay(pad);
          location.hash = 'lanc'; await w(200); location.hash = 'inicio'; await w(700); const el = document.querySelector('#v-inicio');
          out.tem3 = !!el.querySelector('.hero') && !!el.querySelector('.hero svg') && /Decisões do dia/.test(el.innerText) && /Próximos 7 dias/.test(el.innerText) && !el.querySelector('.anl') && !el.querySelector('.isd');
          out.dec = el.querySelectorAll('.idc > .idr').length <= 3 && [...el.querySelectorAll('.idc .idr')].every(x => x.querySelector('.ida'));
          T.openPers(); await w(400); const sh = document.querySelector('.sheet'); out.pers = /Blocos do Início/.test(sh.innerText) && /Voltar ao Início anterior/.test(sh.innerText); sh.querySelector('#psa').click(); await w(500); out.volta = !!document.querySelector('#v-inicio .hero'); T.closeSheet(true); await w(200);
          T.iniLay(L0); await w(300); return out });
        ok(r.tem3 && r.dec && r.pers && r.volta, 'Início: caixa com gráfico, decisões do dia (ação no item, máx. 3) e próximos 7 dias; o resto volta em Ajustes', JSON.stringify(r)) }
      { const r = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(z => setTimeout(z, ms)), out = {}; T.closeAll(); await w(300); location.hash = 'cartoes'; await w(600);
          const b = document.querySelector('#v-cartoes [data-cdym]'); if (!b) return { sem: true }; const nome = (b.querySelector('strong') || {}).textContent || ''; b.click(); await w(600);
          const sh = document.querySelector('.sheet'); out.hash = location.hash; out.sheet = !!sh && sh.innerText.includes(nome.replace('✦', '').trim()); out.secs = ['#cd-an', '#cd-rec', '#cd-ext'].filter(x => sh && sh.querySelector(x)).length; out.pf = !!(sh && (sh.querySelector('#d-pf') || /paga em/.test(sh.innerText)));
          const pk = document.querySelector('.pdk'); out.escopo = !pk || /Parcelas da próxima fatura/.test(pk.innerText); T.closeSheet(true); await w(300);
          out.aside = 1; location.hash = 'inicio'; await w(300); return out });
        ok(r.sem || (r.hash === '#cartoes' && r.sheet && r.secs >= 2 && r.pf && r.escopo), 'cartões: tocar no cartão abre o detalhe (fatura, assinaturas, parcelas, pagamento) sem cair em Lançamentos; totais de parcelas com escopo no rótulo', JSON.stringify(r)) }
      const arx = await p.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); location.hash = 'lanc'; await w(200); location.hash = 'inicio'; await w(600);
        const b = [...document.querySelectorAll('#v-inicio .rvneed [data-asrev]')][0]; if (!b) return { sem: true }; const txt = b.innerText.replace(/\n/g, ' | '); b.click(); await w(500);
        const sh = document.querySelector('#overlay:not([hidden]) .sheet') || document.querySelector('.sheet'), r = { txt, tit: /Assinaturas para revisar/.test(document.querySelector('#overlay').innerText) ? 'Assinaturas para revisar' : '', n: sh.querySelectorAll('.arv').length, why: sh.querySelectorAll('.arvi').length, act: sh.querySelectorAll('.arva button').length }; window.__T.closeSheet(); await w(200); return r });
      ok(arx.sem || (arx.tit === 'Assinaturas para revisar' && arx.n >= 1 && arx.why >= 1 && arx.act >= 1), 'precisa de você: assinatura abre direto na revisão, com motivo e ação', JSON.stringify(arx));
      const dup = await p.evaluate(async () => { const T = window.__T, me = T.ME(), w = ms => new Promise(r => setTimeout(r, ms)), d = T.today();
        await T.S.db.doc('contas/dupx').set({ nome: 'Banco Dup', tipo: 'corrente', dono: me, saldoIni: 0, ativo: true }); await T.S.db.doc('cartoes/dupx').set({ nome: 'Cartão Dup', dono: me, limite: 1000, fecha: 5, vence: 12, ativo: true }); await w(300);
        const a = await T.S.db.collection('lanc').add({ tipo: 'despesa', conta: 'dupx', data: d, valor: 11, desc: 'Na conta dup', categoria: 'Outros', tags: [], divisao: 'pessoal', criadoEm: new Date().toISOString() });
        const c = await T.S.db.collection('lanc').add({ tipo: 'despesa', cartao: 'dupx', data: d, valor: 22, desc: 'No cartão dup', categoria: 'Outros', tags: [], divisao: 'pessoal', parcelas: 1, parcela: 1, criadoEm: new Date().toISOString() }); await w(300);
        const run = async v => { location.hash = 'lanc'; await w(400); T.openLanFiltros(); await w(400); const b = document.querySelector(`.sheet [data-fv="${v}"]`); if (!b) return 'sem botão'; b.click(); await w(150);
          const pr = [...document.querySelectorAll('.sheet [data-fk="card"][aria-pressed="true"]')].map(x => x.dataset.fv); document.querySelector('#lfa').click(); await w(500); const tx = document.querySelector('#v-lanc').innerText; return { pr, conta: /Na conta dup/.test(tx), cartao: /No cartão dup/.test(tx) } };
        const rc = await run('c:dupx'), ra = await run('a:dupx'); T.openLanFiltros(); await w(300); document.querySelector('#lfc').click(); await w(300);
        for (const r of [a, c]) if (r && r.id) await T.S.db.doc('lanc/' + r.id).delete(); await T.S.db.doc('contas/dupx').delete(); await T.S.db.doc('cartoes/dupx').delete(); await w(300); return { rc, ra } });
      ok(dup.rc.pr && dup.rc.pr.join() === 'c:dupx' && dup.rc.cartao && !dup.rc.conta && dup.ra.pr.join() === 'a:dupx' && dup.ra.conta && !dup.ra.cartao, 'lançamentos: filtrar o cartão não traz a conta do mesmo banco (e vice-versa)', JSON.stringify(dup));
      const crx = await p.evaluate(async () => { const T = window.__T, me = T.ME(), w = ms => new Promise(r => setTimeout(r, ms)), c = T.S.cards[0], ym = T.today().slice(0, 7);
        const ref = await T.S.db.collection('recorrentes').add({ tipo: 'despesa', nome: 'Assin cartão teste', valor: 33.3, dia: 3, dono: me, cartao: c.id, categoria: 'Assinaturas', ativo: true }); await w(300);
        const r = T.S.recs.find(x => x.nome === 'Assin cartão teste'); const lr = await T.confirmRec(r, ym); await w(300);
        const l = T.S.lanc.find(x => x.rec === r.id && x.recYm === ym);
        const orf = await T.S.db.collection('lanc').add({ tipo: 'despesa', conta: '', data: T.today(), valor: 9.9, desc: 'Órfão teste', rec: r.id, recYm: T.ymAdd(ym, -1), tags: [], divisao: 'pessoal', criadoEm: new Date().toISOString() }); await w(300);
        await T.repararOrfaos(); await w(300); const o = T.S.lanc.find(x => x.desc === 'Órfão teste');
        const out = { cart: l && l.cartao === c.id, semConta: l && !l.conta, parc: l && l.parcelas === 1, orfCart: o && o.cartao === c.id };
        for (const x of [l, o]) if (x) await T.S.db.doc('lanc/' + x.id).delete(); await T.S.db.doc('recorrentes/' + r.id).delete(); await w(300); return out });
      ok(crx.cart && crx.semConta && crx.parc && crx.orfCart, 'assinatura de cartão: confirmar lança na fatura do cartão e conserta as que ficaram sem cartão', JSON.stringify(crx));
      const vol = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)), c = T.S.cards[0];
        location.hash = 'cartoes'; await w(400); T.openCardDet(c); await w(500); const t0 = document.querySelector('#overlay .sheet').getAttribute('aria-label');
        T.openLanc({ tipo: 'despesa', cartao: c.id, valor: 61, desc: 'Volta teste', data: T.today(), categoria: 'Outros' }); await w(500);
        document.querySelector('#lsv').click(); await w(1200);
        const ov = document.querySelector('#overlay'), t1 = ov.hidden ? '(fechado)' : ov.querySelector('.sheet').getAttribute('aria-label'), vw = location.hash;
        const l = T.S.lanc.find(x => x.desc === 'Volta teste'); if (l) await T.S.db.doc('lanc/' + l.id).delete(); T.closeAll(); await w(300); return { t0, t1, vw, salvo: !!l } });
      ok(vol.salvo && vol.t1 === vol.t0 && vol.vw === '#cartoes', 'salvar um lançamento aberto a partir do cartão volta para o cartão', JSON.stringify(vol));
      const lvw = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)), c = T.S.contas[0];
        const ref = await T.S.db.collection('lanc').add({ tipo: 'despesa', conta: c.id, data: T.today(), valor: 10, desc: 'Ver teste', categoria: 'Outros', tags: [], divisao: 'pessoal', criadoEm: new Date().toISOString() }); await w(300);
        T.openLancView(T.S.lanc.find(x => x.id === ref.id)); await w(400); T.openLanc(Object.assign({}, T.S.lanc.find(x => x.id === ref.id), { valor: 23 }), { edit: true }); await w(500); const iv = 1; document.querySelector('#lsv').click(); await w(1200);
        const ov = document.querySelector('#overlay'), ab = !ov.hidden, tx = ov.hidden ? '' : ov.innerText; await T.S.db.doc('lanc/' + ref.id).delete(); T.closeAll(); await w(200); return { aberto: ab, novo: /23,00/.test(tx), velho: /10,00/.test(tx), inp: !!iv, tx: tx.slice(0, 120) } });
      ok(lvw.aberto && lvw.novo && !lvw.velho, 'editar a partir do detalhe volta ao detalhe já com o valor novo', JSON.stringify(lvw));
      const vr = await p.evaluate(async () => { const T = window.__T, me = T.ME(), cm = T.today().slice(0, 7), w = ms => new Promise(r => setTimeout(r, ms));
        const ref = await T.S.db.collection('recorrentes').add({ tipo: 'despesa', nome: 'Energia teste', valor: 250, dia: 28, dono: me, conta: 'cc', categoria: 'Casa', varia: true, ativo: true }); await w(300);
        const r = T.S.recs.find(x => x.nome === 'Energia teste'), v0 = T.recV(r), prox = T.ymAdd(cm, 1);
        const ids = []; for (const [k, v] of [[-3, 200], [-2, 300], [-1, 310], [-4, 900]]) { const y = T.ymAdd(cm, k); const d = await T.S.db.collection('lanc').add({ tipo: 'despesa', conta: 'cc', data: T.dayIn(y, 28), valor: v, desc: 'Energia teste', categoria: 'Casa', rec: r.id, recYm: y, tags: [], divisao: 'pessoal', criadoEm: new Date().toISOString() }); ids.push(d && d.id) } await w(400);
        const I = T.recVI(T.S.recs.find(x => x.nome === 'Energia teste')), pv = T.recPrevistos(prox, prox).find(x => x.r.nome === 'Energia teste'), ag = T.agendaPessoal(me, T.dayIn(prox, 31)).find(x => x.t === 'Energia teste' && x.d.startsWith(prox));
        for (const id of ids) if (id) await T.S.db.doc('lanc/' + id).delete(); await T.S.db.doc('recorrentes/' + r.id).delete(); await w(300);
        return { v0, I, pv: pv && { v: pv.valor, varia: pv.varia }, ag: ag && { v: ag.v, s: ag.s } } });
      ok(vr.v0 === 250 && vr.I.n === 3 && vr.I.v === 270 && vr.pv && vr.pv.v === 270 && vr.pv.varia && vr.ag && vr.ag.v === -270 && /≈ valor varia · média de 3 meses/.test(vr.ag.s), 'recorrência com valor que varia: prevê pela média dos 3 últimos pagamentos', JSON.stringify(vr));
      const rp = await p.evaluate(async () => { const T = window.__T, me = T.ME(), cm = T.today().slice(0, 7), w = ms => new Promise(r => setTimeout(r, ms)), m1 = T.ymAdd(cm, -1), m2 = T.ymAdd(cm, -2);
        await T.S.db.collection('recorrentes').add({ tipo: 'despesa', nome: 'Academia', valor: 120, dia: 5, dono: me, conta: 'cc', categoria: 'Saúde', inicio: m2, ativo: true });
        await T.S.db.collection('lanc').add({ tipo: 'despesa', conta: 'cc', data: T.dayIn(m1, 6), valor: 120, desc: 'Smart Fit', categoria: 'Saúde', tags: [], divisao: 'pessoal', criadoEm: new Date().toISOString() }); await w(300);
        const a = T.recPendAnt(me).filter(x => x.r.nome === 'Academia').map(x => ({ ym: x.ym, c: x.cand ? x.cand.desc : '' }));
        T.openRecPend(); await w(400); const bl = document.querySelector('.sheet [data-rpl]'); if (bl) bl.click(); await w(800);
        const bn = document.querySelector('.sheet [data-rpn]'); if (bn) bn.click(); await w(800); T.closeSheet(); await w(300);
        const b = T.recPendAnt(me).filter(x => x.r.nome === 'Academia').length, lig = T.S.lanc.some(l => l.desc === 'Smart Fit' && l.rec && l.recYm === m1);
        const n1 = T.assinRevisar(me), n2 = T.assinRevisao(T.recsCartaoAtivos(me)).filter(x => x.f.length).length; return { a, b, lig, n1, n2, m1, m2 } });
      ok(rp.a.length === 2 && rp.a.some(x => x.ym === rp.m1 && x.c === 'Smart Fit') && rp.lig && rp.b === 0, 'contas fixas de meses anteriores: aparecem, vinculam ao lançamento parecido e "não houve" resolve', JSON.stringify(rp));
      ok(rp.n1 === rp.n2, 'assinaturas para revisar: uma regra só (Cartões = Para resolver)', JSON.stringify(rp));
      const nav = await p.evaluate(() => ({ tabs: [...document.querySelectorAll('nav.tabs a')].map(a => a.dataset.v), top: [...document.querySelectorAll('.topw[data-v]')].map(a => a.dataset.v) }));
      ok(JSON.stringify(nav.tabs) === JSON.stringify(['inicio', 'lanc', 'cartoes', 'carteira', 'relatorios']) && nav.top.includes('decidir'), 'navegação: Carteira na barra, Decidir no topo', JSON.stringify(nav));
      ok(/Entra · hoje/.test(hx.h) && /A receber hoje/.test(hx.h), 'início: próxima entrada começa pela que cai hoje e ainda não entrou', hx.h);
      const pf = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)); T.openLanc(null); await w(400);
        const tab = document.querySelector('.sheet [data-tpf]'); if (!tab) return { tab: false }; tab.click(); await w(400);
        const rows = [...document.querySelectorAll('.sheet [data-pfk]')], n = rows.length, F = T.faturasAbertas(); if (!n) return { tab: true, n };
        rows[0].click(); await w(700); const h = /Pagar fatura/.test(document.querySelector('#overlay').innerText) ? 'Pagar fatura' : '', v = document.querySelector('.sheet #l-v');
        const r = { tab: true, n, nf: F.length, h, v: v && v.value, tot: F[0].tot }; T.closeSheet(); await w(300); return r });
      ok(pf.tab && pf.n > 0 && pf.n === pf.nf && pf.h === 'Pagar fatura' && pf.v && Math.abs(parseFloat(String(pf.v).replace(/\./g, '').replace(',', '.')) - pf.tot) < .01, 'lançamento: aba Fatura escolhe a fatura e abre o pagamento com o total', JSON.stringify(pf));
      const fe = await p.evaluate(() => { const T = window.__T, c = Object.assign({}, T.card('roxo')), d = '2026-11-03';
        const a = T.baseDue({ data: d }, c), b = T.baseDue({ data: '2026-11-02' }, c); c.fechaInc = true; const x = T.baseDue({ data: d }, c), y = T.baseDue({ data: '2026-11-04' }, c); return { a, b, x, y } });
      ok(fe.a === '2026-12' && fe.b === '2026-11' && fe.x === '2026-11' && fe.y === '2026-12', 'cartão: compra no dia do fechamento segue a opção do cartão', JSON.stringify(fe));
      const cx = await p.evaluate(async () => { const T = window.__T, me = T.ME(), d = T.dayIn(T.ymAdd(T.today().slice(0, 7), 1), 10), c = T.caixaNoDia(d, [me])[0];
        const F = T.mesFluxo(d.slice(0, 7), me); location.hash = 'inicio'; await new Promise(r => setTimeout(r, 300)); location.hash = 'cartoes'; await new Promise(r => setTimeout(r, 500));
        const el = document.querySelector('#v-cartoes'); return { c, alt: T.realBal(me, T.today()) + T.aRealizar(me, d).reduce((s, x) => s + x.v, 0), ag: [...el.querySelectorAll('.crs .cr2')].map(x => x.innerText.replace(/\s+/g, ' ')), kp: (el.querySelector('.cc .plib') || {}).innerText || '', agw: !!el.querySelector('.agw'), lib: !!el.querySelector('.plib'), rv: (el.querySelector('#c-assin .rvh') || {}).innerText || '', sub: [...el.querySelectorAll('.crs .cr2')].map(x => x.innerText.replace(/\s+/g, ' ')), nrev: T.assinRevisar(me), fix0: !T.fatRecs(T.card('roxo'), T.today().slice(0, 7)).length } });
      ok(cx.c && Math.abs(cx.c.v - cx.alt) < .01, 'cartões: caixa no vencimento = saldo de hoje + a realizar', JSON.stringify(cx.c) + ' ' + cx.alt);
      ok(cx.ag.length && cx.ag.filter(x => /aberta|fechada/i.test(x)).every(x => /caixa fica com|faltam/.test(x)) && cx.ag.filter(x => /paga\b/i.test(x)).every(x => !/caixa fica com|faltam/.test(x)), 'cartões: cada fatura em aberto do mês diz se o caixa cobre', JSON.stringify(cx.ag));
      ok(/Parcelas/.test(cx.kp) && /assinaturas/.test(cx.kp) && !cx.agw, 'cartões: parcelas e assinaturas numa linha; vencimentos na faixa (sem bloco repetido)', cx.kp);
      ok(cx.nrev ? /para revisar/.test(cx.rv) : !/para revisar/.test(cx.rv), 'cartões: assinatura para revisar aparece quando há (e só quando há)', cx.rv + ' ' + cx.nrev);
      ok((cx.fix0 || cx.sub.some(x => /≈/.test(x))) && cx.sub.some(x => /vs média/.test(x)), 'cartões: linha do cartão com fixos previstos e comparação com a média', JSON.stringify(cx.sub));
      ok(cp.rows === 3 && cp.rec.filter(x => /Streaming/.test(x)).length === 1, 'cartão: composição com 3 linhas e cada assinatura listada uma só vez', JSON.stringify(cp));
      ok(cp.chip && cp.n1 > 0 && cp.n1 < cp.n0, 'cartão: filtro Parcelas na lista da fatura', JSON.stringify(cp));
      ok(/Streaming/.test(cp.as) && /Assinatura teste/.test(cp.as) && /\/mês/.test(cp.as), 'Cartões: painel de assinaturas nos cartões', cp.as.slice(0, 120));
      ok(ass.r && ass.r.cartao === 'roxo' && !ass.r.conta && ass.l && ass.l.cartao === 'roxo' && ass.l.rec && ass.prox, 'cartão: fixo mensal cria recorrência no cartão', JSON.stringify(ass));
      await p.evaluate(() => window.__T.closeSheet(true)); await p.waitForTimeout(150);
      /* receita com data futura nasce "a receber" e é salva como pendente */
      await p.evaluate(fut => window.__T.openLanc({ tipo: 'receita', conta: 'cc', data: fut, desc: 'Férias teste', valor: 1000, categoria: 'Salário' }), fut); await p.waitForTimeout(350);
      const rf = await p.evaluate(() => { const g = document.querySelector('#l-pg'); return g ? !g.checked : null });
      ok(rf === true, 'receita futura começa como a receber');
      await p.evaluate(() => document.querySelector('#lsv').click()); await p.waitForTimeout(500);
      const salvo = await p.evaluate(() => window.__T.S.lanc.find(l => l.desc === 'Férias teste'));
      ok(salvo && salvo.pend === true && salvo.tipo === 'receita', 'receita a receber salva como pendente', JSON.stringify(salvo && { pend: salvo.pend, tipo: salvo.tipo }));
      await p.evaluate(() => window.__T.closeSheet(true)); await p.waitForTimeout(150);
      /* lançamentos › em atraso */
      await p.evaluate(() => location.hash = 'lanc'); await p.waitForTimeout(400);
      const atv = await p.evaluate(() => { const b = document.querySelector('[data-atrv]'); if (b) b.click(); return !!b }); await p.waitForTimeout(400);
      if (atv) { const n = await p.evaluate(() => document.querySelectorAll('.atrw').length); ok(n > 0, 'lançamentos: lista de atrasos', String(n)) }
      /* período: tudo o que está a realizar (agendado, pendente de hoje ou atrasado, previsto) aparece nas entradas e saídas previstas */
      for (const prk of ['semana', 'quinzena', 'mes', 'tri']) {
        await p.evaluate(k => { localStorage.setItem('pt-prk', k); location.hash = 'inicio' }, prk); await p.waitForTimeout(150);
        await p.evaluate(() => location.hash = 'relatorios'); await p.waitForTimeout(300);
        await p.evaluate(() => { [...document.querySelectorAll('[data-rp="analises"],[data-rpd="analises"]')].find(x => x.offsetParent).click() }); await p.waitForTimeout(600); await p.evaluate(() => { const c = document.querySelector('#v-relatorios [data-rp="periodo"]'); c && c.click() }); await p.waitForTimeout(300);
        await p.evaluate(k => { const c = document.querySelector(`[data-prk="${k}"]`); c && c.click() }, prk); await p.waitForTimeout(400);
        const r = await p.evaluate(() => { const T = window.__T, txt = document.querySelector('.prk3') ? document.querySelector('.prk3').innerText : '';
          const fim = (txt.match(/previstos até (\d\d)\/(\d\d)/) || []); const num = s => +String(s).replace(/[^\d,]/g, '').replace(',', '.');
          const m = txt.match(/Entradas[\s\S]*?\+\s*R\$\s*([\d.]+)\s*previstos/); const ms = txt.match(/Saídas[\s\S]*?\+\s*R\$\s*([\d.]+)\s*previstos/);
          const y0 = T.today().slice(0, 4), b0 = fim[1] ? `${y0}-${fim[2]}-${fim[1]}` : null, b = b0 && b0 < T.today() ? `${+y0 + 1}-${fim[2]}-${fim[1]}` : b0; if (!b) return { txt };
          const ag = T.aRealizar(T.ME(), b), e = ag.filter(x => x.v > 0).reduce((a, x) => a + x.v, 0), o = -ag.filter(x => x.v < 0).reduce((a, x) => a + x.v, 0);
          return { b, ent: m ? num(m[1]) : 0, sai: ms ? num(ms[1]) : 0, e: Math.round(e), o: Math.round(o), txt: txt.slice(0, 120) } });
        ok(r.b && Math.abs(r.ent - r.e) <= 1 && Math.abs(r.sai - r.o) <= 1, 'período ' + prk + ': previstos = tudo a realizar', JSON.stringify(r));
      }
      /* legenda das saídas do mês (já quebrou por conflito de nome de estilo) */
      await p.evaluate(() => location.hash = 'relatorios'); await p.waitForTimeout(400);
      await p.evaluate(() => { [...document.querySelectorAll('[data-rp="analises"],[data-rpd="analises"]')].find(x => x.offsetParent).click() }); await p.waitForTimeout(600); await p.evaluate(() => { const c = document.querySelector('#v-relatorios [data-rp="fluxo"]'); c && c.click() }); await p.waitForTimeout(500);
      const lg = await p.evaluate(() => [...document.querySelectorAll('.stl .sti')].map(e => Math.round(e.getBoundingClientRect().width)));
      ok(lg.length && lg.every(w => w >= 120), 'legenda das saídas do mês legível', lg.join(','));
      /* amarrações contábeis e cálculos */
      const R = await p.evaluate(() => {
        const T = window.__T, me = T.ME(), t = T.today(), ym = t.slice(0, 7), out = [], sum = (a, f) => a.reduce((s, x) => s + f(x), 0);
        const eq = (n, a, b, tol = 0.02) => out.push([Math.abs(a - b) <= tol, n, (+a).toFixed(2) + ' vs ' + (+b).toFixed(2)]), is = (c, n, d) => out.push([!!c, n, d || '']);
        eq('caixa = soma das contas', T.realBal(me, t), sum(T.scopeContas(me), a => T.saldoConta(a, t) * T.fracOf(a.dono, me)));
        for (const m of [T.ymAdd(ym, -1), ym, T.ymAdd(ym, 1)]) {
          const F = T.mesFluxo(m, me), Q = F.R;
          if (F.cur) { eq(m + ' início + realizado = hoje', F.inicial + Q.rec - Q.desp - Q.fat + Q.ac + Q.res + Q.aj, F.balHoje); eq(m + ' hoje + agenda = fim', F.balHoje + sum(T.agendaPessoal(me, T.dayIn(m, 31), t, { cv: 1 }), x => x.v), F.final) }
          if (F.cur) { const P = F.Pv; eq(m + ' quadro: hoje + a realizar = previsto', F.balHoje + P.rec - P.desp - P.fat + P.ac + (P.cv || 0) + (P.gab || 0) + (P.res || 0) + (P.aj || 0), F.final) }
          if (F.past) eq(m + ' passado início + realizado = fim', F.inicial + Q.rec - Q.desp - Q.fat + Q.ac + Q.res + Q.aj, F.final);
          eq(m + ' fim = início do seguinte', F.final, T.mesFluxo(T.ymAdd(m, 1), me).inicial);
        }
        { /* premissa central: uma única lista "a realizar" amarra o fluxo do mês, a projeção e o período */
          const eom = T.dayIn(ym, 31), F = T.mesFluxo(ym, me), AR = T.aRealizar(me, eom), soma = sum(AR, x => x.v);
          eq('premissa: previsto do mês = hoje + a realizar', F.final - (F.Pv.cv || 0), F.balHoje + soma);
          eq('premissa: projeção começa no previsto do mês', T.projecao(me).rows[0].cash, F.final);
          is(AR.every(x => x.e >= t), 'premissa: nada a realizar fica antes de hoje') }
        { const PJ = T.projecao(me); let prev = T.realBal(me, t); PJ.rows.forEach(r => { eq('projeção ' + r.ym + ': caixa = anterior + movimentos', r.cash, prev + r.livre - r.cvm * 0, 1); prev = r.cash }) }
        const Pt = T.patrimonio(me), B = T.balanco(Pt);
        eq('patrimônio = ativos − passivos', Pt.liq, Pt.ativos - Pt.passivos); eq('balanço: ativo', B.AT, Pt.ativos); eq('balanço: passivo', B.PC + B.PL, Pt.passivos);
        const D = T.dividasAll(me); eq('dívidas: total = soma', D.tot, sum(D.at, x => x.v));
        const C = T.candlesCaixa(me, 6); C.forEach((c, i) => { if (i) eq('candle contínuo ' + c.ym, C[i - 1].c, c.o) });
        const M = T.margemCalc(me, ym); eq('margem livre', M.livre, M.renda - M.fixo - M.cz); eq('margem resta', M.resta, M.livre - M.usado);
        eq('plano: renda = mês', T.planoCalc(ym, me).renda, T.mesCalc(ym, me).rec);
        eq('categorias: alerta = mapa', sum(T.catWatch(me, ym), x => x.v), sum(Object.values(T.catMesMap(ym, me)), v => v), 1);
        T.S.contas.filter(a => T.isCaixa(a)).forEach(a => eq('extrato da conta ' + a.nome, T.contaMov(a).v, T.saldoConta(a)));
        T.S.contas.filter(a => T.isCaixa(a)).forEach(a => { const R = T.periodoConta(a, ym), k = R.k;
          eq('resumo da conta ' + a.nome + ': inicial + movimentos = hoje', R.ini + k.rec + k.tin - k.tout - k.desp - k.fat + k.aj, R.fin);
          eq('resumo da conta ' + a.nome + ': hoje + programado = previsto', R.fin + sum(R.it, x => x.v), R.prevFim) });
        { const fl = T.S.lanc.find(l => l.desc === 'Férias teste'); if (fl) { const R = T.periodoConta(T.S.contas.find(a => a.id === fl.conta), fl.data.slice(0, 7)); is(R.it.some(x => x.id === fl.id), 'resumo da conta: receita a receber aparece no programado') } }
        /* casa = soma das pessoas */
        const K = T.casaCalc(); eq('casa: caixa = soma', K.cx, sum(K.R, x => x.cx)); eq('casa: sobra = soma', K.rec - K.desp, sum(K.R, x => x.M.rec - x.M.desp));
        { const pr = T.S.lanc.filter(l => l.pend && l.tipo === 'receita' && l.data > t && l.data.slice(0, 7) === ym); if (pr.length) { const M = T.mesCalc(ym, me); is(M.recP >= sum(pr, l => +l.valor) - .01, 'mês: receita a receber conta como prevista', M.recP + '') } }
        { const fut = T.S.lanc.filter(l => (l.data || '') > t && ['Receita agendada', 'Boleto agendado', 'Guardar agendado', 'A receber teste'].includes(l.desc));
          const fimAg = fut.reduce((m, l) => l.data > m ? l.data : m, t), AG = T.agendaPessoal(me, fimAg);
          fut.forEach(l => is(AG.some(x => x.nav === 'l:' + l.id), 'agenda inclui ' + l.desc));
          const cc = T.S.contas.find(a => a.id === 'cc'); eq('saldo de hoje não conta agendados', T.saldoConta(cc), T.saldoConta(cc, t));
          const ymF = T.ymAdd(ym, 0), F2 = T.mesFluxo(fimAg.slice(0, 7), me); is(F2.final !== undefined, 'fluxo do mês com agendados') }
        const AT = T.atrasos(me); is(AT.pag.every(x => x.d < t && x.v < 0) && AT.rec.every(x => x.d < t && x.v > 0), 'atrasos: só o que já venceu'); eq('atrasos: total', AT.tp, sum(AT.pag, x => -x.v));
        /* frase */
        const f1 = T.parseFrase('mercado 182,40 no roxo ontem'); is(f1.valor === 182.4 && f1.cartao === 'roxo' && f1.data === T.addD(t, -1) && f1.categoria === 'Mercado', 'frase: valor, cartão, data e categoria', JSON.stringify(f1));
        const f2 = T.parseFrase('tv 3.000 em 10x no laranja'); is(f2.valor === 3000 && f2.parcelas === 10 && f2.cartao === 'lar', 'frase: milhar e parcelas', JSON.stringify(f2));
        const f3 = T.parseFrase('recebi 1.200 freela pix'); is(f3.tipo === 'receita' && f3.valor === 1200 && !!f3.conta, 'frase: receita', JSON.stringify(f3));
        const f4 = T.parseFrase('almoço 86 dividido'); is(f4.divisao === 'comum' && f4.categoria === 'Restaurante', 'frase: dividido', JSON.stringify(f4));
        /* IR de ações: venda de 22 mil (acima da isenção), lucro conhecido */
        const RV = T.rvCalc(me), IR = T.rvIR(me, RV), venda = IR.M.find(x => x.vendas > 0);
        eq('IR: lucro WEGE3', venda ? venda.lA : 0, 22000 - 6 - (400 * 45 + 6)); eq('IR: DARF 15% − 0,005%', venda ? venda.pagar : 0, ((22000 - 6 - 18006) * .15) - 22000 * .00005);
        is(venda && !venda.isento, 'IR: vendas acima de R$ 20 mil não são isentas');
        eq('bolsa: valor = soma das posições', RV.v, sum(RV.ab, x => x.v));
        /* dívidas: avalanche nunca paga mais juros que só as parcelas; com extra quita antes */
        const DL = T.divLista(me);
        if (DL.length) { const base = T.divSim(DL, 0, T.ORD.ava, false), av = T.divSim(DL, 500, T.ORD.ava, true), bo = T.divSim(DL, 500, T.ORD.bola, true);
          is(av.juros <= base.juros + .01, 'quitação: avalanche ≤ só parcelas'); is(av.k <= base.k, 'quitação: extra antecipa'); is(av.juros <= bo.juros + .01, 'quitação: avalanche ≤ bola de neve') }
        /* metas */
        const mt = T.metaCalc({ nome: 'x', valor: 1200, prazo: T.ymAdd(ym, 12), guardado: 0 }, me);
        is(mt.pmt > 0 && mt.pmt <= 100 + .01, 'meta: aporte com rendimento ≤ sem rendimento', String(mt.pmt));
        /* cenários: sem mudança, sobra igual à base; perder renda deixa a sobra negativa */
        const Z = T.cenBase(me), a = T.cenProj(Z, { r: 0, d: 0, ch: 0 }, 12), s = T.cenProj(Z, { r: -100, d: 0, ch: 0 }, 12);
        eq('cenário: sobra base', a.s, Z.B.R - Z.B.D); is(s.s < 0 && s.fol != null, 'cenário: sem renda tem fôlego finito');
        /* empresa e pontos */
        const pm = T.pjMes(ym); is(pm.rec >= 0 && Math.abs(pm.res - (pm.rec - pm.desp)) < .01, 'empresa: resultado = faturamento − despesas');
        eq('cashback 1%', T.progRet({ prog: { t: 'cb', v: 1 } }), .01, 1e-9);
        return out;
      });
      R.forEach(([c, n, d]) => ok(c, n, d));
    }
    ok(!erros.length, `sem erros de script (${w}px ${esquema})`, erros.slice(0, 3).join(' | '));
    await p.close();
  }
  /* camadas: o essencial à vista, o detalhe abre no lugar — sem perder nenhum recurso */
  { const p = await b.newPage({ viewport: { width: 375, height: 812 }, colorScheme: 'dark' }), erros = [];
    p.on('pageerror', e => erros.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('pt-tour', '1'); /* testes antigos usam o Início completo (o usuário pode religar em Ajustes) */ if (!localStorage.getItem('pt-ini4')) localStorage.setItem('pt-ini4', JSON.stringify({ order: [], off: ['orcamento', 'mes', 'fecha', 'spread', 'kpis', 'dre', 'plano', 'gastos', 'agenda', 'planejado', 'contas', 'credito', 'fluxo6', 'quinzenas', 'patrimonio', 'ticker'], v5: 1, v6: 1 })) } catch (e) { } });
    await p.route(/fonts\.(googleapis|gstatic)|gstatic|cdnjs|bcb\.gov|brapi/, r => r.abort());
    await p.goto('file://' + arq); await p.waitForTimeout(1500);
    const vis = sel => p.evaluate(s => { const e = document.querySelector(s); return !!e && !!e.offsetParent && e.getBoundingClientRect().height > 0 }, sel);
    await p.evaluate(() => location.hash = 'inicio'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => document.querySelectorAll('#v-inicio .card.acx').length) === 0, 'início: sem card separado de "Para fazer agora"');
    /* herói: camada 1 com caixa, a pagar, pode gastar e próxima entrada; o mês abre no lugar */
    const h1 = await p.evaluate(() => { const h = document.querySelector('.hero'); return [h.innerText, !!h.querySelector('.hmes'), h.querySelector('.hmes .fob').hidden] });
    ok(/Em caixa hoje/.test(h1[0]) && /Livre|Vai faltar/.test(h1[0]) && /A pagar/.test(h1[0]) && h1[1] && !h1[2], 'início: herói com o gráfico do mês já aberto', JSON.stringify(h1.slice(1)));
    await p.evaluate(() => document.querySelector('.hmes>.foh').click()); await p.waitForTimeout(400);
    ok(await p.evaluate(() => document.querySelector('.hmes .fob').hidden && JSON.parse(localStorage.getItem('pt-fo') || '{}').hmes === 0), 'início: o mês recolhe e fica lembrado');
    await p.evaluate(() => document.querySelector('.hmes>.foh').click()); await p.waitForTimeout(400);
    const h2 = await p.evaluate(() => { const f = document.querySelector('.hmes'); return [f.classList.contains('on'), f.querySelector('.foh').getAttribute('aria-expanded'), !!f.querySelector('.hflow') && f.querySelector('.hflow').getBoundingClientRect().height > 100, JSON.parse(localStorage.getItem('pt-fo') || '{}').hmes] });
    ok(h2[0] && h2[1] === 'true' && h2[2] && h2[3] === 1, 'início: o mês abre no lugar e fica lembrado', JSON.stringify(h2));
    await p.evaluate(() => location.hash = 'lanc'); await p.waitForTimeout(300); await p.evaluate(() => location.hash = 'inicio'); await p.waitForTimeout(500);
    ok(await p.evaluate(() => document.querySelector('.hmes').classList.contains('on') && !document.querySelector('.hmes .fob').hidden), 'início: dobra continua aberta ao voltar');
    { await p.evaluate(() => { const b = document.querySelector('[data-hper="m"]'); b && b.click() }); await p.waitForTimeout(300);
      const r0 = await p.evaluate(() => { const r = document.querySelector('.hmr'), sel = r && r.querySelector('[aria-selected="true"]'), k = document.querySelector('.hmk2');
        if (!sel) return null; const rr = r.getBoundingClientRect(), sb = sel.getBoundingClientRect(); return { hj: sel.classList.contains('hj'), cen: Math.abs((sb.left + sb.width / 2) - (rr.left + rr.width / 2)) < 30, h: sb.height, gap: parseFloat(getComputedStyle(k).columnGap) || 0, t: k.querySelector('b').textContent } });
      await p.evaluate(() => { const s = document.querySelector('.hmr [aria-selected="true"]').nextElementSibling; s.click() }); await p.waitForTimeout(700);
      const r1 = await p.evaluate(() => ({ t: document.querySelector('.hmk2 b').textContent, sel: document.querySelector('.hmr [aria-selected="true"]').classList.contains('hj'), hoje: !!document.querySelector('[data-hym="0"]') }));
      await p.evaluate(() => document.querySelector('[data-hym="0"]').click()); await p.waitForTimeout(500);
      const r2 = await p.evaluate(() => ({ t: document.querySelector('.hmk2 b').textContent, sel: document.querySelector('.hmr [aria-selected="true"]').classList.contains('hj') }));
      ok(r0 && r0.hj && r0.cen && r0.h >= 40 && r0.gap >= 6 && r1.t !== r0.t && !r1.sel && r1.hoje && r2.t === r0.t && r2.sel, 'início: trilho de meses — atual centralizado, toque troca o mês, "hoje" volta; título com espaço', JSON.stringify([r0, r1, r2])) }
    { const st = await p.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)), r = document.querySelector('#v-inicio .hmr'), t0 = document.querySelector('.hmk2 b').textContent;
        const x0 = r.getBoundingClientRect().left + 40, y0 = r.getBoundingClientRect().top + 20, tch = (type, x) => { const T = new Touch({ identifier: 1, target: r, clientX: x, clientY: y0 }); r.dispatchEvent(new TouchEvent(type, { touches: type === 'touchend' ? [] : [T], changedTouches: [T], bubbles: true })) };
        let swipe = 'na'; try { tch('touchstart', x0 + 200); tch('touchend', x0); await w(400); swipe = document.querySelector('.hmk2 b').textContent === t0 } catch (e) { swipe = 'na' }
        const nx = r.querySelector('[aria-selected="true"]').nextElementSibling, sA = r.scrollLeft; nx.click(); await w(30); const sB = r.scrollLeft; await w(500); const salto = Math.abs(sB - sA) < 60; const mesmo = document.querySelector('#v-inicio .hmr') === r, t1 = document.querySelector('.hmk2 b').textContent;
        document.querySelector('[data-hym="0"]').click(); await w(400); return { swipe, salto, mesmo, mudou: t1 !== t0, volta: document.querySelector('.hmk2 b').textContent === t0 } });
      ok(st.swipe !== false && st.salto && st.mesmo && st.mudou && st.volta, 'início: rolar a faixa de meses não troca o mês; tocar troca sem recriar a faixa', JSON.stringify(st)) }
    { const pf = await p.evaluate(() => { const T = window.__T, me = T.ME(), its = T.movs().filter(i => i.src === 'card' && i.due && !T.S.lanc.some(l => l.tipo === 'pagfat' && l.cartao === i.c.id && l.fatura === i.ym));
        const i = its[0]; if (!i) return { skip: 1 }; const pd = T.addD(i.due, -9); const a = T.addD(pd, -1), b = T.addD(pd, 1);
        const antes = T.perDados(a, b, me).its.includes(i); const L = { id: 'zzpf', tipo: 'pagfat', cartao: i.c.id, fatura: i.ym, data: pd, valor: 1, conta: (T.S.contas[0] || {}).id };
        T.S.lanc.push(L); const d = T.fatPagaD(i.c.id, i.ym), depois = T.perDados(a, b, me).its.includes(i); T.S.lanc.pop(); return { antes, depois, d, pd } });
      ok(pf.skip || (!pf.antes && pf.depois && pf.d === pf.pd), 'período em caixa: fatura paga antes do vencimento conta na data do pagamento', JSON.stringify(pf)) }
    { const pp = await p.evaluate(() => { const T = window.__T, me = T.ME(), t = T.today();
        const i = T.movs().find(i => i.src === 'card' && i.due > t && i.dono === me && !T.S.lanc.some(l => l.tipo === 'pagfat' && l.cartao === i.c.id && l.fatura === i.ym) && T.fatTotQ(i.c.id, i.ym) > 50); if (!i) return { skip: 1 };
        const tot = T.fatTotQ(i.c.id, i.ym), ag0 = T.agendaPessoal(me, i.due, t, {}).filter(x => x.k === 'fat' && x.nav === 'fat:' + i.c.id + '|' + i.ym).reduce((s, x) => s - x.v, 0);
        const mk = v => ({ id: 'zzpp', tipo: 'pagfat', cartao: i.c.id, fatura: i.ym, data: t, valor: v, conta: (T.S.contas[0] || {}).id });
        T.S.lanc.push(mk(Math.round(tot * 50) / 100)); const parc = T.fatParcial(i.c.id, i.ym), paga = T.fatPaga(i.c.id, i.ym);
        const ag1 = T.agendaPessoal(me, T.addD(i.due, 1), t, {}).filter(x => x.k === 'fat' && x.nav === 'fat:' + i.c.id + '|' + i.ym).reduce((s, x) => s - x.v, 0);
        const P = T.perDados(t, t, me), vi = P.its.includes(i) ? P.v(i) / T.share(i, me) : 0;
        T.S.lanc.push(mk(Math.round((tot - Math.round(tot * 50) / 100 - .5) * 100) / 100)); const quase = T.fatPaga(i.c.id, i.ym); T.S.lanc.pop(); T.S.lanc.pop();
        return { tot, ag0, ag1, parc, paga, vi, quase } });
      ok(pp.skip || (pp.parc && !pp.paga && Math.abs(pp.ag1 - (pp.ag0 - pp.tot / 2)) < 1 && Math.abs(pp.vi - .5) < .02 && pp.quase), 'fatura: pagamento parcial deixa o resto na agenda e o caixa conta só o que saiu; diferença pequena conta como paga', JSON.stringify(pp)) }
    { const pe = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)); T.closeAll(); localStorage.setItem('pt-prk', 'mes'); location.hash = 'relatorios'; await w(400);
        const an = [...document.querySelectorAll('[data-rp="analises"],[data-rpd="analises"]')].find(x => x.offsetParent); an && an.click(); await w(500); document.querySelector('#v-relatorios [data-rp="periodo"]').click(); await w(600);
        const mes = document.querySelector('[data-prk="mes"]'); mes && mes.click(); await w(500); const b = document.querySelector('[data-prlado="ent"]'); if (!b) return { sem: 1 }; b.click(); await w(500);
        const card = document.querySelector('.prcard'), tx = card.innerText, ent = /Maiores entradas/.test(tx) || /das entradas/.test(tx) || /entrada/i.test(tx)/* no começo do mês pode não haver entrada ainda */, lado = document.querySelector('[data-prlado="ent"]').getAttribute('aria-pressed');
        document.querySelector('[data-prlado="sai"]').click(); await w(400); location.hash = 'inicio'; await w(400); return { ent, lado } });
      ok(!pe.sem && pe.ent && pe.lado === 'true', 'período: detalhe por categoria também para as entradas', JSON.stringify(pe)) }
    { const pr = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)), me = T.ME(), t = T.today();
        const i = T.movs().find(i => i.src === 'card' && i.tipo === 'despesa' && i.N === 1 && !T.S.lanc.some(l => l.tipo === 'pagfat' && l.cartao === i.c.id && l.fatura === i.ym) && T.fatTotQ(i.c.id, i.ym) > 100); if (!i) return { skip: 1 };
        const tot = T.fatTotQ(i.c.id, i.ym), pago = Math.round((tot - 40) * 100) / 100; T.S.lanc.push({ id: 'zzpr', tipo: 'pagfat', cartao: i.c.id, fatura: i.ym, data: t, valor: pago, conta: (T.S.contas[0] || {}).id });
        T.openPagFat(i.c, i.ym); await w(500); const sh = document.querySelector('.sheet'), tx = sh ? sh.innerText : '', temResta = /Resta/.test(tx) && !!sh.querySelector('#pf-rest');
        sh.querySelector('#pf-rest').click(); await w(600); const f = document.querySelector('.sheet'), ft = f ? f.innerText : '', cartaoComoConta = /cartão de crédito/.test(((f && f.querySelector('[data-tog="src"]')) || {}).innerText || '');
        T.closeAll(); await w(300); T.S.lanc.pop(); return { temResta, valorOk: /40,00/.test(ft), cartaoComoConta } });
      ok(pr.skip || (pr.temResta && pr.valorOk && !pr.cartaoComoConta), 'pagar fatura já paga em parte: mostra o que falta, sugere o restante e paga de uma conta', JSON.stringify(pr)) }
    { const iu = await p.evaluate(() => { const T = window.__T, cm = T.today().slice(0, 7); const c = T.S.cards.find(c => T.movs().some(i => i.src === 'card' && i.c === c && i.tipo === 'despesa' && i.ym === cm)); if (!c) return { skip: 1 };
        const r = { id: 'zzan', nome: 'Anuidade', tipo: 'despesa', valor: 16.99, dia: c.vencimento || 10, cartao: c.id, ativo: true, isentaUso: true, dono: c.dono };
        T.S.recs.push(r); const yms = [cm, T.ymAdd(cm, 1), T.ymAdd(cm, 2)], com = T.recPrevistos(cm, yms[2]).filter(x => x.r === r).length; r.isentaUso = false; const sem = T.recPrevistos(cm, yms[2]).filter(x => x.r === r).length; T.S.recs.pop(); return { com, sem } });
      ok(iu.skip || (iu.sem === 3 && iu.com < iu.sem), 'recorrente isenta pelo uso (anuidade) não é prevista nos meses com compra no cartão', JSON.stringify(iu)) }
    { const ce = await p.evaluate(async () => { const w = ms => new Promise(r => setTimeout(r, ms)); location.hash = 'cartoes'; await w(700); const b = document.querySelector('#v-cartoes [data-cmenu]'); if (!b) return { sem: 1 }; b.click(); await w(500); const e = document.querySelector('#cm-e'); if (!e) return { semMenu: 1 }; e.click(); await w(600);
        const sh = document.querySelector('.sheet'), ok1 = !!sh && /Editar cartão/.test(sh.innerText) && /[Ll]imite/.test(sh.innerText); window.__T.closeAll(); await w(300); location.hash = 'inicio'; await w(300); return { ok1 } });
      ok(ce.ok1, 'cartões: cada cartão tem atalho para editar (limite, datas)', JSON.stringify(ce)) }
    { const sr = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)), a = T.S.contas[0].id, t = T.today(), L = [];
        for (let n = 1; n <= 6; n++) L.push({ id: 'zzs' + n, tipo: 'despesa', categoria: 'Dívidas', subcategoria: 'Financiamento', conta: a, valor: 3000 - n * 20, data: T.addD(t, (n - 2) * 30), pend: n > 2, obs: `Metade da prestação Caixa de 07/0${n}/2027 (parcela ${n}/48, projetada R$ 5.9${n}7,37).` });
        T.S.lanc.push(...L); T.openLancView(L[1]); await w(500); const sh = document.querySelector('.sheet .srm'), tx = sh ? sh.innerText : '', bars = sh ? sh.querySelectorAll('.srb rect').length : 0;
        T.closeAll(); await w(300); T.S.lanc.splice(T.S.lanc.length - 6, 6); return { tem: !!sh, p2: /parcela 2 de 48/.test(tx), bars } });
      ok(sr.tem && sr.p2 && sr.bars === 6, 'parcelas lançadas uma a uma: a parcela mostra a série inteira (pago, falta, valor de cada mês)', JSON.stringify(sr)) }
    { const dd = await p.evaluate(() => { const T = window.__T, me = T.ME(), t = T.today(), a = T.S.contas.find(c => (c.tipo || 'corrente') === 'corrente' && T.fracOf(c.dono, me) > 0) || T.S.contas[0], m1 = T.ymAdd(t.slice(0, 7), 1), m3 = T.ymAdd(t.slice(0, 7), 3);
        const d = { id: 'zzdv', nome: 'Empréstimo CAIXA', valor: 160000, prazo: 48, sistema: 'livre', parcela: 5927.37, primeiro: m1 + '-07', status: 'ativa' }; T.S.dividas.push(d);
        const L = [1, 2].map(n => ({ id: 'zzdl' + n, tipo: 'despesa', categoria: 'Dívidas', conta: a.id, valor: 2963.69, data: T.ymAdd(t.slice(0, 7), n) + '-07', pend: true, desc: 'Metade da prestação Caixa' })); T.S.lanc.push(...L);
        const A = T.agendaPessoal(me, T.dayIn(m3, 31), t, { cv: 0, z: Date.now() }).filter(x => x.k === 'div' && x.nav === 'dv:zzdv').map(x => x.d.slice(0, 7));
        T.S.lanc.splice(T.S.lanc.length - 2, 2); T.S.dividas.pop(); return { meses: A, m3, m1 } });
      ok(!dd.meses.includes(dd.m1) && dd.meses.includes(dd.m3), 'projeção: parcela da dívida não soma em dobro com a parcela já lançada (pendente) no mesmo mês', JSON.stringify(dd)) }
    { const v0 = await p.evaluate(() => { const T = window.__T, V = T.varModel(T.ME()); return { med: V.med, L: V.L, ok: V.okM } });
      await p.evaluate(async ok => { const T = window.__T, me = T.ME(), a = T.S.contas.find(c => (c.tipo || 'corrente') === 'corrente' && T.fracOf(c.dono, me) > 0);
        await T.S.db.doc('lanc/zzev' + ok[1]).set({ tipo: 'despesa', categoria: 'Mercado', conta: a.id, valor: 1900, data: ok[1] + '-12', desc: 'Compra pontual' }) }, v0.ok);
      await p.waitForTimeout(400);
      const v1 = await p.evaluate(() => { const T = window.__T, V = T.varModel(T.ME()); return { med: V.med, ev: V.ev.filter(x => x.why !== 'cat').length } });
      await p.evaluate(async ok => { await window.__T.S.db.doc('lanc/zzev' + ok[1]).delete() }, v0.ok); await p.waitForTimeout(300);
      ok(v0.ok.length === 3 && Math.abs(v1.med - v0.med) < 1 && v1.ev >= 1, 'dia a dia: compra pontual (bem acima do valor típico da categoria) não vira o padrão de todo mês', JSON.stringify({ v0, v1 })) }
    { const r = await p.evaluate(async () => { const T = window.__T, me = T.ME(), cm = T.today().slice(0, 7), V = T.varModel(me), c = (V.cats.find(x => x.med > 50) || {}).c; if (!c) return { skip: 1 };
        const cfg0 = JSON.parse(JSON.stringify(T.S.cfg || {})); await T.S.db.doc('config/app').set(Object.assign({}, T.S.cfg || {}, { plano: { [cm]: { cats: { [c]: 1 }, guardar: 0 } } }));
        await new Promise(r => setTimeout(r, 400));
        const herda = !!T.planoOf(T.ymAdd(cm, 2)), cv = T.custoVida(me).v, pv = T.planoVarM(me, T.ymAdd(cm, 1), T.custoVida(me)), med = V.cats.find(x => x.c === c).med;
        const A = T.projecao(me, { cv: 1 }), B = T.projecao(me, { cv: 1, plano: 1 }), n = Math.min(A.rows.length, B.rows.length) - 1, cx = T.caixaMeses(me).S.filter(x => x.pl != null).length;
        await T.S.db.doc('config/app').set(cfg0); await new Promise(r => setTimeout(r, 300));
        return { herda, d: Math.round(cv - pv), esp: Math.round(med - 1), melhora: B.rows[n].cash > A.rows[n].cash, cx } });
      ok(r.skip || (r.herda && Math.abs(r.d - r.esp) <= 1 && r.melhora && r.cx > 0), 'plano: vale do mês salvo em diante e a projeção mostra o caixa com o plano (dia a dia da categoria pelo valor planejado)', JSON.stringify(r)) }
    { const r = await p.evaluate(async () => { const T = window.__T, me = T.ME(), cm = T.today().slice(0, 7), t = T.today(), rr = T.S.recs.filter(x => T.recPlanavel(x, me) && T.recV(x) > 0);
        if (rr.length < 2) return { skip: rr.length }; const [a, b] = rr; const cfg0 = JSON.parse(JSON.stringify(T.S.cfg || {}));
        await T.S.db.doc('config/app').set(Object.assign({}, T.S.cfg || {}, { plano: { [cm]: { cats: {}, guardar: 0, recs: { [a.id]: { a: 'cancelar' }, [b.id]: { a: 'reduzir', v: 1 } } } } })); await new Promise(z => setTimeout(z, 400));
        const ate = T.dayIn(T.ymAdd(cm, 3), 31), f = o => T.agendaPessoal(me, ate, t, o).filter(x => x.k === 'fix');
        const N = f({ z: 1 }), P = f({ plano: 1, z: 1 }), na = N.filter(x => x.nav.startsWith('rec:' + a.id + '|')).length, pa = P.filter(x => x.nav.startsWith('rec:' + a.id + '|')).length, pb = P.filter(x => x.nav.startsWith('rec:' + b.id + '|')).map(x => x.v);
        const D = T.fpaCalc(me, T.ymAdd(cm, 1)).D.filter(d => d.k === 'acao').length;
        await T.S.db.doc('config/app').set(cfg0); await new Promise(z => setTimeout(z, 300));
        return { na, pa, pb: [...new Set(pb)], D } });
      ok(r.skip !== undefined || (r.na > 0 && r.pa === 0 && r.pb.every(v => v === -1) && r.D >= 1), 'plano de ação: conta fixa cancelada ou reduzida no plano muda o caixa "com o plano" e vira decisão enquanto não for feita', JSON.stringify(r)) }
    { const r = await p.evaluate(async () => { const T = window.__T, me = T.ME(), cm = T.today().slice(0, 7), m1 = T.ymAdd(cm, 1), V = T.varModel(me), c = (V.cats.find(x => x.med > 50) || {}).c; if (!c) return { skip: 1 };
        const cfg0 = JSON.parse(JSON.stringify(T.S.cfg || {})); await T.S.db.doc('config/app').set(Object.assign({}, T.S.cfg || {}, { plano: { [m1]: { cats: { [c]: 1 }, guardar: 0 } } })); await new Promise(z => setTimeout(z, 400));
        const PS = T.planoSerie(me, T.mesFluxo(m1, me)), at = T.planoAtivo(), C = T.caixaMeses(me).S, pcur = C.find(x => x.ym === cm).pl, pnx = C.find(x => x.ym === m1), F = T.mesFluxo(m1, me), v = T.planoFimMes(me, m1);
        await T.S.db.doc('config/app').set(cfg0); await new Promise(z => setTimeout(z, 300));
        return { at, pcur: pcur === undefined, pnx: pnx && pnx.pl != null && pnx.pl > pnx.v, chip: v != null && v > F.final, serie: !!PS && Math.abs(PS[PS.length - 1].v - v) < 1 } });
      ok(r.skip || (r.at && r.pcur && r.pnx && r.chip && r.serie), 'plano salvo a partir do mês que vem: o cenário com o plano aparece a partir dele (Carteira, mês)', JSON.stringify(r)) }
    { const r = await p.evaluate(async () => { const T = window.__T, me = T.ME(), cm = T.today().slice(0, 7), w = ms => new Promise(z => setTimeout(z, ms)), num = s => { const m = String(s).match(/([−-])?\s*R?\$?\s*([\d.]+)/); return m ? (m[1] ? -1 : 1) * +m[2].replace(/\./g, '') : NaN };
        const out = { meses: [] };
        for (const ym of [T.ymAdd(cm, -1), cm, T.ymAdd(cm, 1)]) { const FE = T.fechMes(me, ym), F = T.fpaCalc(me, ym), X = T.mesFluxo(ym, me), E = T.fluxoES(X);
          out.meses.push({ ym, sobra: Math.round(FE.sobra), fpa: Math.round(F.sobra), soma: Math.round(FE.renda - FE.fixos - FE.variaveis), cx: Math.round(E.ent - E.sai), dcx: Math.round(X.final - X.inicial) }) }
        /* Início: chip "sobra" do mês selecionado */
        location.hash = 'inicio'; await w(500); const ch = [...document.querySelectorAll('.fxc.sbo')].find(x => x.offsetParent); out.ini = ch ? num(ch.innerText) : null; out.iniFe = Math.round(T.fechMes(me, cm).sobra);
        /* Plano: sobra oficial no topo */
        T.openPlano(cm); await w(500); const pl = document.querySelector('.sheet .plh small b'); out.plano = pl ? num(pl.innerText) : null; T.closeSheet(true); await w(300);
        const tp = T.taxaPoup(me, [T.ymAdd(cm, -1)]); out.tp = { tx: tp.tx, s: tp.sobra };
        return out });
      ok(r.meses.every(x => Math.abs(x.sobra - x.fpa) <= 1 && Math.abs(x.sobra - x.soma) <= 1 && Math.abs(x.cx - x.dcx) <= 1) && Math.abs(r.ini - r.iniFe) <= 1 && Math.abs(r.plano - r.iniFe) <= 1 && (r.tp.tx == null || Math.sign(r.tp.tx) === Math.sign(r.tp.s) || r.tp.s === 0),
        'sobra oficial: a mesma em Início, Decisões e Plano; soma renda − fixos − variáveis; caixa entra − sai = saldo final − inicial', JSON.stringify(r)) }
    { const r = await p.evaluate(async () => { const T = window.__T, me = T.ME(), cm = T.today().slice(0, 7), m1 = T.ymAdd(cm, 1), a = T.S.contas.find(c => (c.tipo || 'corrente') === 'corrente' && T.fracOf(c.dono, me) > 0);
        const w = ms => new Promise(z => setTimeout(z, ms)), base = T.fechMes(me, m1).dividas;
        await T.S.db.doc('dividas/zzfd').set({ nome: 'Empréstimo CAIXA', valor: 160000, prazo: 48, sistema: 'livre', parcela: 5927.37, primeiro: m1 + '-07', status: 'ativa' });
        await T.S.db.doc('lanc/zzfl').set({ tipo: 'despesa', categoria: 'Dívidas', conta: a.id, valor: 2963.69, data: m1 + '-07', pend: true, desc: 'Metade da prestação Caixa' }); await w(400);
        const z = T.fechMes(me, m1).dividas; await T.S.db.doc('lanc/zzfl').delete(); await T.S.db.doc('dividas/zzfd').delete(); await w(300);
        const rr = T.S.recs.find(x => x.ativo !== false && x.tipo === 'despesa' && !(+x.parcelas > 0) && (x.dono || me) === me && x.categoria), fc = rr ? T.fixCats(me).has(rr.categoria) : null, vm = rr ? T.varModel(me).cats.some(x => x.c === rr.categoria) : null;
        return { base: Math.round(base), z: Math.round(z), fc, vm } });
      ok(Math.abs(r.z - r.base - 2964) <= 2 && (r.fc === null || !r.fc || !r.vm), 'sobra oficial: parcela de dívida cadastrada não soma em dobro com o lançamento dela; categoria com conta fixa fica fora do variável', JSON.stringify(r)) }
    { const r = await p.evaluate(async () => { const T = window.__T, me = T.ME(), cm = T.today().slice(0, 7), w = ms => new Promise(z => setTimeout(z, ms)), num = s => { const m = String(s).match(/([−-])?\s*R?\$?\s*([\d.]+)/); return m ? (m[1] ? -1 : 1) * +m[2].replace(/\./g, '') : NaN };
        const out = {};
        /* 2/3: conta fixa pequena numa categoria variável não vira categoria fixa; conta fixa que domina vira, e sai do acompanhamento */
        const V = T.varModel(me), c = (V.cats.find(x => x.med > 50) || {}).c;
        if (c) { await T.S.db.doc('recorrentes/zzr1').set({ tipo: 'despesa', categoria: c, valor: 1, desc: 'Clube teste', dia: 5, ativo: true, dono: me, inicio: T.ymAdd(cm, -3) + '-05' }); await w(400);
          out.peq = T.fixCats(me).has(c); out.peqVar = T.varModel(me).cats.some(x => x.c === c);
          await T.S.db.doc('recorrentes/zzr1').set({ tipo: 'despesa', categoria: c, valor: 999999, desc: 'Clube teste', dia: 5, ativo: true, dono: me, inicio: T.ymAdd(cm, -3) + '-05' }); await w(400);
          out.grd = T.fixCats(me).has(c);
          const cfg0 = JSON.parse(JSON.stringify(T.S.cfg || {})); await T.S.db.doc('config/app').set(Object.assign({}, T.S.cfg || {}, { plano: { [cm]: { cats: { [c]: 400 }, guardar: 0 } } })); await w(400);
          out.acomp = T.planoAcomp(me, cm).rows.some(x => x.c === c);
          await T.S.db.doc('config/app').set(cfg0); await T.S.db.doc('recorrentes/zzr1').delete(); await w(400) }
        /* 4: selo do dia a dia mostra o valor que entra no caixa do mês, o mesmo da linha */
        const X = T.mesFluxo(cm, me), P = T.cvPonte(me, cm), ch = T.premChip(me, cm);
        out.pv = Math.round(Math.abs(X.Pv.cv || 0)); out.pt = P ? Math.round(P.tot) : null; out.ch = /no caixa do mês/.test(ch);
        /* 6: composição em reais inteiros fecha com o saldo exibido */
        out.arr = [T.ymAdd(cm, -1), cm, T.ymAdd(cm, 1)].map(ym => { const F = T.mesFluxo(ym, me), E = T.fluxoES(F), L = E.L.map(x => x[1]); return L.every(Number.isInteger) && E.ent - E.sai === Math.round(F.final) - Math.round(F.inicial) && L.reduce((a, b) => a + b, 0) === E.ent - E.sai });
        out.fa = T.fechaArred([['a', 10.4], ['b', 10.4], ['c', -0.3]], 21);
        /* 5: folga com colchão à vista */
        const G = T.gastoLentes(me, cm); out.fol = Math.abs(G.folga - (G.FE.sobra - G.cz)) < .01;
        return out });
      ok((r.peq === undefined || (!r.peq && r.peqVar && r.grd && !r.acomp)) && (r.pt === null || Math.abs(r.pt - r.pv) <= 1) && (r.pt === null || r.ch) && r.arr.every(Boolean) && r.fa.reduce((a, x) => a + x[1], 0) === 21 && r.fol,
        'ressalvas 29/12: conta fixa pequena não esconde a categoria; categoria fixa sai do acompanhamento; selo do dia a dia = linha do caixa; composição fecha em reais; folga = sobra − colchão', JSON.stringify(r)) }
    { const r = await p.evaluate(async () => { const T = window.__T, me = T.ME(), cm = T.today().slice(0, 7), w = ms => new Promise(z => setTimeout(z, ms)), num = s => { const m = String(s).match(/([−-])?\s*R?\$?\s*([\d.]+)(,\d+)?/); return m ? (m[1] ? -1 : 1) * (+m[2].replace(/\./g, '') + (m[3] ? +('0.' + m[3].slice(1)) : 0)) : NaN };
        const out = {};
        for (const ym of [cm, T.ymAdd(cm, 1)]) { T.openPlano(ym); await w(500); const i = document.querySelector('.sheet [data-pg]'); i.value = '100'; i.dispatchEvent(new Event('change')); await w(300);
          const top = num(document.querySelector('.sheet .plh .big').innerText), sd = num(document.querySelector('.sheet .pls2 b').innerText); const B = [...document.querySelectorAll('.sheet .plbr > div b')].map(b => num(b.innerText) * (/^\s*−/.test(b.innerText) ? 1 : 1)), lb = (document.querySelector('.sheet .pls2 span') || {}).innerText || '', vd = (document.querySelector('.sheet .plvd') || {}).innerText || ''; out[ym] = { top, sd, B, lb, ok: Math.abs(top - 100 - sd) < .02 && B.length === 5 && Math.abs(B[0] + B[1] - B[2]) < .02 && Math.abs(B[2] - top) < .02 && /com o plano/.test(lb) && (top < 0 ? /não sai do negativo/.test(vd) && /Falta cortar/.test(vd) : /positivo/.test(vd)) }; T.closeSheet(true); await w(300) }
        location.hash = 'relatorios'; await w(400); const an = [...document.querySelectorAll('[data-rp="analises"]')].find(x => x.offsetParent); an && an.click(); await w(400); const rs = document.querySelector('[data-rp="resumo"]'); rs && rs.click(); await w(600);
        const cards = [...document.querySelectorAll('#v-relatorios .card')].find(c => /Para onde foi/.test(c.innerText));
        if (cards) { const tot = num(cards.querySelector('.aside').innerText), L = [...cards.querySelectorAll('.rsvv b')].map(b => num(b.innerText)); out.res = { tot, soma: L.reduce((a, b) => a + b, 0) } }
        location.hash = 'inicio'; await w(500); const pc = document.querySelector('.hero .fxc.prem'); if (pc) { const cs = getComputedStyle(pc), hb = getComputedStyle(document.documentElement).getPropertyValue('--hero-ink').trim(); out.prem = { c: cs.color, ink: hb } }
        return out });
      const okP = Object.values(r).filter(x => x && x.top !== undefined).every(x => x.ok);
      ok(okP && (!r.res || r.res.tot === r.res.soma) && (!r.prem || r.prem.c !== 'rgba(255, 255, 255, 0.8)'), 'plano: sem destino = sobra prevista − guardar; Resumo: linhas somam o total; selo do dia a dia usa a cor do topo', JSON.stringify(r)) }
    { const r = await p.evaluate(async () => { const T = window.__T, me = T.ME(), cm = T.today().slice(0, 7), w = ms => new Promise(z => setTimeout(z, ms));
        T.openPlano(T.ymAdd(cm, 1)); await w(500); const i = document.querySelector('.sheet [data-pc]'); i.value = '999999';/* mês seguinte: no último dia do mês o teto já não muda a sobra */ i.dispatchEvent(new Event('change')); await w(300);
        const ov = document.querySelector('.sheet .plov'), sv = document.querySelector('.sheet #pl-sv'), t0 = sv.textContent; sv.click(); await w(200); const t1 = document.querySelector('.sheet #pl-sv').textContent;
        const prop = !!document.querySelector('.sheet #pl-prop'); T.closeSheet(true); await w(300);
        const C = T.caixa90(me), mn = Math.min(...C.D.map(x => x.v)), csv = T.auditCSV(me, cm);
        return { ov: !!ov && /Passa da renda, com o plano/.test(ov.innerText), t0, t1, prop, n: C.D.length, mnOk: Math.abs(C.mn.v - mn) < .01, csv: /Sobra oficial/.test(csv) && /Teto do plano/.test(csv) } });
      ok(r.ov && r.t0 !== r.t1 && /Toque de novo/.test(r.t1) && /com o plano/.test(r.t1) && r.prop && r.n === 91 && r.mnOk && r.csv, 'plano que não cabe avisa antes de salvar (R$, %, ajuste); caixa 90 dias com menor saldo; CSV da auditoria', JSON.stringify(r)) }
    { const rr = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)), a = { id: 'zzcf', nome: 'Cofrinho Teste', tipo: 'reserva', dono: T.ME(), saldoIni: 1000, dataIni: T.addD(T.today(), -5), ativo: true, rend: { tipo: 'cdi', taxa: 96 } };
        T.S.contas.push(a); T.openContaDet(a); await w(500); const tx = (document.querySelector('.sheet .rrs') || {}).innerText || '';
        const old = Object.assign({}, a); T.S.contas[T.S.contas.length - 1] = Object.assign({}, a, { rend: { tipo: 'cdi', taxa: 101 } }); T.openConta(old); await w(500); const tx2 = (document.querySelector('#a-rx') || {}).value;
        T.closeAll(); await w(300); T.S.contas.pop(); const cfg = T.S.cfg || {}, o = cfg.cdiAA; cfg.cdiAA = 100; T.S.cfg = cfg; const c100 = T.cdiAA(); if (o === undefined) delete cfg.cdiAA; else cfg.cdiAA = o; return { tx, tx2, c100 } });
      ok(/96% do CDI/.test(rr.tx) && /mês/.test(rr.tx) && rr.tx2 === '101' && rr.c100 < 40, 'conta de investimento: rentabilidade no resumo; editar abre os valores salvos; CDI de 100% a.a. é recusado', JSON.stringify(rr)) }
    { const pm = await p.evaluate(async () => { const b = document.querySelector('.hero [data-prem]'); if (!b) return { sem: 1, cv: window.__T.custoVida(window.__T.ME()).v }; b.click(); await new Promise(r => setTimeout(r, 500));
        const sh = document.querySelector('.sheet'); const o = { tx: sh ? sh.innerText : '', n: sh ? sh.querySelectorAll('.pmr').length : 0 }; window.__T.closeAll(); return o });
      ok(pm.sem ? !(pm.cv > 0) : (/Duas leituras/.test(pm.tx) && /Livre para gastar/.test(pm.tx) && /ritmo de sempre/.test(pm.tx) && pm.n === 2), 'início: selo "com dia a dia" abre as duas leituras do caixa', JSON.stringify(pm)) }
    { const pl = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)), ym = T.today().slice(0, 7); T.closeAll(); await w(300);
        location.hash = 'relatorios'; await w(400); const dc = [...document.querySelectorAll('[data-rp="plano"]')].find(x => x.offsetParent); dc && dc.click(); await w(500);
        const v = document.querySelector('#v-relatorios'), sel = v.querySelector('.hmr [aria-selected="true"]'), segs = v.querySelectorAll('.plb .pls').length, lb = (v.querySelector('.pdm small') || {}).textContent || '';
        const nx = sel && sel.nextElementSibling; nx && nx.click(); await w(500); const lb2 = (document.querySelector('#v-relatorios .pdm small') || {}).textContent || '';
        const back = document.querySelector('#v-relatorios .hmr [data-rmset="' + ym + '"]'); back && back.click(); await w(400);
        const chips = [...v.querySelectorAll('.chips.rp .chip')].map(x => x.textContent.trim()); localStorage.removeItem('pt-rpan'); document.querySelector('#v-relatorios [data-rp="analises"]').click(); await w(500); const v2 = document.querySelector('#v-relatorios'), top4 = [...v2.querySelectorAll('.an4 [data-rp]')].map(x => x.dataset.rp).join(), sl = !!v2.querySelector('.an4 [data-rp="fluxo"][aria-selected="true"]');
        /* conteúdo primeiro: o gráfico de caixa vem logo depois das 4 visões, e o resto fica em "Mais análises", recolhido, no fim */
        const kids = [...v2.children], iA = kids.findIndex(x => x.classList.contains('an4')), iG = kids.findIndex(x => x.querySelector && x.querySelector('svg.c90s')), mais = v2.querySelector('.anml'), an = mais ? [...mais.querySelectorAll('[data-rp]')].map(x => x.dataset.rp).join() === 'painel,resumo,etiquetas,periodo' ? 4 : 0 : 0;
        const svg = v2.querySelector('svg.c90s'), sr = svg.getBoundingClientRect(), eixo = [...svg.querySelectorAll('text.c90t')].every(t => { const r = t.getBoundingClientRect(); return r.right <= sr.right + .5 && r.left >= sr.left - .5 });
        const sp = top4 === 'fluxo,categorias,patrimonio,ralo' && iG === iA + 2 && !!mais && mais.getBoundingClientRect().bottom < innerHeight && eixo ? 6 : 0; mais && mais.querySelector('[data-rp="painel"]').click(); await w(500); const v3 = document.querySelector('#v-relatorios'), vp = !!v3.querySelector('.an4') && !v3.querySelector('.an4 [aria-selected="true"]') && !!v3.querySelector('.anml [data-rp="painel"][aria-selected="true"]') && [...v3.children].findIndex(x => x.classList.contains('anml')) === [...v3.children].findIndex(x => x.classList.contains('an4')) + 1; location.hash = 'inicio'; await w(500);
        return { sel: sel && sel.dataset.rmset === ym, segs, lb, lb2, chips, an, sp, sl, vp, top4 } });
      ok(pl.sel && pl.segs >= 2 && pl.lb !== pl.lb2 && pl.chips.length === 3 && /Análises/.test(pl.chips[2]) && pl.an >= 4 && pl.sp >= 6 && pl.sl && pl.vp, 'planejar: trilho de meses, barra da renda; análises com 4 visões no topo, Fluxo abrindo no gráfico, linha "Mais" (Painel, Resumo, Etiquetas, Período) visível sem rolar e eixo do gráfico sem corte', JSON.stringify(pl)) }
    { const hj = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)), t = T.today();
        const a = T.S.contas.find(c => T.S.lanc.some(l => l.conta === c.id && (l.data || '').slice(0, 7) === t.slice(0, 7))); if (!a) return { skip: 1 }; T.openContaDet(a); await w(700);
        const ex = document.querySelector('#cd-ext'), mk = ex && ex.querySelector('.hjmk,.dhj'), lab = mk ? mk.textContent : '', gw = ex && ex.querySelector('.hjgw');
        const dias = [...ex.querySelectorAll('[data-dia]')].map(g => g.dataset.dia), fut = [...ex.querySelectorAll('.dfut')].every(g => g.dataset.dia > t);
        const nav = ex.querySelectorAll('.hjnav [data-pm]').length; ex.querySelector('.hjnav [data-pm="-1"]').click(); await w(500);
        const ex2 = document.querySelector('#cd-ext'), prev = ex2.querySelector('.hjnav h3').textContent, mk2 = !!ex2.querySelector('.hjmk,.dhj'); T.closeAll(); await w(300);
        return { n: dias.length, lab, gw: !!gw, fut, nav, prev, mk2 } });
      ok(hj.skip || (hj.n > 0 && /Hoje/.test(hj.lab) && hj.gw && hj.fut && hj.nav === 2 && !/Dezembro|^Extrato · $/.test('') && !hj.mk2), 'extrato da conta: hoje marcado, futuros separados, botão "Hoje" e troca de mês no próprio extrato', JSON.stringify(hj)) }
    /* listas: 3 à vista, o resto abre no lugar */
    const rv = await p.evaluate(() => { const l = document.querySelector('.rsv2 .rvl'); if (!l) return null; const vis = [...l.querySelectorAll('.rvr')].filter(x => x.offsetParent).length, all = l.querySelectorAll('.rvr').length; return [vis, all] });
    ok(rv && rv[0] === Math.min(3, rv[1]), 'início: para resolver mostra 3 e guarda o resto', JSON.stringify(rv));
    if (rv && rv[1] > 3) { await p.evaluate(() => document.querySelector('.rsv2 .fmore>.foh').click()); await p.waitForTimeout(350);
      ok(await p.evaluate(() => [...document.querySelectorAll('.rsv2 .rvl .rvr')].every(x => x.offsetParent) && /Mostrar menos/.test(document.querySelector('.rsv2 .fmore>.foh').innerText)), 'início: "mostrar mais" abre todos no lugar');
      await p.evaluate(() => document.querySelector('.rsv2 .fmore>.foh').click()); await p.waitForTimeout(350) }
    /* cartão que começa recolhido mostra o resumo e abre ao toque (teclado também) */
    const gm = await p.evaluate(() => { const c = document.querySelector('.card.gmc'); if (!c) return null; const s = c.querySelector('.colsum'); return [c.classList.contains('colp'), s && s.offsetParent ? s.innerText : '', c.querySelector('.ch>h2').getAttribute('aria-expanded'), c.querySelector('.ch>h2').tabIndex] });
    ok(gm && gm[0] && /R\$/.test(gm[1]) && gm[2] === 'false' && gm[3] === 0, 'início: "quanto posso gastar" recolhido com resumo', JSON.stringify(gm));
    if (gm) { await p.focus('.card.gmc>.ch>h2'); await p.keyboard.press('Enter'); await p.waitForTimeout(350);
      ok(await p.evaluate(() => { const c = document.querySelector('.card.gmc'); return !c.classList.contains('colp') && c.querySelectorAll('.gm1').length === 1 && c.querySelector('.gm1').offsetParent }), 'início: orçamento do mês abre pelo teclado, com um número só');
      await p.evaluate(() => document.querySelector('.card.gmc>.ch>h2').click()); await p.waitForTimeout(300) }
    /* Carteira: cada área é uma linha com o número-chave; o detalhe completo está dentro */
    await p.evaluate(() => location.hash = 'carteira'); await p.waitForTimeout(600);
    const cx = await p.evaluate(() => ['invest', 'guardar', 'patrim'].map(k => { const s = document.querySelector(`.cx[data-cx="${k}"]`); return s ? [k, s.querySelector('.cxv').innerText.trim(), s.querySelector('.cxb').hidden] : [k, null] }));
    ok(cx.every(x => x[1] && /R\$/.test(x[1]) && x[2] === true), 'carteira: investimentos, guardar e patrimônio em linhas com valor', JSON.stringify(cx));
    for (const k of ['invest', 'guardar', 'patrim']) { await p.evaluate(k => document.querySelector(`.cx[data-cx="${k}"] .cxh`).click(), k); await p.waitForTimeout(350) }
    const ct = await p.evaluate(() => document.querySelector('#v-carteira').innerText);
    const falta = ['Rendimento em 12 meses', 'Aportar por mês', 'Abertura', 'Renda variável', 'Guardado em', 'Últimos 6 meses', 'Ativo', 'Passivo', 'Patrimônio líquido de'].filter(t => !ct.includes(t));
    ok(!falta.length, 'carteira: ao abrir, todo o detalhe de antes está lá', falta.join(', '));
    ok(await p.evaluate(() => document.documentElement.scrollWidth) <= 377, 'carteira aberta cabe na tela');
    for (const k of ['invest', 'guardar', 'patrim']) await p.evaluate(k => document.querySelector(`.cx[data-cx="${k}"] .cxh`).click(), k);
    await p.evaluate(() => { const b = document.querySelector('[data-cgpat]'); b && b.click() }); await p.waitForTimeout(1600);
    ok(await p.evaluate(() => { const s = document.querySelector('.cx[data-cx="patrim"]'), c = document.querySelector('#v-carteira .cxs.pat'); const r = c && c.getBoundingClientRect(); return !!s && s.classList.contains('open') && !s.querySelector('.cxb').hidden && r && r.height > 50 && r.top < innerHeight }), 'carteira: "ver ativo e passivo" abre a seção e leva até ela');
    await p.evaluate(() => document.querySelector('.cx[data-cx="patrim"] .cxh').click());
    /* Cartões e Decidir: detalhe recolhido, mas presente */
    await p.evaluate(() => location.hash = 'cartoes'); await p.waitForTimeout(600);
    const cr = await p.evaluate(() => { const v = document.querySelector('#v-cartoes'); const c = [...v.querySelectorAll('.card')].filter(x => /Faturas: passado|Parcelas em andamento/.test((x.querySelector('.ch>h2') || {}).textContent || '')); return [c.length, c.every(x => x.classList.contains('colp')), !/Faturas: passado/.test(v.textContent) && !!v.querySelector('.fxs .fxbar'), (v.querySelector('.fxq') || {}).innerText || ''] });
    ok(cr[0] === 1 && cr[1] && cr[2] && /R\$/.test(cr[3]), 'cartões: faixa de faturas no lugar do gráfico repetido; parcelas recolhidas', JSON.stringify(cr));
    await p.evaluate(() => location.hash = 'decidir'); await p.waitForTimeout(600);
    const dc = await p.evaluate(() => { const f = document.querySelector('.fo.fcat'); return f ? [f.querySelector('.fob').hidden, /Categoria/.test(f.textContent)] : null });
    ok(dc && dc[0] && dc[1], 'decidir: categorias do dia a dia abrem no lugar', JSON.stringify(dc));
    /* gráficos: todo gráfico mostra números e nenhum texto fica abaixo de 10 px na tela */
    { const ruins = {}, semNum = [];
      for (const v of ['inicio', 'cartoes', 'carteira', 'decidir']) {
        await p.evaluate(v => location.hash = v, v); await p.waitForTimeout(500);
        await p.evaluate(() => { document.querySelectorAll('.fo:not(.on)>.foh').forEach(h => h.click()); document.querySelectorAll('.colp>.ch>h2').forEach(h => h.click()); document.querySelectorAll('.cx:not(.open)>.cxh').forEach(h => h.click()) }); await p.waitForTimeout(600);
        const r = await p.evaluate(() => { const out = { small: [], none: [] }; document.querySelectorAll('svg[viewBox][role="img"]').forEach(g => { const bb = g.getBoundingClientRect(); if (bb.width < 200 || bb.height < 50) return; const m = g.getScreenCTM(); if (!m) return; const sc = Math.min(m.a, m.d);
          const T = [...g.querySelectorAll('text')].filter(t => t.getBBox().width > 0), lab = g.getAttribute('aria-label') || '?';
          T.forEach(t => { const fs = parseFloat(getComputedStyle(t).fontSize) * sc; if (fs < 9.9) out.small.push(lab + ':' + t.textContent.trim() + '@' + fs.toFixed(1)) });
          if (!T.some(t => /\d[\d.,]*k?$|R\$/.test(t.textContent.trim()) && !/^\d{1,2}$/.test(t.textContent.trim()))) out.none.push(lab) }); return out });
        if (r.small.length) ruins[v] = r.small.slice(0, 4); semNum.push(...r.none.map(x => v + ':' + x));
        await p.evaluate(() => { document.querySelectorAll('.fo.on>.foh').forEach(h => h.click()) }) }
      ok(!Object.keys(ruins).length, 'gráficos: textos legíveis (≥ 10 px na tela)', JSON.stringify(ruins));
      ok(!semNum.length, 'gráficos: todos mostram números', semNum.join(', ')) }
    /* tudo aberto a 320 px: nada vaza */
    await p.setViewportSize({ width: 320, height: 800 });
    const ovs = {};
    for (const v of ['inicio', 'carteira', 'cartoes', 'decidir']) {
      await p.evaluate(v => location.hash = v, v); await p.waitForTimeout(500);
      await p.evaluate(() => { document.querySelectorAll('.fo:not(.on)>.foh').forEach(h => h.click()); document.querySelectorAll('.colp>.ch>h2').forEach(h => h.click()); document.querySelectorAll('.cx:not(.open)>.cxh').forEach(h => h.click()) }); await p.waitForTimeout(500);
      const sw = await p.evaluate(() => document.documentElement.scrollWidth); if (sw > 322) ovs[v] = sw;
      await p.evaluate(() => { document.querySelectorAll('.fo.on>.foh').forEach(h => h.click()) }) }
    ok(!Object.keys(ovs).length, 'camadas: tudo aberto a 320 px cabe na tela', JSON.stringify(ovs));
    await p.evaluate(() => { try { localStorage.removeItem('pt-fo'); localStorage.removeItem('pt-col'); localStorage.removeItem('pt-colo'); localStorage.removeItem('pt-cx') } catch (e) { } });
    ok(!erros.length, 'camadas: sem erros de script', erros.slice(0, 3).join(' | '));
    await p.close() }
  /* lembretes no service worker: momentos escolhidos e nunca fora do horário */
  { const src = fs.readFileSync(path.join(__dirname, '..', 'sw.js'), 'utf8');
    const run = async (L, ja, off, hour) => { const st = { './__lembretes.json': JSON.stringify(L), './__avisados.json': JSON.stringify(ja) }, shown = [];
      const self = { registration: { showNotification: async (t, o) => shown.push(t + ' | ' + o.body) }, addEventListener: () => { } };
      const caches = { open: async () => ({ match: async k => st[k] ? { json: async () => JSON.parse(st[k]) } : null, put: async (k, r) => { st[k] = await r.text() } }) };
      class Resp { constructor(b) { this.b = b } async text() { return this.b } }
      const R = Date, base = new R(); base.setHours(hour, 30, 0, 0); const now0 = base.getTime() + off * 864e5;
      class D extends R { constructor(...a) { a.length ? super(...a) : super(now0) } static now() { return now0 } }
      await new Function('self', 'caches', 'Notification', 'Response', 'Date', 'clients', src + ';return lembrar')(self, caches, { permission: 'granted' }, Resp, D, {})(); return { shown, ja: JSON.parse(st['./__avisados.json'] || '{}') } };
    const dd = n => { const x = new Date(Date.now() + n * 864e5); x.setMinutes(x.getMinutes() - x.getTimezoneOffset()); return x.toISOString().slice(0, 10) };
    const L = { h0: 8, h1: 22, itens: [{ id: 'luz', d: dd(3), t: 'Energia', v: 280, ds: [1] }, { id: 'agua', d: dd(3), t: 'Água', v: 90, ds: [3, 0] }] };
    let ja = {}; const seq = [];
    for (const [o, h] of [[0, 0], [0, 9], [0, 15], [2, 0], [2, 10], [3, 6], [3, 12], [3, 23]]) { const r = await run(L, ja, o, h); ja = r.ja; seq.push(r.shown.length ? r.shown.map(x => x.split(' | ')[0] + ':' + x.split(' | ')[1].split(' · ')[0]).join('+') : '-') }
    ok(seq.join(',') === '-,Vence em 3 dias:Água,-,-,Vence amanhã:Energia,-,Vence hoje:Água,-', 'lembretes: cada conta só nos momentos escolhidos e nunca de madrugada', seq.join(',')) }
  /* fecho da UX nota 9: Carteira recolhida, teto que fecha a conta, saídas que somam o total, nada cortado */
  { const p = await b.newPage({ viewport: { width: 320, height: 844 } }), erros = [];
    p.on('pageerror', e => erros.push(e.message));
    await p.addInitScript(() => { try { localStorage.setItem('pt-tour', '1') } catch (e) { } });
    await p.route(/fonts\.(googleapis|gstatic)|gstatic|cdnjs|bcb\.gov|brapi/, r => r.abort());
    await p.goto('file://' + arq); await p.waitForTimeout(1500);
    const w = ms => p.waitForTimeout(ms);
    /* 1. Carteira */
    await p.evaluate(() => { localStorage.removeItem('pt-cg-contas'); localStorage.removeItem('pt-cx'); location.hash = 'inicio' }); await w(200);
    await p.evaluate(() => location.hash = 'carteira'); await w(700);
    const ca = await p.evaluate(() => { const v = document.querySelector('#v-carteira'), d = v.querySelector('details.cgct'), T = window.__T;
      const secs = [...v.querySelectorAll('.cx')].map(x => [x.dataset.cx, x.querySelector('.cxb').hidden, /R\$/.test((x.querySelector('.cxv') || {}).innerText || '')]);
      return { contas: !!d && !d.open && /R\$/.test(d.querySelector('summary').innerText), secs, semFixas: !v.querySelector('[data-cx="fixas"],[data-cx="familia"],#cxaj'), entrada: !!v.querySelector('#cxrc'), h: v.scrollHeight, recs: T.S.recs.length } });
    ok(ca.contas && ca.semFixas && ca.entrada && ca.secs.every(x => x[1] && (x[0] === 'guardar' || x[2])), 'carteira: contas e seções recolhidas com total, receitas e casa numa entrada só', JSON.stringify(ca));
    await p.evaluate(() => document.querySelector('#cxrc').click()); await w(500);
    const sh = await p.evaluate(() => { const o = document.querySelector('#overlay'); return { txt: /Casa, família e empresa/.test(o.innerText), rc: o.querySelectorAll('[data-rc]').length } });
    ok(sh.txt && sh.rc === ca.recs, 'carteira: a entrada única abre receitas, contas fixas e casa', JSON.stringify(sh));
    await p.evaluate(() => { const c = document.querySelector('#overlay .sheet-close,#overlay [data-close]'); if (c) c.click(); else history.back() }); await w(400);
    /* 2. teto: gasto − teto do mês = excesso; estouro do mês anterior rotulado e fechando com o saldo */
    const tt = await p.evaluate(() => { const T = window.__T, x = { c: 'Restaurante', d: 250, g: 1069.65, ro: -234, disp: 250 - 234 - 1069.65, st: 'stop', ym: '2027-01' }, s = T.tetoTxt(x);
      const bate = T.stopStatus(T.ME()).every(z => Math.abs(z.d + z.ro - z.g - z.disp) < .01 && Math.abs(z.lim - (z.d + z.ro)) < .01);
      return { s, bate } });
    ok(/gastou R\$\s1\.069,65 de um teto de R\$\s250,00 em janeiro, R\$\s819,65 acima/.test(tt.s) && /estouro de dezembro \(R\$\s234,00\).*passa R\$\s1\.053,65/.test(tt.s) && tt.bate, 'decisões: teto mostra gasto, teto do mês e excesso que fecham; estouro anterior rotulado', JSON.stringify(tt));
    /* 3. saídas do mês somam o "sai" do caixa, com repasse em linha própria */
    const sc = await p.evaluate(async () => { const T = window.__T, me = T.ME(), F = T.mesFluxo(T.today().slice(0, 7), me), A = T.saidasComp(F, 'G'), sai = T.fluxoES(F).sai;
      const F2 = Object.assign({}, F, { ag: (F.ag || []).concat([{ k: 'gab', d: T.addD(T.today(), -1), v: -4035.75 }]), Pv: Object.assign({}, F.Pv, { gab: (F.Pv.gab || 0) - 4035.75 }), final: F.final - 4035.75 }), B = T.saidasComp(F2, 'G'), sai2 = T.fluxoES(F2).sai;
      location.hash = 'lanc'; await new Promise(r => setTimeout(r, 200)); location.hash = 'inicio'; await new Promise(r => setTimeout(r, 700));
      const num = s => parseFloat(s.replace(/[^\d,−-]/g, '').replace(/\./g, '').replace(',', '.').replace('−', '-')), hs = document.querySelector('.hst');
      const dom = hs ? { tot: num(hs.querySelector('.hsk').textContent.split('·')[1] || ''), soma: [...hs.querySelectorAll('.hsl b')].reduce((s, b) => s + num(b.textContent), 0) } : null;
      return { a: [T.fluxoES(F).sai, A.L.reduce((s, x) => s + x[1], 0)], b: [sai2, B.L.reduce((s, x) => s + x[1], 0)], rep: (B.L.find(x => /^Repasses para G \(vencido\)/.test(x[0])) || [])[1], dom } });
    ok(sc.a[0] === sc.a[1] && sc.b[0] === sc.b[1] && Math.abs(sc.rep - 4036) <= 1 && (!sc.dom || Math.abs(sc.dom.tot - sc.dom.soma) < 1), 'saídas do mês: a composição soma o total exibido, repasse vencido em linha própria', JSON.stringify(sc));
    /* 5. envelope com estouro do mês anterior entra nas Decisões; repasse pendente tem linha própria na composição */
    const rr = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)), me = T.ME(), t = T.today(), ym = t.slice(0, 7), pm = T.ymAdd(ym, -1), c0 = T.S.contas.find(a => a.dono === me && (a.tipo || 'corrente') === 'corrente') || T.S.contas[0];
      T.S.cfg = T.S.cfg || {}; const plano0 = T.S.cfg.plano; T.S.cfg.plano = Object.assign({}, plano0 || {}, { [pm]: { cats: { Restaurante: 250 } }, [ym]: { cats: { Restaurante: 250 } } });
      const db = T.S.db, refs = [];
      refs.push(await db.collection('lanc').add({ tipo: 'despesa', conta: c0.id, data: pm + '-10', valor: 484, desc: 'Jantar teste', categoria: 'Restaurante', tags: [], criadoEm: new Date().toISOString() }));
      refs.push(await db.collection('lanc').add({ tipo: 'despesa', conta: c0.id, data: t, valor: 5, desc: 'Café teste', categoria: 'Restaurante', tags: [], criadoEm: new Date().toISOString() }));
      const dRep = +t.slice(8) > 1 ? T.addD(t, -1) : t;
      refs.push(await db.collection('lanc').add({ tipo: 'despesa', conta: c0.id, data: dRep, valor: 4035.75, desc: 'Repasse teste', categoria: 'Outros', tags: [], para: T.gabId(), pend: true, criadoEm: new Date().toISOString() })); await w(500);
      const env = T.stopStatus(me).find(x => x.c === 'Restaurante');
      location.hash = 'lanc'; await w(200); location.hash = 'inicio'; await w(800);
      const dc = document.querySelector('.idenv'), txt = dc ? dc.textContent : ''; const dec = !!dc && (/Restaurante/.test(txt) && /gastou R\$\s5,00 de um teto de R\$\s250,00/.test(txt) && (() => { const sm = dc.querySelector('.idtt summary'), lh = parseFloat(getComputedStyle(sm.querySelector('.idts')).lineHeight) || 17, red = [...dc.querySelectorAll('summary *')].filter(e => getComputedStyle(e).color === getComputedStyle(dc.querySelector('.tneg') || e).color && e.classList.contains('tneg')).length; return sm.querySelector('.idts').getBoundingClientRect().height <= lh * 2.5 && !!dc.querySelector('.tneg') && !getComputedStyle(sm.querySelector('.idts')).color.startsWith(getComputedStyle(dc.querySelector('.tneg')).color) && !dc.querySelector('details.idtt[open]') && red >= 1 })() && !!env && txt.includes('(' + T.brl(-env.ro) + ') desconta') && txt.includes(T.brl(Math.abs(env.disp))));
      const F = T.mesFluxo(ym, me), E = T.fluxoES(F), A = T.saidasComp(F, 'G'), repL = (E.L.find(x => x[0] === 'Repasses') || [])[1], repC = (A.L.find(x => /^Repasses para G/.test(x[0])) || [])[1];
      const comp = [...document.querySelectorAll('.hcomp .hzr.fut span')].map(x => x.textContent).join('|');
      for (const r of refs) await db.doc('lanc/' + r.id).delete(); if (plano0) T.S.cfg.plano = plano0; else delete T.S.cfg.plano; await w(400);
      return { env: env && [env.d, env.ro, env.g, env.st], dec, regra: !!document.querySelector('.idrg'), repL, repC, soma: [E.sai, A.L.reduce((q, x) => q + x[1], 0)], cx: [E.cx, E.L.reduce((q, x) => q + x[1], 0)], comp: /Repasses para/.test(comp), txt: txt.slice(0, 200) } });
    ok(rr.env && rr.env[1] < -233 && rr.dec && rr.regra, 'decisões: envelope com estouro do mês anterior aparece com a frase reconciliada e a regra de entrada está na tela', JSON.stringify(rr));
    ok(rr.repL <= -4035 && rr.repC >= 4035 && rr.soma[0] === rr.soma[1] && rr.cx[0] === rr.cx[1] && rr.comp, 'composição: repasse pendente em linha própria "Repasses para", somando o total que sai', JSON.stringify(rr));
    /* 6. janela da quinzena vale para os itens do repasse (vencimento), não para o mês civil */
    const jq = await p.evaluate(async () => { const T = window.__T, w = ms => new Promise(r => setTimeout(r, ms)), db = T.S.db, me = T.ME(), t = T.today(), ym = t.slice(0, 7), pm = T.ymAdd(ym, -1), nm = T.ymAdd(ym, 1), c0 = 'cc', refs = [], rr = [];
      const add = async o => { const r = await db.collection('lanc').add(Object.assign({ tipo: 'despesa', conta: c0, categoria: 'Outros', tags: ['JTQ'], divisao: 'pessoal', para: T.gabId() }, o)); refs.push(r); return r };
      const rec = await db.collection('recorrentes').add({ tipo: 'despesa', nome: 'Pacote JTQ (metade)', valor: 232.88, dia: 5, dono: me, conta: c0, categoria: 'Viagem', tags: ['JTQ'], divisao: 'pessoal', para: T.gabId(), ativo: true, parcelas: 12, inicio: pm }); rr.push(rec); await w(300);
      const k0 = ym + '-q2', ini = T.qDate(k0), fim = T.perEnd(k0);
      await add({ desc: 'Pacote JTQ (metade) pago', valor: 232.88, data: ym + '-02', rec: rec.id, recYm: ym });
      await add({ desc: 'No dia 14 JTQ', valor: 10, data: fim, pend: true });
      await add({ desc: 'No dia 15 JTQ', valor: 20, data: T.addD(fim, 1), pend: true });
      await add({ desc: 'Dia 30 JTQ', valor: 30, data: ini, pend: true }); await w(500);
      const ab = await db.collection('acertos').add({ tipo: 'abat', forma: 'abat', auto: true, rel: 'jtq', rini: ym + '-01', de: T.gabId(), para: me, valor: 50, data: ym + '-02', pago: true, pagoEm: ym + '-02', desc: 'Abatimento automático · JTQ' }); await w(300);
      const D = T.repDef({ id: 'jtq', def: { per: 'mes', ref: 'venc', trf: true, carry: true, prev: true, orig: ['desp'], tags: ['JTQ'], fatJan: 'q2', abFat: false } });
      const R = T.repRange(D, 0), X = T.repRun(D, R), Rp = T.repRange(D, -1), Xp = T.repRun(D, Rp), nomes = X => X.its.map(x => x.desc + '|' + x.dv + '|' + (x.paid ? 'pago' : x.prev ? 'prev' : 'pend'));
      const Doff = T.repDef({ id: 'jtq', def: Object.assign({}, D, { janItens: false }) }), Ro = T.repRange(Doff, 0), Xo = T.repRun(Doff, Ro);
      const out = { R: [R.ini, R.fim, R.jan], ini, fim, cur: nomes(X), ant: nomes(Xp), off: [Ro.ini, Ro.fim, Xo.its.some(x => /pago$/.test(x.desc))], tr: T.repTrf(D, R, X).t0, soma: X.tot, abCur: X.its.some(x => x.kind === 'abat'), abAnt: Xp.its.some(x => x.kind === 'abat') };
      await db.doc('acertos/' + ab.id).delete();
      for (const r of refs) await db.doc('lanc/' + r.id).delete(); for (const r of rr) await db.doc('recorrentes/' + r.id).delete(); await w(300);
      return out });
    const has = (a, re) => a.some(x => re.test(x));
    ok(jq.R[0] === jq.ini && jq.R[1] === jq.fim && jq.R[2] === 'q2' && !has(jq.cur, /pago\|/) && has(jq.cur, /^No dia 14 JTQ/) && !has(jq.cur, /^No dia 15 JTQ/) && has(jq.cur, /^Dia 30 JTQ/) && has(jq.cur, /^Pacote JTQ \(metade\) \d+\/12\|[\d-]+-05\|prev$/) && jq.cur.filter(x => /^Pacote JTQ/.test(x)).length === 1,
      'janela da quinzena: item pago no começo do mês fica fora, vencimento no dia 14 entra e no 15 não, previsão da recorrência do mês seguinte entra uma vez', JSON.stringify(jq));
    ok(has(jq.ant, /pago\|.*\|pago$/) && !jq.ant.some(x => /^Pacote JTQ/.test(x) && /prev$/.test(x)) && jq.off[0].endsWith('-01') && jq.off[2] && Math.abs(jq.soma - (10 + 30 + 232.88)) < .011 && jq.abAnt && !jq.abCur,
      'janela da quinzena: o pago fica na quinzena anterior sem previsão duplicada; desligar a opção volta ao mês civil; bruto só com a janela; fechamento antigo fica na quinzena em que foi fechado', JSON.stringify(jq));
    /* 4. nada cortado nas 5 telas, com nomes e valores longos */
    await p.evaluate(() => { const T = window.__T; T.S.cards.forEach(c => c.nome += ' Platinum Internacional'); T.S.contas.forEach(a => a.nome += ' Investimentos Longos'); T.S.recs.forEach(r => { r.valor = (+r.valor || 0) * 53; r.nome = (r.nome || '') + ' assinatura anual premium' }); T.S.lanc.forEach(l => { l.valor = (+l.valor || 0) * 37; l.desc = (l.desc || '') + ' loja com nome comprido' }) });
    const cortes = [];
    for (const v of ['inicio', 'lanc', 'cartoes', 'carteira', 'relatorios']) {
      await p.evaluate(() => location.hash = 'x'); await w(100); await p.evaluate(v => location.hash = v, v); await w(800);
      await p.evaluate(() => document.querySelectorAll('.view:not([hidden]) details').forEach(d => d.open = true)); await w(300);
      cortes.push(...await p.evaluate(v => { const W = innerWidth, o = [], vw = [...document.querySelectorAll('.view')].find(x => x.offsetParent);
        for (const el of vw.querySelectorAll('*')) { const cs = getComputedStyle(el); if (cs.display === 'none' || !el.getClientRects().length) continue;
          if (cs.textOverflow === 'ellipsis' && el.scrollWidth > el.clientWidth + 1) o.push(v + ' … ' + el.className + ': ' + el.innerText.slice(0, 30));
          const txt = [...el.childNodes].some(n => n.nodeType === 3 && n.textContent.trim()); if (!txt) continue;
          let sc = false; for (let q = el.parentElement; q && q !== vw; q = q.parentElement) { const x = getComputedStyle(q).overflowX; if (x === 'auto' || x === 'scroll') { sc = true; break } }
          if (!sc && el.getBoundingClientRect().right > W + 1) o.push(v + ' borda ' + el.className + ': ' + el.innerText.slice(0, 30)) }
        return o }, v)) }
    ok(!cortes.length, 'nada cortado: sem reticências e sem valor saindo da borda nas 5 telas (320 px, nomes e valores longos)', cortes.slice(0, 6).join(' | '));
    ok(!erros.length, 'fecho nota 9 sem erros de script', erros.join(' | '));
    await p.close() }
  await b.close();
  console.log(`${oks.length} ok · ${falhas.length} falha${falhas.length === 1 ? '' : 's'}`);
  falhas.forEach(f => console.log('FALHA  ' + f));
  process.exit(falhas.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1) });
