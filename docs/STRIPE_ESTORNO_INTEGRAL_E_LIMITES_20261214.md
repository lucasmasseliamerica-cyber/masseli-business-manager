# Stripe integrada: estorno integral e limite comercial

Decisões do proprietário: estorno integral, com todos os itens devolvidos ao estoque, e teto comercial de US$ 500 por venda. O piloto permanece em US$ 2 até sua validação controlada.

## Comportamento

- Uma venda Stripe Terminal só é revertida após consulta autenticada à Stripe confirmar o estorno integral do pagamento original.
- Venda, quantidades originais do estoque, caixa e fidelidade são revertidos na mesma transação PostgreSQL. Uma falha desfaz todos esses lançamentos locais.
- A reserva durável antecede o pedido à Stripe. Resposta perdida, duplo clique, outra guia e webhooks repetidos levam a consultas de reconciliação; o sistema não repete automaticamente a escrita financeira.
- Um estorno parcial ou externo impede um novo estorno integral pelo NEXALVO e exige conferência.
- Uma venda já estornada não volta a aparecer como pagamento aprovado quando uma guia antiga é reaberta. Um estorno pendente aparece como em verificação.
- O comprovante de estorno contém valor, pedido, referência e data confirmados. Reimprimir não movimenta dinheiro.
- Somente usuários ativos da empresa com as permissões existentes de venda e reversão podem iniciar/reconciliar. Outro proprietário autorizado pode concluir a contabilização se o iniciador perder acesso.
- Reversões comuns de vendas sem Stripe Terminal continuam usando o fluxo existente.

## Limites e bloqueios de publicação

O esquema suporta 50 a 50000 centavos, sem habilitar vínculos ou modificar limites existentes. A configuração do servidor e o vínculo da loja aplicam o menor limite.

| Configuração | Valor nesta publicação |
| --- | --- |
| STRIPE_TERMINAL_LIVE_ALLOW_CHARGES | false, preservado |
| STRIPE_TERMINAL_LIVE_ALLOW_REFUNDS | false por padrão; ativar apenas na etapa controlada |
| STRIPE_TERMINAL_LIVE_MAX_AMOUNT_MINOR | 200 por padrão |
| VITE_STRIPE_TERMINAL_ENABLED | false, preservado |
| VITE_STRIPE_TERMINAL_REFUNDS_ENABLED | false por padrão |

Um limite do servidor inválido bloqueia novas cobranças, preservando a leitura/cancelamento/reconciliação de operações existentes. O teto aprovado de US$ 500 está preparado; sua liberação operacional depende do encerramento do piloto.

## Origem e migração

Base do frontend: main, commit d417b273bf986890330cb0780a9616edd4c59132. O backend LIVE já estava implantado no Supabase, versão 8, mas não estava versionado em main. Esta alteração importa essa base e acrescenta os módulos de limite/estorno. Os hashes da base implantada estão em [evidence/stripe-integrated-refunds-20261214.json](evidence/stripe-integrated-refunds-20261214.json).

Aplicar somente a migração 20261214234858_terminal_live_full_refunds.sql ao projeto de produção. Ela verifica as assinaturas/definições existentes antes de alterar o esquema, cria duas tabelas privadas com RLS e cinco RPCs exclusivos de service_role. Não executar db push para reproduzir o histórico antigo, nem executar as fixtures de QA em produção.

As funções payment e webhook compartilham o mesmo código. Preservar verify_jwt=true em terminal-live-payment e verify_jwt=false em terminal-live-webhook; o webhook autentica a assinatura HMAC da Stripe.

## Validação desta alteração

- 16 cenários financeiros em PostgreSQL 17 isolado, inclusive concorrência, rollback do caixa/estoque/pontos, autorização, perda de resposta e limite de US$ 500.
- 13 testes unitários de cliente, limites e comprovante.
- 7 cenários de navegador com os controles reais e transportes sintéticos: inglês/português, falha de resposta, recursos desabilitados, permissão, encerramento sem pagamento e reimpressão.
- Build de produção concluído.
- Zero chamadas a transporte real de pagamento, nenhum login de produção e nenhuma repetição das suítes físicas/TEST já aceitas.
- Nenhuma credencial nas evidências. O checkout original com 14 caminhos modificados foi preservado.
- O tamanho do bundle continua gerando o aviso anterior do Vite; não foram adicionadas dependências.

Os testes novos validam o código. Não substituem uma compra e um estorno reais pela integração nem encerram as demais pendências do aplicativo.

## Estado de implantação e próximos passos

A implantação e a configuração foram concluídas em 15/12. A chave existente recebeu Charges and Refunds Write somente na própria conta; as quatro permissões anteriores e zero permissões em contas conectadas foram preservadas. O destino LIVE ativo agora escuta os quatro eventos de PaymentIntent e refund.created, refund.updated e refund.failed.

Servidor e frontend mantêm criação de cobranças e estornos desabilitada. O limite explícito do servidor é de 200 centavos, com digest conferido. Nenhum escopo, vínculo ou pagamento integrado foi habilitado/criado.

A migração foi renomeada para 20261214234858, versão atribuída pelo Supabase ao aplicá-la, sem alteração do SQL; não reaplicar. O relatório de testes anterior conserva os caminhos do commit testado. A correspondência com a implantação está em [evidence/stripe-integrated-release-20261215.json](evidence/stripe-integrated-release-20261215.json).

Ainda faltam autorização e execução de um piloto integrado real, confirmação da entrega dos eventos, conferência do estorno e liberação do teto comercial. A unidade principal está sem estoque no produto com receita; existe uma proposta de US$ 1 na unidade test location, detalhada em [RETOMADA_STRIPE_ESTORNOS_IMPLANTADOS_20261215.md](RETOMADA_STRIPE_ESTORNOS_IMPLANTADOS_20261215.md). Não criar estoque nem aumentar o limite para forçar o ensaio.

## Recuperação

Se uma escrita ficar sem confirmação, consultar Verificar estorno. Não apagar a reserva nem gerar outro estorno manual. Se a Stripe confirmou e a contabilização falhou, resolver a causa e consultar novamente; o mesmo estorno será finalizado sem novo pedido financeiro. Um estorno não pode ser desfeito pela aplicação.

Para suspender novas operações, desabilitar as flags de criação. Preservar as funções de leitura, os webhooks e os registros existentes para reconciliação. Não remover tabelas ou restaurar um banco antigo depois de haver movimentação financeira.
