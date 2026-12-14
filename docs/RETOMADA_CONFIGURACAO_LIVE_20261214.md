# NEXALVO — retomada da configuração LIVE em 14/12/2026

Este registro atualiza o estado das credenciais descrito em RETOMADA_NEXALVO_20261210.md. Não contém valores de credenciais e não altera o código publicado.

## Concluído

- Projeto Supabase de produção: ebhlfghbdfqgrgmtzpti.
- Conta Stripe: acct_1RChJIAxUgIf3rQ1, US / USD, validada por GET de leitura com HTTP 200.
- Chave adicional usada no servidor: NEXALVO LIVE SUPABASE.
- Permissões na própria conta: Accounts Read, Payment Intents Write, Terminal Locations Read, Terminal Readers Write. Nenhuma permissão em connected accounts.
- STRIPE_TERMINAL_LIVE_SECRET_KEY salvo e SHA-256 conferido contra a chave transferida em memória local.
- STRIPE_TERMINAL_LIVE_ACCOUNT_ID, STRIPE_TERMINAL_LIVE_ALLOWED_ORIGINS e STRIPE_TERMINAL_LIVE_ALLOW_CHARGES conferidos por digest contra os valores públicos esperados: conta acima, https://masseli-business-manager.vercel.app e false.
- Destino Stripe LIVE criado: NEXALVO LIVE Supabase, ID we_1UmeLKAxUgIf3rQ1HgLC2dPn, Active, eventos da própria conta.
- Endpoint: https://ebhlfghbdfqgrgmtzpti.supabase.co/functions/v1/terminal-live-webhook.
- Eventos: payment_intent.created, payment_intent.succeeded, payment_intent.payment_failed e payment_intent.canceled.
- Payload Snapshot, versão 2026-11-18.endive, disponível no seletor do Dashboard. O adaptador consultado usa 2026-10-28.endive; nenhuma versão de código foi alterada nesta configuração.
- Signing secret do próprio destino LIVE salvo em STRIPE_TERMINAL_LIVE_WEBHOOK_SECRET, com digest conferido.
- Verificação específica da nova configuração: requisição com assinatura válida e sem operation_id retornou HTTP 200 / received=true às 18:52:52 UTC. O handler descarta esse evento antes de acessar dados de operação; não foi criado pagamento nem reserva.
- Essa verificação comprova assinatura e resposta do endpoint. Uma entrega real originada pela Stripe e o fluxo integrado de venda não foram observados nesta etapa.
- O segredo revelado foi ocultado ao fechar os detalhes do destino. Nenhum valor secreto foi incluído nos recibos ou neste registro.

## Estado ao encerrar

Às 18:55 UTC, o digest de STRIPE_TERMINAL_LIVE_ALLOW_CHARGES confirmou false. Consulta somente de leitura retornou:
- Escopos LIVE habilitados: 0.
- Vínculos LIVE habilitados: 0.
- Tentativas: 0.
- Autorizações de venda: 0.
- Eventos persistidos no módulo LIVE: 0.

A configuração publicada previamente mantém VITE_STRIPE_TERMINAL_ENABLED=false; não houve nova publicação do frontend nesta etapa. A versão do webhook consultada foi v7, verify_jwt=false, com validação HMAC no próprio handler. Não reinstalar a versão v1 dos arquivos históricos.

O leitor, pareamento e modo standalone não foram alterados. As chaves anteriores foram preservadas. A primeira chave adicional NEXALVO LIVE teve o valor completo indisponível ao retomar; sua duplicata restrita NEXALVO LIVE SUPABASE é a usada no Supabase. Nenhuma chave foi expirada ou rotacionada automaticamente.

## Próximo passo

1. Não repetir as suítes e ensaios já aceitos.
2. Preparar por leitura o escopo do piloto integrado: empresa/unidade reais, conta Stripe, location, Reader ID e série atuais. IDs informados anteriormente não substituem a consulta atual.
3. Manter criação de cobrança bloqueada até definir valor, cartão e tratamento de cancelamento/estorno do piloto. Configurar credenciais não autoriza ativar escopos, vínculos, flag ou realizar compra real.
4. Ainda faltam o piloto integrado, confirmação de entrega da Stripe no fluxo real, tratamento de refund e revisão dos limites comerciais; a configuração de credenciais não conclui esses critérios.
5. A matriz geral do app também mantém critérios de finanças/estoque, produtos, permissões, relatórios/impressão e restauração. Não declarar app 100% concluído nem alterar a contagem de aceites sem consultar a matriz.
6. O backup de 10/12 precede o novo Sales e a instalação LIVE. Este checkpoint de documentação não é um novo backup de banco ou Secrets.

## Evidências locais

C:/Users/lucas/Documents/Codex/2026-11-02/co/outputs/nexalvo-stripe-live-key-20261214/QA_STRIPE_LIVE_KEY_20261214_34

- latest-status.json: recibo histórico da chave às 18:40 UTC; sua indicação de ausência de webhook foi superada pelo recibo posterior.
- webhook-receipt.json: configuração e verificação do webhook às 18:52 UTC.
- final-posture-ui.json: bloqueio false reconfirmado e detalhes do segredo fechados às 18:55 UTC.
- final-status.json: consolidação desta etapa.

Não solicitar ou incluir chave, signing secret, senha ou token no chat, em arquivos de documentação ou commits. Não habilitar pagamentos nem alterar o leitor como efeito de retomada.
