# Leituras protegidas — integração preparada em 2026-12-18

A prévia TEST recebeu erros 403 ao consultar employees, inventory_stock, purchase_order_items e sale_items com select=*. O banco TEST protege colunas de salário/custo e já oferece seis funções estáveis de leitura. A tela atual ainda consultava as tabelas diretamente.

A integração encaminha somente a leitura dessas seis coleções para as funções existentes, preservando filtros e transporte GET. Erros 403 permanecem visíveis; não há fallback para leitura direta. Uma resposta inválida não é tratada como coleção vazia. Os componentes de venda, estorno e fidelidade permanecem idênticos à versão 1aa745b.

Dez verificações novas de integração e build aprovados. Os contratos SQL e schemas foram comparados entre TEST e produção; as funções SQL reutilizam os corpos já existentes e aceitos no TEST. Nenhuma suíte histórica de permissões foi reexecutada. Não houve GRANT SELECT de tabela nem alteração de RLS.

A migração de produção está preparada, mas NÃO foi aplicada. A revisão automática rejeitou a criação persistente das funções SECURITY DEFINER e a alteração dos grants EXECUTE por exigir autorização específica para essa fronteira de segurança. O PR deve permanecer em draft até autorização e aplicação verificada do backend.

O pedido fictício TEST #1256, id e7b68b2e-b8d1-4627-ba96-75d2e497623a, foi criado uma única vez por US$11,25 em Cash, creditando 11 pontos ao QA CUSTOMER SALES. O cancelamento deste mesmo pedido está pendente de carregar a listagem pela leitura protegida. Nenhuma cobrança Stripe foi feita. A produção continua no release 1aa745b, com Main Location e limite comercial de US$500 preservados.

A jornada de foto/produto terminou com cadastro fictício inativo, nenhum objeto privado residual e nenhum item de venda. O pedido histórico de produção #1008 teve 11 pontos revertidos pela sessão autenticada; os registros de venda, caixa e estoque permaneceram idênticos.
