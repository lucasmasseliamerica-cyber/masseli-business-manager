# Auditoria e respostas de transferência — caso 45

A interface publicada não preservava a auditoria de transferência nem o bloqueio de resultado incerto do C1 aceito. Esta entrega restaura o fluxo de InventoryTransferModal e o retorno booleano de logAudit a partir do commit histórico c87125e09616f5166a33dbdf4de81221ef3e3716. A quantidade usa o parser de estoque já publicado no caso 44, com até três casas; valores monetários permanecem separados.

O componente recebe usuário e persistência da auditoria. Após uma transferência confirmada, grava Stock Transferred uma vez. Se o estoque foi gravado mas a atualização visual falhou, ainda tenta a auditoria e informa a falha de atualização. Se somente a auditoria não puder ser confirmada, fecha com aviso específico de estoque já transferido, sem reenviar estoque.

fn_transfer_inventory agora participa do guard de respostas de estoque. O recibo é uma única linha TRANSFER_OUT com empresa, item, local de origem, quantidade negativa e custos compatíveis. Rede interrompida, HTTP 408/5xx, JSON incompleto ou recibo divergente permanecem desconhecidos e bloqueiam outro envio na sessão, inclusive ao reabrir o modal. Não há retry automático, compensação presumida ou promessa de idempotência durável após recarregar: é necessário conferir saldo e histórico.

## Contratos e compatibilidade

A leitura dos catálogos TEST e produção confirmou fn_transfer_inventory idêntica, MD5 220be0af82a92406b8f141ab3cb279d7, mesmo contrato e ACL. A função mantém os locks ordenados, a verificação de saldo e os dois movimentos vinculados na mesma transação; retorna a saída.

fn_write_audit tem os mesmos argumentos e retorno audit_logs, porém as definições diferem. TEST usa o prefixo Client: e hardening adicional; produção conserva a definição legada sem prefixo. O novo validador aceita apenas os dois eventos observados, exigindo ID e correspondência de empresa, usuário e detalhes. Isso não significa paridade do hardening de auditoria. A revisão do backend de auditoria continua no bloco de equipe/acesso.

Nenhum SQL, função, grant, política, segredo ou vínculo Stripe foi alterado.

## Validação

- O ciclo C1 real já aceito (18/18, 8/8 gates) foi reaproveitado; contagem, transferência e reversão históricas não foram reexecutadas.
- Oito verificações novas de módulo passaram, sem rede.
- Treze cenários novos em Chromium passaram com os componentes, transporte e hooks reais, usando HTTP sintético local. Cobrem os dois formatos de auditoria, respostas perdidas/incompletas/divergentes, falha de atualização do estoque, auditoria não confirmada e validações locais.
- As 191 funções fora do alvo conservaram o código da main base 3d0d9e4b1adb063ce35e5aeb7bb8ee7489c9a2c3. logAudit é idêntica à função histórica capturada. Nenhuma dependência foi adicionada.
- git diff --check e npm run build concluídos. Permanece o aviso existente de bundle maior que 500 kB.
- Zero transferência real, operação financeira, cobrança, nova autenticação ou repetição de C1/C2 nesta execução. A primeira tentativa do novo harness local usou uma quantidade textual sem zero inicial; o harness foi corrigido para 0.019, sem alteração do parser nem envio de negócio.

Evidências em docs/evidence/transfer-module-20261219.json, transfer-browser-20261219.json e transfer-contracts-20261219.json. Os checks portáveis estão em qa/transfer-integrity.test.mjs e qa/transfer-integrity.browser.mjs.

Próximos pontos do bloco financeiro/estoque: concorrência autenticada entre operadores com saldo insuficiente, cobertura restante de caixa e recuperação durável de operações de estoque. Os blocos 4–7 da lista geral continuam pendentes. Esta entrega não representa conclusão de 100% do aplicativo.
