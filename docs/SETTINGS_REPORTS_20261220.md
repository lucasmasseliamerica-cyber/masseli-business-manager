# Configurações, relatórios e recibos — caso48

A main não aplicava a moeda salva ao formatador e ainda usava o fuso do navegador em datas de negócio. Também faltavam correções de receita, clientes e acesso financeiro já existentes no commit QA c87125e09616f5166a33dbdf4de81221ef3e3716. O port seletivo restaura25 declarações desse commit, sem executar as suítes antigas.

Configurações agora validam nome, moeda, imposto, fuso e listas antes da primeira escrita. A tela expõe o fuso; o carregamento aplica moeda/fuso à exibição. A identificação da conta mantém o comportamento atual, sem trazer recursos de administração de plataforma. Persistência de listas continua com o contrato existente; esta entrega não promete uma transação única para todas as configurações.

Relatórios separam imposto arrecadado da receita líquida, distribuem descontos na receita de produtos/canais e limitam estatísticas do cliente ao período selecionado. Durações inválidas ou negativas não entram nas médias operacionais. Os painéis e exports financeiros exigem viewFinancials. A adaptação nova de getSalesAnalytics também reconcilia linhas antigas sem subtotal usando total menos imposto e desconto. Datas civis sem horário são comparadas como datas; intervalos do negócio usam o fuso configurado.

Recibos de pedidos cancelados mostram reversão; o recibo de pagamento registra o lançamento sem afirmar aprovação automática. A descrição do operador não substitui o status confirmado no processador. O novo check de80mm encontrou corte em nomes longos sem espaços; a correção permite quebra de linha e redução das colunas dentro da área imprimível. Textos continuam escapados.

## Verificação

- 25 declarações históricas conferidas literalmente,181 funções fora do alvo preservadas e somente a ativação de moeda/fuso adicionada ao componente raiz. Operações Stripe, vendas, caixa e estoque permaneceram iguais.
- Seis checks novos de integração com componentes/hooks atuais e HTTP sintético: bloqueio de imposto inválido antes da escrita; persistência/reload de moeda/fuso com navegador em outro fuso; tela/CSV reconciliados com linha antiga sem subtotal; ocultação financeira por perfil; PDFs de80mm em PT/EN sem corte; recibos revertidos e notas escapadas.
- A fase de configurações/relatórios passou antes da falha posterior no PDF. Após alterar somente o CSS de printDocumentHtml, as quatro provas concluídas foram reaproveitadas com hash do restante da aplicação; apenas as duas provas restantes de impressão foram executadas. Não houve replay das suítes aceitas.
- git diff --check e build concluídos. Nenhuma dependência foi adicionada. Permanece o aviso existente de bundle maior que500kB.
- Zero chamada externa nos checks, escrita real de configurações, venda, cobrança ou mudança SQL. Os dados de exemplo não pertencem a clientes reais.

Os exemplos DEMO48-receipt-en.pdf e DEMO48-receipt-pt.pdf são sintéticos e ficam em docs/examples. O usuário não possui impressora física: a aceitação em papel continua pendente. A geração de PDF não substitui teste de driver, corte ou gaveta.

Evidências em docs/evidence/settings-reports-integration-20261220.json, settings-reports-completed-phase-20261220.json e settings-reports-source-20261220.json. O harness portável está em qa/settings-reports-integration.browser.mjs e usa extração das dependências reais da aplicação, mantendo somente o transporte e primitivas de UI sob controle local.

Histórico completo em bases acima dos limites de leitura atuais, permissões por sessões reais, operação em duas unidades e recuperação integral continuam sendo etapas separadas. Esta entrega não declara100% do aplicativo concluído.
