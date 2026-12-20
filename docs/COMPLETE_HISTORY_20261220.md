# Histórico completo por páginas — caso49

As leituras de vendas, despesas, caixa e movimentos tinham tetos fixos; outras coleções dependiam do limite padrão da API. Em bases maiores, uma tela ou relatório podia usar apenas o início do histórico. O novo leitor percorre páginas por ID até receber uma página vazia. Um lote curto não é considerado fim, pois o servidor pode impor um teto menor.

Os filtros originais de negócio são preservados. Cada página exige IDs UUID em ordem crescente e progresso do cursor; resposta inválida, duplicada ou falha de página rejeita o conjunto, sem confirmar um snapshot parcial. A ordem de apresentação solicitada é reaplicada ao conjunto completo. As relações de receita, estoque, itens de venda/compra e pagamentos são consultadas em lotes de até50 IDs, com conferência do vínculo de cada linha ao lote solicitado.

A integração cobre12 hooks de leitura: coleções genéricas, produtos, estoque, vendas, fidelidade, fluxo de caixa, despesas, compras, caixas, auditoria, turnos e listas de configuração. A consulta de um perfil de empresa continua limitada a uma linha. Alertas e atividade recente de tarefas conservam sua janela atual.

## Validação nova

-  Oito checks do módulo passaram, sem rede. Cobrem teto do servidor menor que o solicitado, preservação de filtros, ordenação, respostas incompletas/sem progresso, falha posterior, vínculos, lote vazio e limite de recursos.
-  Três checks Chromium com o hook e o transporte reais carregaram1207 vendas e2414 itens simulados, mantendo os filtros de negócio e URLs abaixo de2800 caracteres. Falha503 numa página posterior preservou o último snapshot completo e indicou falha de atualização, sem retry automático.
-  Quatro adaptadores QA anteriores foram compilados com os imports atuais, sem executar seus casos. Seus mocks GET foram adequados à paginação e passaram a incluir IDs presentes no esquema real. Recibos de mutação não foram modificados. O adaptador de configurações usa o mesmo mock de páginas.
- 190 funções fora do alvo permaneceram iguais. Nos12 hooks, o diff foi conferido como substituição somente de leituras. Os sete métodos REST existentes, incluindo todas as escritas e RPCs, permaneceram literais; foram acrescentados apenas selectAll e selectRelated.
- git diff --check e build aprovados. Zero escrita de negócio, conexão real nos checks, alteração SQL/grant/RLS ou replay de casos aceitos. Nenhuma dependência foi acrescentada.

O leitor mantém os RPCs protegidos já publicados para itens, custos e funcionários. Não amplia permissões. As consultas de vínculo não removem os filtros dos pais nem substituem as regras do servidor.

## Limites explícitos

Cada coleção pode carregar até100000 linhas; acima disso há erro visível, sem truncamento silencioso. As leituras não formam uma transação única no servidor: alterações concorrentes podem exigir novo refresh. Não são uma fotografia contábil do mesmo instante para todas as áreas. Um erro mantém os dados anteriores com o mecanismo de falha de carregamento existente; o operador deve atualizar antes de usar totais.

Evidências em docs/evidence/history-module-20261220.json, history-browser-20261220.json, history-source-20261220.json e history-adapter-compile-20261220.json. O harness novo é qa/history-integration.browser.mjs; o teste de módulo é qa/history-reads.test.mjs.

A restauração do backup do pendrive permanece em preparação separada. Perfis por sessões reais, duas unidades e a impressão física não foram certificados por esta entrega.
