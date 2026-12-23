/* Categorias padrão do app (iguais às de index.html: CATS, CATR e CATDEF).
   Valem só quando config/app ainda não tem categorias próprias (cfg.cats).
   O teste test/padroes.test.js confere que continuam iguais às do app. */
const CATS = ['Mercado','Casa','Contas da casa','Restaurante','Delivery','Transporte','Combustível','Saúde','Farmácia','Educação','Lazer','Viagem','Assinaturas','Compras','Vestuário','Pets','Presentes','Eventos','Obra','Serviços','Pix a pessoas','Impostos e taxas','Dívidas','Outros'];
const CATR = ['Salário','Adiantamento','13º e férias','Renda extra','Rendimentos','Reembolso','Outras receitas'];
const SUBS = {
  'Mercado':['Supermercado','Atacado','Hortifruti','Padaria','Açougue','Bebidas'],
  'Casa':['Manutenção','Móveis e decoração','Utensílios','Limpeza','Jardim'],
  'Contas da casa':['Luz','Água','Gás','Internet','Celular','Condomínio','Aluguel'],
  'Restaurante':['Restaurante','Bar','Café','Lanche'],
  'Delivery':['iFood','Outros apps'],
  'Transporte':['Uber e 99','Ônibus e metrô','Estacionamento','Pedágio','Manutenção do carro','Seguro do carro','IPVA'],
  'Combustível':['Gasolina','Etanol','Diesel'],
  'Saúde':['Consulta','Exames','Plano de saúde','Dentista','Academia','Terapia'],
  'Farmácia':['Remédios','Higiene','Cosméticos'],
  'Educação':['Cursos','Livros','Escola','Faculdade'],
  'Lazer':['Cinema','Shows','Passeios','Jogos','Hobbies'],
  'Viagem':['Passagem','Hospedagem','Passeios','Alimentação'],
  'Assinaturas':['Streaming','Música','Software','Clubes'],
  'Compras':['Marketplace','Eletrônicos','Ferramentas','Utilidades'],
  'Vestuário':['Roupas','Calçados','Acessórios'],
  'Pets':['Ração','Veterinário','Banho e tosa','Acessórios'],
  'Presentes':['Aniversário','Datas especiais','Casamento'],
  'Eventos':['Casamento','Festas','Formatura','Aniversário'],
  'Obra':['Material','Mão de obra','Projeto'],
  'Serviços':['Beleza','Lavanderia','Profissionais','Diarista'],
  'Pix a pessoas':['Família','Amigos','Serviços informais','Vendas'],
  'Impostos e taxas':['IOF','Tarifas bancárias','Juros','Impostos'],
  'Dívidas':['Empréstimo','Financiamento','Acordo'],
  'Outros':[],
  'Salário':[],'Adiantamento':[],'13º e férias':['13º salário','Férias','PLR'],
  'Renda extra':['Freelance','Vendas','Aluguel recebido'],'Rendimentos':['Juros','Dividendos','Cashback'],
  'Reembolso':['Empresa','Acerto do casal','Outros'],'Outras receitas':[]
};
const CORES = ['#17708F','#C2588A','#7A5BD0','#2C8C62','#D07A2C','#3E4C59','#B23A48','#2E86DE'];
const PESSOAS = [{ id: 'p1', nome: 'Você', ini: 'V' }, { id: 'p2', nome: 'Parceiro(a)', ini: 'P' }];
module.exports = { CATS, CATR, SUBS, CORES, PESSOAS };
