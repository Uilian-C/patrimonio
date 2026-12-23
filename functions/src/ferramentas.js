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

function criar(db, email) {
  const s = new McpServer({ name: 'patrimonio', version: '1.0.0' }, {
    instructions: 'Conector do Patrimônio, o app de finanças pessoais do usuário. Antes de lançar, chame patrimonio_contexto para pegar os ids de contas e cartões, as categorias e as etiquetas. Para lançar: chame patrimonio_lancar com confirmar=false, mostre ao usuário a lista que voltou (data, descrição, valor, onde, divisão, categoria, etiquetas, fatura) e só chame de novo com confirmar=true depois do sim dele. Não invente ids nem categorias.'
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
    const D = await B.carregar(db), P = B.preparar(itens, D), ruins = P.filter(p => !p.ok);
    if (!confirmar || ruins.length) return texto({ gravado: false, motivo: ruins.length ? 'há itens com erro; corrija e confira de novo' : 'conferência: mostre ao usuário e peça o sim', itens: P.map(p => p.ok ? Object.assign({ n: p.n }, p.resumo) : { n: p.n, erro: p.erro }) });
    const ids = await B.gravar(db, P);
    console.log(JSON.stringify({ acao: 'lancar', email, ids }));
    return texto({ gravado: true, ids, itens: P.map((p, i) => Object.assign({ id: ids[i] }, p.resumo)) });
  }));

  s.registerTool('patrimonio_listar', {
    title: 'Listar lançamentos',
    description: 'Lista lançamentos, mais recentes primeiro, com filtros opcionais de período, conta, cartão, texto na descrição ou obs, etiqueta, e só os lançados pelo Claude. Parcelas de cartão aparecem como um lançamento só (ex.: 1/6).',
    inputSchema: { de: z.string().optional(), ate: z.string().optional(), conta_id: z.string().optional(), cartao_id: z.string().optional(), texto: z.string().optional(), etiqueta: z.string().optional(), so_claude: z.boolean().optional(), limite: z.number().int().min(1).max(200).optional() },
    annotations: { readOnlyHint: true }
  }, seguro(async f => texto(R.listar(await B.carregar(db, ['contas', 'cartoes', 'lanc']), f))));

  s.registerTool('patrimonio_saldo', {
    title: 'Saldo das contas',
    description: 'Saldo de hoje de cada conta ativa (ou de uma conta), com o mesmo cálculo do app: saldo inicial, lançamentos efetivados até hoje, transferências e acertos do casal. Lançamentos pendentes e futuros não entram.',
    inputSchema: { conta_id: z.string().optional() }, annotations: { readOnlyHint: true }
  }, seguro(async ({ conta_id }) => texto(R.saldos(await B.carregar(db, ['contas', 'lanc', 'acertos']), conta_id))));

  s.registerTool('patrimonio_desfazer', {
    title: 'Desfazer lançamentos do Claude',
    description: 'Apaga lançamentos pelo id, só os que foram lançados por este conector. Peça o sim do usuário antes, dizendo quais.',
    inputSchema: { ids: z.array(z.string()).min(1).max(30) }, annotations: { readOnlyHint: false, destructiveHint: true }
  }, seguro(async ({ ids }) => { const r = await B.desfazer(db, ids); console.log(JSON.stringify({ acao: 'desfazer', email, r })); return texto(r); }));

  return s;
}

module.exports = { criar };
