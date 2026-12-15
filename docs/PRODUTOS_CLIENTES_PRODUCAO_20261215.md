# Produtos e clientes — atualização de produção 2026-12-15

Fotos privadas JPEG/PNG/WebP até 5 MB, referências persistentes no catálogo e no PDV. Validação de preço, receita e contatos integrada à versão atual do Sales azul e branco.

O banco impede nomes/SKUs repetidos entre produtos ativos da mesma empresa; históricos inativos são preservados. Contatos de clientes arquivados continuam reservados pelos índices existentes. A interface mostra o motivo quando outra sessão salva primeiro.

Validação: 9 verificações novas em PostgreSQL 17.11 isolado, 7 verificações novas de interface/erros e build de produção aprovados. Nenhuma suíte histórica aceita foi reexecutada. Os componentes de venda/estorno permanecem idênticos ao commit LIVE aceito. As duas migrações foram aplicadas e conferidas; nenhum novo alerta de segurança.

Pendente no bloco 2: jornada operacional de produto/foto no PDV atual e crédito/reversão de fidelidade por venda. As evidências anteriores de clientes e Storage são reaproveitadas; esta publicação não declara o bloco completo.

Stripe comercial preservada na Main Location, teto de US$ 500 por venda, com cobrança e estorno habilitados. Nenhuma cobrança ou estorno foi executado nesta atualização.
