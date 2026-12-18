# Leituras protegidas — produção aplicada em 2026-12-18

Sales, Inventory, Purchases e Employees usam seis funções de leitura com filtros por empresa/perfil e mascaramento de salário/custo. Os filtros GET são preservados; erros e respostas inválidas permanecem visíveis, sem fallback para as tabelas.

Após autorização explícita do usuário, a migração 20261218150630_protected_collection_read_functions foi aplicada e conferida: seis funções STABLE SECURITY DEFINER, search_path vazio e EXECUTE apenas para authenticated/service_role e o proprietário. PUBLIC e anon não executam. Corpos conferidos com o SQL versionado. Grants de tabela, colunas e políticas RLS permaneceram idênticos antes/depois.

A primeira tentativa foi revertida integralmente porque businesses.platform_status só existe no TEST. A leitura de funcionários agora usa o helper current_business_id() de cada ambiente, além do usuário ativo, preservando a elegibilidade existente. Oito verificações novas em PostgreSQL isolado passaram: compatibilidade com produção, escopo de empresa, perfil próprio, subordinados, permissões explícitas, usuário inativo, execução restrita e equivalência com o bloqueio de empresa suspensa no TEST. As outras cinco funções mantêm exatamente os corpos aceitos do TEST.

Dez verificações anteriores de integração e build foram reaproveitados. Nenhuma venda, cancelamento ou suíte histórica foi repetida. Checkout, estorno e os componentes de fidelidade permanecem idênticos à validação aceita.

A jornada TEST #1256 terminou com uma venda fictícia US$11,25 Cash, crédito/reversão de 11 pontos, saldo final zero, caixa existente aberto com líquido zero e nenhuma movimentação de estoque. A foto passou por upload/reabertura/edição/exibição no PDV; o cadastro fictício ficou inativo sem objetos residuais. A recuperação histórica #1008 reverteu 11 pontos sem alterar venda/caixa/estoque.

O advisor identifica as seis funções por serem SECURITY DEFINER executáveis por usuários autenticados. Esse acesso é intencional e foi conferido contra os filtros e grants acima: https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable . A revisão mais ampla de perfis e grants legados permanece no bloco Equipe e acesso.

Publicação da interface: PR #8, usando a mesma validação TEST aceita. Main Location e limite Stripe de US$500 preservados. Próximo bloco: Financeiro e estoque, aproveitando as evidências já aceitas.
