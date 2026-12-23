/* dados fictícios no formato do app */
module.exports = () => ({
  'config/app': { eu: 'p1', pessoas: [{ id: 'p1', nome: 'Uil', ini: 'U' }, { id: 'p2', nome: 'Gabrielle', ini: 'G' }], tags: [{ nome: 'G.Q1', cor: '#17708F' }, { nome: 'G.Q2', cor: '#C2588A' }], padrao: { conta: 'bb' } },
  'contas/bb': { nome: 'Banco do Brasil', tipo: 'corrente', dono: 'p1', saldoIni: 1000, ativo: true },
  'contas/nu': { nome: 'Nubank conta', tipo: 'corrente', dono: 'p1', saldoIni: 0 },
  'contas/velha': { nome: 'Conta encerrada', tipo: 'corrente', dono: 'p1', ativo: false },
  'cartoes/sicredi': { nome: 'Sicredi', final: '1234', dono: 'p1', fechamento: 5, vencimento: 12, ativo: true },
  'cartoes/itau': { nome: 'Itaú', final: '9876', dono: 'p1', fechamento: 25, vencimento: 3, ativo: true },
  'lanc/a1': { tipo: 'despesa', data: '2026-12-01', valor: 100, desc: 'Mercado', conta: 'bb', cartao: '', divisao: 'comum', categoria: 'Mercado', tags: [] },
  'lanc/a2': { tipo: 'receita', data: '2026-12-05', valor: 500, desc: 'Freela', conta: 'bb', cartao: '', divisao: 'pessoal', categoria: 'Renda extra', tags: [] },
  'lanc/a3': { tipo: 'despesa', data: '2026-12-06', valor: 50, desc: 'Luz', conta: 'bb', cartao: '', divisao: 'comum', categoria: 'Contas da casa', pend: true, tags: [] },
  'lanc/a4': { tipo: 'transf', data: '2026-12-07', valor: 200, desc: 'Transferência', conta: 'bb', destino: 'nu' },
  'lanc/a5': { tipo: 'despesa', data: '2027-01-10', valor: 70, desc: 'Futuro', conta: 'bb', cartao: '', divisao: 'comum', categoria: 'Outros', tags: [] },
  'acertos/x1': { data: '2026-12-08', valor: 30, conta: 'bb', de: 'p2', para: 'p1' }
});
