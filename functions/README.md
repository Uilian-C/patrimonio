# Conector do Patrimônio para o Claude

Servidor MCP remoto que deixa o Claude lançar, listar e conferir saldo no Patrimônio
direto no Firestore, sem abrir o site. Roda no próprio Firebase (projeto `patrimonio-uilian`).

## Ações
- `patrimonio_contexto`: contas, cartões, categorias, etiquetas e pessoas.
- `patrimonio_lancar`: confere (`confirmar=false`) e grava (`confirmar=true`) até 30 itens.
- `patrimonio_editar`: edita lançamentos de qualquer origem; em compra parcelada pede `escopo` (`parcela`, `restantes` ou `compra`), como o app.
- `patrimonio_recorrentes`: contas fixas com a próxima ocorrência ainda não lançada.
- `patrimonio_recorrente_editar`: dia, valor, conta ou cartão, categoria, pausar/reativar; mostra as próximas ocorrências antes e depois. Só mexe no lançamento já gerado do mês com `aplicar_no_mes_atual=true`.
- `patrimonio_recorrente_criar`: nova conta fixa.
- `patrimonio_listar`, `patrimonio_saldo`: só leitura, com as mesmas regras do app.
- `patrimonio_desfazer`: apaga só o que o conector lançou (`origem: 'conector'`).

Toda escrita tem dois passos (conferir e gravar), grava tudo ou nada e recusa se o documento mudou no app depois da conferência.
Cada documento gravado leva `conector: { cliente: 'claude' | 'muse', acao, em }`.

## Segurança
- Login Google pela página `conectar.html` (mesmo site do app); só os e-mails de `EMAILS_PERMITIDOS` entram.
- OAuth 2.1 com PKCE; só o Claude (claude.ai/claude.com) e o Muse (agent.meta.ai) podem registrar o retorno.
- Tokens e códigos ficam no Firestore apenas como hash (`_conector_*`). Acesso vale 1 hora e renova por até 90 dias.
- O servidor usa o Admin SDK, que não passa pelas regras do Firestore: por isso confere o e-mail em toda chamada.

## Publicar (Cloud Shell)
```
git clone https://github.com/Uilian-C/patrimonio && cd patrimonio/functions && npm ci && cd ..
npx -y firebase-tools@latest login --no-localhost
npx -y firebase-tools@latest deploy --only functions --project patrimonio-uilian
```
Na primeira vez o deploy pergunta `EMAILS_PERMITIDOS`. O endereço do conector é o `Function URL` mostrado no fim, com `/mcp` no final.

## Testes
`npm test` (Firestore falso em memória, sem rede).
