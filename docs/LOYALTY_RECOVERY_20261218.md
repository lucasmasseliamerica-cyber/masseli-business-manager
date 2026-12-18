# Conferência de fidelidade e produtos — 2026-12-18

Vendas já canceladas com cliente cadastrado permitem conferir a reversão de pontos, para perfis com reverseSales. O botão reutiliza o ramo idempotente de cancelamento já confirmado: ele não solicita outra reversão de venda, caixa ou estoque. Vendas do Stripe Terminal preservam seu fluxo de estorno existente.

A função de reversão agora exige que a venda esteja cancelada. Mantém permissões, bloqueio por venda/cliente, isolamento da empresa e índices de idempotência. A regra foi verificada com crédito, concorrência, uso/devolução de recompensa e rejeição de chamada antes do cancelamento.

Validação: 7 verificações novas em PostgreSQL 17.11 isolado, 4 verificações novas do caminho de recuperação e build de produção aprovados. Suítes históricas aceitas não foram reexecutadas. Checkout de Sales e Stripe mantêm o mesmo código.

Produtos/fotos: envio privado, reabertura, edição, imagem no catálogo atual de Sales e desativação foram conferidos pela interface. O produto fictício ficou inativo, sua imagem foi removida e não possui itens de venda. Nenhuma venda, cobrança ou estorno foi criado nessa jornada.

A migração de fidelidade foi aplicada com verificação do código anterior e preservação dos grants. A conferência operacional do pedido histórico #1008 será registrada no recibo de execução após a publicação; antes dela, há 11 pontos ganhos sem reversão.

Conferência operacional encerrada: pedido de produção #1008 teve exatamente 11 pontos revertidos e nenhum novo lançamento de caixa/estoque. Pedido TEST #1256 creditou 11 pontos e os reverteu após cancelamento, com saldos finais zero. A publicação das leituras protegidas está pendente de autorização específica no PR #8.
