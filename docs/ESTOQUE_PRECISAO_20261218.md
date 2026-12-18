# Precisão do estoque — caso41, 18/12/2026

Produção ainda permite um movimento com mais de três casas decimais, mas arredonda o saldo para três. O guard já validado no TEST rejeita a quantidade não representável antes de alterar saldo ou histórico; não arredonda silenciosamente o movimento.

A migração reutiliza exatamente a função TEST MD5 27bb16e1ab20acc78ef5bb2f25eb9c04 / SHA256 ced70a81653844beb6d6306f26d7741c229b4336a12a068cad33782da6cfd6fa. O catálogo de produção confirmou o baseline legado b5ac605f98d630ec318651bfb70eda63 e execução interna apenas postgres/service_role. A migração aborta em caso de drift e confere OID/ACL/proprietário; não altera grants, tabelas ou registros. Limites: lock_timeout5s, statement_timeout30s e transação única.

Foram reaproveitados os testes históricos aceitos desse corpo e conferidos os fingerprints, sem reexecutar vendas, estornos, C1, C2, compras ou caixa. A leitura atual confirmou zero saldos/movimentos fora de três casas e zero itens de venda com receita e quantidade de produto fracionada. Vendas futuras cuja multiplicação de receita por quantidade exceda três casas serão rejeitadas atomicamente; a produção não ganha arredondamento ou truncamento implícito.

Auditoria dos registros atuais: 12 controles somente leitura, zero achados; 52 lançamentos financeiros, 9 caixas fechados, 61 movimentos, 3 transferências de saída e 5 perdas. Não equivale a homologar novos cenários de concorrência, despesas ou C2.

Estado: migração 20261218234154 aplicada e conferida na produção. OID, proprietário, ACL e bytes completos dos 9 saldos, 61 movimentos e 5 perdas permaneceram idênticos. A leitura da tela Vendas no endereço oficial confirmou sessão autenticada, carregamento e ausência de banner de erro. PR #9 registra esta implantação SQL. Interface, Stripe comercial Main Location/US$500 e os testes já aceitos preservados. Não é necessário novo build para esta alteração exclusivamente SQL/documental.
