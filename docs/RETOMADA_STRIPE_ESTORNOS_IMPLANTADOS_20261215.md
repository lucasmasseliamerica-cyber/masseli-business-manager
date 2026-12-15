> Atualização posterior: o piloto real de US$ 1 e seu estorno foram concluídos. Consulte [a continuação atual](NEXALVO_CONTINUACAO_20261215.md). O texto abaixo registra o estado anterior ao piloto.

# Retomada — Stripe integrada instalada em 15/12/2026

A implementação de estorno integral foi instalada em produção com criação de cobranças e estornos desabilitada. O piloto real integrado ainda não foi executado. Este registro atualiza os estados anteriores de configuração; nenhuma suíte física/TEST já aceita foi repetida.

## Versão e implantação

- Site oficial: https://masseli-business-manager.vercel.app
- Implementação: PR #4, commit e3da20e6c930f29185e95e56f912cd2850abe533; merge em main 6ceaf5a2940aa7d51c9a8bc0e5902dde7c7f0414.
- Frontend READY: dpl_2N6HV5sFXScsG523Pow3xcSBrxeP, publicado no domínio oficial.
- Supabase de produção: ebhlfghbdfqgrgmtzpti.
- terminal-live-payment v9 ACTIVE, verify_jwt=true.
- terminal-live-webhook v9 ACTIVE, verify_jwt=false e assinatura HMAC obrigatória.
- Ambos os bundles implantados foram comparados integralmente com os arquivos revisados.
- Migração aplicada: terminal_live_full_refunds, versão efetivamente atribuída pelo Supabase 20261214234858. O arquivo gerado inicialmente pelo CLI tinha a versão 20261214224501; o arquivo foi renomeado para a versão aplicada, sem alterar o SQL. Não aplicar novamente.
- As cinco novas RPCs são exclusivas de service_role. As duas tabelas privadas têm RLS e nenhuma execução das RPCs é permitida a anon/authenticated.

## Configuração conferida

| Controle | Estado |
| --- | --- |
| STRIPE_TERMINAL_LIVE_ALLOW_CHARGES | false, digest conferido |
| STRIPE_TERMINAL_LIVE_ALLOW_REFUNDS | false, digest conferido |
| STRIPE_TERMINAL_LIVE_MAX_AMOUNT_MINOR | 200, digest conferido |
| VITE_STRIPE_TERMINAL_ENABLED | false, confirmado também no bundle publicado |
| VITE_STRIPE_TERMINAL_REFUNDS_ENABLED | false, confirmado também no bundle publicado |
| Teto comercial aprovado | US$ 500, preparado no código/esquema; piloto operacional continua em US$ 2 |
| Estorno nesta versão | Integral, devolvendo todos os itens ao estoque |

A chave existente NEXALVO LIVE SUPABASE passou de quatro para cinco permissões: Accounts Read, Payment Intents Write, Terminal Locations Read, Terminal Readers Write e Charges and Refunds Write. A interface atual da Stripe agrupa Charges and Refunds em uma única permissão. A seleção foi feita somente em In your account; a reabertura da chave confirmou 2 read, 3 write e 0 permissões para contas conectadas. Nenhuma chave foi criada, revelada, rotacionada ou expirada nesta etapa.

O destino LIVE existente we_1UmeLKAxUgIf3rQ1HgLC2dPn, NEXALVO LIVE Supabase, segue Active, Snapshot, versão 2026-11-18.endive e na mesma URL. Foram preservados os quatro eventos payment_intent.created, payment_intent.succeeded, payment_intent.payment_failed e payment_intent.canceled, acrescentando refund.created, refund.updated e refund.failed. O Dashboard confirmou sete eventos após salvar. O signing secret não foi revelado nem alterado.

A última consulta retornou zero escopos, vínculos, tentativas e estornos integrados. O leitor e o modo standalone não foram modificados.

## Evidência e limites de aceitação

- 16 cenários financeiros novos em PostgreSQL isolado, 13 testes unitários e 7 cenários de navegador sintético: todos passaram.
- Build de produção concluído. A conferência após implantação confirmou HTTP 200 no site, CORS 204 e rejeição de webhook sem assinatura válida com HTTP 400.
- As duas flags de criação estão bloqueadas no JavaScript efetivamente publicado; a configuração usa o projeto correto e chave pública sb_publishable.
- Não houve login de produção, cobrança, estorno, lançamento de estoque ou pagamento real nesta etapa.
- O checkout anterior, com 14 caminhos modificados, foi preservado.
- Os avisos de segurança do Supabase permaneceram iguais aos anteriores: 35 funções comerciais existentes e proteção contra senhas vazadas ainda pendente. Nenhuma das cinco RPCs novas foi acrescentada a esses avisos. As duas novas informações de RLS sem políticas correspondem às tabelas privadas sem acesso de clientes.
- O backup USB de 10/12 não foi atualizado por esta etapa e não inclui os Secrets gerenciados.
- A matriz de aceitação geral do aplicativo não foi encerrada por estes testes.

## Próximo piloto proposto — requer autorização específica

A consulta de produção encontrou apenas dois produtos ativos:
- saco acai, US$ 5, sem linhas de receita.
- test acai 12, US$ 11, receita de 0,3500 de test acai bucket por unidade.

Na Main Location, o ingrediente consta com estoque zero. Na unidade test location, consta com 0,350, suficiente para uma unidade do segundo produto. Não foram criados produtos, ajustados saldos ou movimentadas mercadorias para contornar essa situação.

Uma proposta executável, sujeita à aprovação do proprietário, é usar test location, uma unidade de test acai 12, desconto explícito de US$ 10 e total de US$ 1. A venda usaria o cartão do proprietário na V660p e seria seguida de estorno integral de US$ 1 pelo NEXALVO, sem consumo de mercadoria. O estoque registrado passaria de 0,350 para zero e retornaria a 0,350 após confirmação da Stripe. A tarifa de processamento pode permanecer. Não elevar o limite do piloto para acomodar o preço cheio.

Leitor LIVE preservado: tmr_GxN19gtfZq6qgI, série 713-201-437, location Stripe tml_GKxSFw7f4cxsmO. A consulta do Dashboard nesta etapa mostrou Offline e último contato em 13/12; o operador deve ligá-lo somente quando o piloto for combinado. Não gerar novo pareamento, não mudar para TEST e não interromper o standalone antecipadamente.

Antes de realizar a proposta: obter autorização expressa para unidade, produto, desconto e valores; confirmar o leitor disponível; verificar sessão/permissões do proprietário e vínculo correspondente; liberar temporariamente o escopo do piloto. Senhas e credenciais entram somente na interface/local mascarado, nunca no chat.

Faltam para encerrar a Stripe integrada: executar esse piloto (ou outro escopo expressamente aprovado), confirmar a entrega real dos eventos, validar venda/caixa/estoque após estorno e aceitar a liberação operacional do limite comercial. As demais frentes do app continuam no relatório de pendências anterior.
