/* As ações que o Claude enxerga. Poucas e diretas. */
const { McpServer } = require('@modelcontextprotocol/sdk/server/mcp.js');
const { z } = require('zod');
const R = require('./regras');
const B = require('./banco');

const texto = o => ({ content: [{ type: 'text', text: JSON.stringify(o, null, 1) }] });
const falhou = m => ({ isError: true, content: [{ type: 'text', text: m }] });
const seguro = fn => async a => { try { return await fn(a); } catch (e) { if (e instanceof R.ErroUso) return falhou(e.message); console.error(e); return falhou('Erro no Patrimônio: ' + (e.message || e)); } };

const Item = z.object({
  tipo: z.enum(['despesa', 'receita', 'transferencia']),
  data: z.string().optional().describe('AAAA-MM-DD. Sem data, vale hoje (horário de Brasília).'),
  valor: z.number().positive().describe('Em reais. No cartão parcelado, o total da compra, a não ser que valor_e seja "parcela".'),
  descricao: z.string().optional().describe('Obrigatória em despesa e receita.'),
  conta_id: z.string().optional().describe('Conta de onde sai ou onde entra. Na transferência, a conta de origem.'),
  cartao_id: z.string().optional().describe('Cartão de crédito. Use conta_id ou cartao_id, nunca os dois.'),
  destino_id: z.string().optional().describe('Só na transferência: conta que recebe.'),
  parcelas: z.number().int().min(1).max(48).optional().describe('Só no cartão.'),
  valor_e: z.enum(['total', 'parcela']).optional().describe('No parcelado: "total" (padrão) divide o valor; "parcela" usa o valor como cada parcela.'),
  parcela_atual: z.number().int().min(1).optional().describe('Se a compra parcelada já começou, em qual parcela está.'),
  fatura: z.string().optional().describe('AAAA-MM do vencimento da fatura, só para forçar. Em branco o app calcula.'),
  divisao: z.enum(['comum', 'pessoal']).optional().describe('Obrigatória em despesa: comum (dividida no casal) ou pessoal.'),
  categoria: z.string().optional(), subcategoria: z.string().optional(),
  etiquetas: z.array(z.string()).optional().describe('Sem #. Ex.: G.Q1, G.Q2.'),
  obs: z.string().optional(),
  pendente: z.boolean().optional().describe('Conta a pagar ou receber, ainda não efetivada. Não vale no cartão.'),
  pago_para_outra_pessoa: z.boolean().optional().describe('Despesa que você paga para a outra pessoa do app (entra em Relatórios › Pagar).')
});

