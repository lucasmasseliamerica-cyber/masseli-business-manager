# Concorrência local de estoque e revisão de continuidade — caso47

O contrato de quatro funções de estoque foi capturado por leitura da produção e comparado ao TEST. As definições são idênticas nos dois projetos. Nenhuma função remota foi executada para movimentar estoque, nenhum SQL remoto foi alterado e o seed C2 consumido não foi reaberto.

## Oito provas novas no PostgreSQL17 local

- As funções reais compilam com as escalas numéricas capturadas; o helper interno de movimentos permanece privado para o papel authenticated.
- Duas perdas concorrentes de 0,039 sobre saldo0,053 deixam uma perda, um movimento e saldo0,014.
- Transferência e perda disputando a mesma origem mantêm o estoque total e rejeitam a perda baseada em saldo desatualizado.
- Transferências concorrentes em sentidos opostos terminam sem deadlock e conservam saldo e pares vinculados.
- Contagem absoluta aguardando transferência calcula o delta a partir do saldo atualizado sob lock.
- Transferência sem saldo desfaz inclusive a criação da posição de destino.
- Falha injetada somente no cluster local durante TRANSFER_IN desfaz saldos, custo médio e movimento de saída.
- Papel local sem permissão, destino de outra empresa e chamada direta ao helper interno não alteram a fixture.

As identidades e os papéis são simulados apenas no PostgreSQL local, com esquema compatível reduzido. Isso verifica os contratos e a concorrência das funções capturadas; não certifica Supabase Auth, todas as políticas RLS ou duas sessões reais de operadores. A aceitação autenticada permanece pendente. Nenhum teste C1 aceito, tentativa C2 ou fluxo financeiro remoto foi repetido.

O harness está em qa/stock-concurrency.local.mjs. NEXALVO_PG_BIN deve apontar para PostgreSQL17 local; NEXALVO_STOCK_QA_OUTPUT pode escolher um diretório novo de saída. O código recusa cluster existente, usa loopback e encerra somente o cluster criado por ele. Fixtures contêm definições e metadados do esquema, sem dados de clientes ou credenciais.

## Continuidade dos demais blocos

- Caixa: PR14 publicou correção de cálculo e guard de respostas;29 provas novas passaram, sem novas operações financeiras reais. Os aceites históricos continuam válidos.
- Equipe/acesso: a auditoria histórica de permissões de12/10 foi reaproveitada. Aceite de Manager/Employee por credenciais, convites, recuperação de senha e revogação de sessões ainda precisam de cobertura própria. Não foram criados usuários, enviadas mensagens ou alterados acessos nesta revisão.
- Unidades/configurações e relatórios: a comparação com o commit QA c87125e09616f5166a33dbdf4de81221ef3e3716 mostrou que várias correções já validadas não chegaram à main: validação de configurações, fuso configurado, cálculo de receita/cliente e recibos. Essa diferença deve ser tratada por port seletivo e checks novos de integração, sem replay das suítes aceitas.
- Impressão: o usuário confirmou que não possui impressora física. Somente PDF/geração de documentos pode avançar autonomamente; a saída em papel continua pendente.
- Recuperação: o pendrive estava ausente na revisão; o usuário informou que pode conectá-lo. O backup aceito de10/12 deve ser preservado. Restauração integral e atualização de backup/configurações não estão aceitas.

Evidências: docs/evidence/stock-concurrency-20261220.json e source-parity-20261220.json. A revisão não declara o app100% concluído.
