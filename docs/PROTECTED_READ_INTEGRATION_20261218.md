# Leituras protegidas — validação concluída no TEST em 2026-12-18

A tela corrigida usa seis funções estáveis de leitura já existentes no TEST para consultar equipe, estoque, movimentações, itens de compras, itens de vendas e perdas, preservando filtros e mascaramento por perfil. Erros de permissão não fazem fallback para as tabelas; respostas inválidas ficam visíveis. Não houve GRANT SELECT de tabela ou alteração de RLS.

Validação: dez verificações novas de integração e build aprovados. Os contratos SQL e as colunas das seis tabelas foram comparados entre TEST e produção. Os corpos de funções já aceitos no TEST foram reutilizados, sem repetir as suítes históricas de permissões. Checkout, estorno e os componentes de fidelidade não foram alterados.

A jornada TEST do pedido #1256 passou: uma venda fictícia de US$11,25 em Cash, um crédito de 11 pontos, saldo 11 exibido em Customers, um cancelamento e uma reversão de 11 pontos. Saldo final do cliente e do caixa: zero. Caixa existente preservado aberto, zero movimentações de estoque, nenhuma cobrança Stripe. A tela corrigida carregou sem o banner de falha de leitura.

A jornada de foto/produto também passou e terminou com o produto fictício inativo e sem objetos privados residuais. O pedido histórico de produção #1008 teve 11 pontos revertidos pela sessão autenticada, preservando integralmente os registros de venda, caixa e estoque.

## Limite de publicação

A migração de produção NÃO foi aplicada. A revisão automática rejeitou criar seis funções SECURITY DEFINER e seus grants EXECUTE sem autorização específica para essa mudança de fronteira de segurança. O PR continua em draft. São funções de leitura com search_path vazio, filtros por empresa/perfil e execução apenas por authenticated/service_role; PUBLIC/anon não recebem execução. Não há alteração de grants de tabela ou políticas RLS.

Produção permanece no release 1aa745b, com a configuração comercial da Main Location preservada. Após autorização explícita: aplicar a migração, conferir corpos/grants, alinhar a versão local, promover o PR e publicar a aplicação. A validação TEST já concluída deve ser reaproveitada.