function criar(db, quem) {
  const email = quem.email, ctx = () => ({ cliente: quem.cliente || 'claude', quando: new Date().toISOString() });
  const s = new McpServer({ name: 'patrimonio', version: '1.0.0' }, {
    instructions: 'Conector do Patrimônio, o app de finanças pessoais do usuário. Antes de lançar, chame patrimonio_contexto para pegar os ids de contas e cartões, as categorias e as etiquetas. Toda escrita (lançar, editar, criar ou editar conta fixa) tem dois passos: primeiro com confirmar=false, que só confere e devolve o que vai mudar (antes/depois e avisos); mostre isso ao usuário e só chame de novo com confirmar=true depois do sim dele. Se algum item tiver erro, nada é gravado. Não invente ids nem categorias.'
  });

  s.registerTool('patrimonio_contexto', {
    title: 'Contas, cartões e categorias',
    description: 'Lista as contas e cartões ativos (com ids), as categorias e subcategorias de despesa e receita, as etiquetas existentes, as duas pessoas do app e a data de hoje. Chame antes de lançar.',
    inputSchema: {}, annotations: { readOnlyHint: true }
  }, seguro(async () => texto(R.contexto(await B.carregar(db, ['cfg', 'contas', 'cartoes'])))));

  s.registerTool('patrimonio_lancar', {
    title: 'Lançar no Patrimônio',
    description: 'Lança despesas, receitas e transferências, até 30 de uma vez. Com confirmar=false (padrão) só confere e devolve como cada item vai entrar, com avisos de possível duplicado e a fatura em que a compra cai; não grava nada. Com confirmar=true grava todos de uma vez, só se todos estiverem certos. Só use confirmar=true depois que o usuário aprovar a lista.',
    inputSchema: { itens: z.array(Item).min(1).max(30), confirmar: z.boolean().optional() },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false }
  }, seguro(async ({ itens, confirmar }) => {
    const D = await B.carregar(db), P = B.preparar(itens, D, ctx()), ruins = P.filter(p => !p.ok);
    if (!confirmar || ruins.length) return texto({ gravado: false, motivo: ruins.length ? 'há itens com erro; corrija e confira de novo' : 'conferência: mostre ao usuário e peça o sim', itens: P.map(p => p.ok ? Object.assign({ n: p.n }, p.resumo) : { n: p.n, erro: p.erro }) });
    const ids = await B.gravar(db, P);
    console.log(JSON.stringify({ acao: 'lancar', email, cliente: quem.cliente, ids }));
    return texto({ gravado: true, ids, itens: P.map((p, i) => Object.assign({ id: ids[i] }, p.resumo)) });
  }));

  s.registerTool('patrimonio_listar', {
    title: 'Listar lançamentos',
    description: 'Lista lançamentos, mais recentes primeiro, com filtros opcionais de período, conta, cartão, texto na descrição ou obs, etiqueta, e só os lançados pelo conector. Parcelas de cartão aparecem como um lançamento só (ex.: 1/6).',
    inputSchema: { de: z.string().optional(), ate: z.string().optional(), conta_id: z.string().optional(), cartao_id: z.string().optional(), texto: z.string().optional(), etiqueta: z.string().optional(), so_conector: z.boolean().optional(), limite: z.number().int().min(1).max(200).optional() },
    annotations: { readOnlyHint: true }
  }, seguro(async f => texto(R.listar(await B.carregar(db, ['contas', 'cartoes', 'lanc']), f))));

  s.registerTool('patrimonio_saldo', {
    title: 'Saldo das contas',
    description: 'Saldo de hoje de cada conta ativa (ou de uma conta), com o mesmo cálculo do app: saldo inicial, lançamentos efetivados até hoje, transferências e acertos do casal. Lançamentos pendentes e futuros não entram.',
    inputSchema: { conta_id: z.string().optional() }, annotations: { readOnlyHint: true }
  }, seguro(async ({ conta_id }) => texto(R.saldos(await B.carregar(db, ['contas', 'lanc', 'acertos']), conta_id))));

  s.registerTool('patrimonio_desfazer', {
    title: 'Desfazer lançamentos do conector',
    description: 'Apaga lançamentos pelo id, só os que foram criados por este conector (não apaga edições). Peça o sim do usuário antes, dizendo quais.',
    inputSchema: { ids: z.array(z.string()).min(1).max(30) }, annotations: { readOnlyHint: false, destructiveHint: true }
  }, seguro(async ({ ids }) => { const r = await B.desfazer(db, ids); console.log(JSON.stringify({ acao: 'desfazer', email, cliente: quem.cliente, r })); return texto(r); }));

  /* escrita em dois passos: confere (confirmar=false) e grava (confirmar=true), tudo ou nada */
  const doisPassos = (fn, acao) => seguro(async ({ itens, confirmar }) => {
    const D = await B.carregar(db), c = ctx(), P = B.porItem(fn, itens, D, c), ruins = P.filter(p => !p.ok);
    const lista = P.map(p => p.ok ? Object.assign({ n: p.n }, p.resumo) : { n: p.n, id: p.id, erro: p.erro });
    if (!confirmar || ruins.length) return texto({ gravado: false, motivo: ruins.length ? 'há itens com erro; nada foi gravado' : 'conferência: mostre ao usuário e peça o sim', itens: lista });
    const ids = await B.gravarTudo(db, P);
    console.log(JSON.stringify({ acao, email, cliente: c.cliente, ids }));
    return texto({ gravado: true, ids, itens: lista });
  });

  const Editar = z.object({
    id: z.string().describe('id do lançamento (veja patrimonio_listar).'),
    data: z.string().optional().describe('AAAA-MM-DD'), valor: z.number().positive().optional().describe('No parcelado no cartão, o valor de cada parcela.'),
    descricao: z.string().optional(), categoria: z.string().optional(), subcategoria: z.string().optional(),
    divisao: z.enum(['comum', 'pessoal']).optional(), etiquetas: z.array(z.string()).optional().describe('Lista completa de etiquetas, sem #. Substitui as atuais.'),
    obs: z.string().optional(), conta_id: z.string().optional(), cartao_id: z.string().optional(), destino_id: z.string().optional().describe('Só em transferência.'),
    fatura: z.string().optional().describe('AAAA-MM do vencimento, para forçar a fatura do cartão; vazio deixa o app calcular.'),
    escopo: z.enum(['parcela', 'restantes', 'compra']).optional().describe('Obrigatório em compra parcelada no cartão: só uma parcela, ela e as seguintes, ou a compra inteira. Data, cartão e fatura só mudam com "compra".'),
    numero_parcela: z.number().int().min(1).optional().describe('Com escopo parcela ou restantes: a partir de qual parcela. Padrão: a primeira em fatura não paga.')
  });
  s.registerTool('patrimonio_editar', {
    title: 'Editar lançamentos',
    description: 'Edita lançamentos existentes pelo id, de qualquer origem: data, valor, descrição, categoria, subcategoria, divisão, etiquetas, obs, conta ou cartão e fatura forçada. Mande só os campos que mudam. Com confirmar=false devolve antes/depois de cada campo e avisa se muda a fatura da compra ou mexe em fatura já paga. Em compra parcelada no cartão, escopo é obrigatório. Pagamento de fatura e ajuste de saldo se editam pelo app.',
    inputSchema: { itens: z.array(Editar).min(1).max(30), confirmar: z.boolean().optional() },
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true }
  }, doisPassos(B.E.editarLanc, 'editar'));

  s.registerTool('patrimonio_recorrentes', {
    title: 'Contas fixas',
    description: 'Lista as contas fixas e receitas recorrentes: id, descrição, valor previsto, regra do dia, conta ou cartão, categoria, divisão, ativa ou pausada e a próxima ocorrência ainda não lançada (com a fatura, se for no cartão).',
    inputSchema: { incluir_pausadas: z.boolean().optional(), texto: z.string().optional() }, annotations: { readOnlyHint: true }
  }, seguro(async f => texto(B.E.listarRec(await B.carregar(db, ['contas', 'cartoes', 'lanc', 'recs']), f))));

  const CamposRec = {
    descricao: z.string().optional(), valor: z.number().positive().optional().describe('Valor previsto de cada mês.'),
    dia: z.number().int().min(1).max(31).optional(), regra_dia: z.enum(['fixo', 'antecipa', 'ultimo_dia_util']).optional().describe('fixo: sempre no dia; antecipa: volta para o dia útil anterior se cair em fim de semana ou feriado; ultimo_dia_util: ignora o dia.'),
    conta_id: z.string().optional(), cartao_id: z.string().optional().describe('Só para despesa.'),
    categoria: z.string().optional(), subcategoria: z.string().optional(), divisao: z.enum(['comum', 'pessoal']).optional(),
    etiquetas: z.array(z.string()).optional(), valor_varia: z.boolean().optional().describe('Conta de consumo: a previsão vira a média dos 3 últimos pagamentos.'),
    fim: z.string().optional().describe('AAAA-MM do último mês; vazio = sem fim.')
  };
  s.registerTool('patrimonio_recorrente_editar', {
    title: 'Editar conta fixa',
    description: 'Edita uma conta fixa pelo id: dia, regra do dia, valor, descrição, categoria, divisão, etiquetas, conta ou cartão, fim, e pausar (ativa=false) ou reativar. Com confirmar=false devolve antes/depois, as próximas ocorrências com a regra antiga e a nova, e avisa se algum mês sai da previsão. Não mexe em lançamentos passados nem no já gerado deste mês, a não ser com aplicar_no_mes_atual=true.',
    inputSchema: { itens: z.array(z.object(Object.assign({ id: z.string(), ativa: z.boolean().optional(), aplicar_no_mes_atual: z.boolean().optional() }, CamposRec))).min(1).max(30), confirmar: z.boolean().optional() },
    annotations: { readOnlyHint: false, destructiveHint: true, idempotentHint: true }
  }, doisPassos(B.E.editarRec, 'recorrente_editar'));

  s.registerTool('patrimonio_recorrente_criar', {
    title: 'Criar conta fixa',
    description: 'Cria conta fixa ou receita recorrente (todo mês). Obrigatórios: tipo, descricao, valor, dia (ou regra_dia ultimo_dia_util), conta_id ou cartao_id, e divisao na despesa. Começa no mês atual, a não ser que inicio diga outro. Com confirmar=false devolve como fica e as próximas 3 ocorrências.',
    inputSchema: { itens: z.array(z.object(Object.assign({ tipo: z.enum(['despesa', 'receita']), inicio: z.string().optional().describe('AAAA-MM do primeiro mês.') }, CamposRec))).min(1).max(30), confirmar: z.boolean().optional() },
    annotations: { readOnlyHint: false, destructiveHint: false, idempotentHint: false }
  }, doisPassos(B.E.criarRec, 'recorrente_criar'));

  return s;
}

module.exports = { criar };
