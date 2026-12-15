# Stripe comercial — Main Location ativa

Caso QA_STRIPE_COMMERCIAL_MAIN_20261215_38. Escolha do proprietário: “ok, operaremos na main location”. O teto de US$ 500 por venda já havia sido aprovado.

O vínculo existente da V660p LIVE foi direcionado à Main Location do NEXALVO e habilitado. A location Stripe, o Reader ID, a série, o firmware, o cadastro e a configuração standalone foram preservados. A restrição de um vínculo por leitor foi respeitada; não foi criado um segundo vínculo na unidade de teste.

Servidor e vínculo aplicam 50000 centavos. ALLOW_CHARGES e ALLOW_REFUNDS estão true; os três digests foram conferidos às 11:33:30 UTC de 15/12. As duas flags do frontend estão true. Deployment dpl_CCZbziTqNw1ahrpKLuBvkFvjgRS5 READY, domínio masseli-business-manager.vercel.app, código 18fc40270fee477ff103bb31cca79b99fd40c6aa.

## Conferência sem nova transação

- Foi selecionada Main Location no formulário vazio de Sales, sem adicionar produto nem clicar em cobrança.
- A Stripe atualizada mostra o leitor Offline; o NEXALVO mostra Desconectado e bloqueia cobrança. O formulário de inspeção vazio foi fechado.
- Permanecem exatamente um pagamento e um estorno integrados, ambos do piloto já aceito, sem pendências. Os registros históricos mantêm a unidade original test location.
- A Main Location não tem posição cadastrada do insumo test acai bucket; disponível efetivo zero. Nenhum saldo foi criado, transferido ou ajustado. A proteção contra estoque negativo permanece.
- USD, America/New_York e impostos da empresa foram preservados.

Esta configuração deve permanecer ativa para a operação comercial autorizada. O bloqueio temporário restaurado no fim do caso36 é histórico e não deve ser reaplicado automaticamente depois deste caso38. Para suspender operação, desabilitar explicitamente o vínculo/controles sem excluir histórico.

O piloto de US$ 1 com estorno não deve ser repetido. Prosseguir com o bloco2 de produtos e clientes. O candidato c2ff7aa290275c8600642191774d3dfb12d7cbaa permanece local e não publicado; sua preparação não instalou o bucket privado em produção.

Recibo completo: COMMERCIAL_CONFIGURATION_ACTIVE.json na pasta local do caso38 e cópia em docs/evidence/stripe-commercial-main-20261215.json no checkout de continuação.
