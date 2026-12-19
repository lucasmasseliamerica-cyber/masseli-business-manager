# Catálogo de estoque — caso43, 19/12/2026

O estoque passa a oferecer edição, arquivamento e restauração dos dados do item. O cadastro preserva três casas nas quantidades e quatro no custo inicial; entradas negativas, vazias, fora da precisão ou do limite são rejeitadas antes do envio, sem arredondamento silencioso.

A edição altera somente nome, SKU, categoria, mínimo, máximo, fornecedor, notas e estado ativo. Unidade, quantidade, custo, localização e histórico ficam fora do PATCH. A atualização condiciona ID, empresa e updated_at ao snapshot aberto: uma edição desatualizada não sobrescreve outra sessão. Colisões de SKU incluem itens arquivados e continuam sujeitas ao índice único existente. Itens arquivados ficam fora das recomendações de reposição e validade.

Respostas perdidas, HTTP408/5xx, JSON truncado ou recibos divergentes mantêm o resultado desconhecido e bloqueiam novo envio na sessão. Recarregar consulta os dados e não repete automaticamente a escrita. Isto não promete idempotência durável para criação de estoque: após uma criação incerta é necessário conferir cadastro e histórico. A proteção durável de despesas/compras permanece inalterada.

## Validação

- 12 verificações novas do módulo e sete cenários Chromium com hooks/componentes reais e HTTP sintético; 192 funções não alvo preservadas em relação a main.
- TEST autenticado OWNER A: criação única de item com quantidade/custo iniciais zero, leitura após reload, edição dos limites para 0,123/3,456, nova leitura após reload e arquivamento. Um POST de cadastro, um PATCH de edição e um PATCH de arquivamento; três chamadas de auditoria do cliente. O próprio cadastro também mantém a auditoria de servidor existente.
- Reconciliação somente leitura: um único item do caso, active=false, uma posição com saldo/custo zero, zero movimentos e zero perdas. Os cinco itens, nove posições, 340 movimentos e 27 perdas anteriores conservaram seus hashes.
- A última asserção de texto do driver encontrou o nome no quadro de reposição e na linha arquivada depois dos três recibos confirmados. Nenhuma operação foi repetida. A exclusão dos arquivados das recomendações foi corrigida e passou em quatro verificações novas somente de leitura; as outras 194 funções, o transporte HTTP e o módulo das escritas aceitas permaneceram idênticos.
- Build final concluído. O aviso de bundle acima de 500kB permanece. Não foram adicionadas dependências, alterados grants/RLS/funções SQL ou repetidas suítes históricas aceitas. Zero operações em produção durante o ensaio.

Evidências: evidence/inventory-catalog-browser-20261219.json, evidence/inventory-catalog-operational-20261219.json e evidence/inventory-archived-view-20261219.json.

Execução local do módulo: `node qa/inventory-catalog.test.mjs`. Para os checks de navegador, forneça `NEXALVO_PLAYWRIGHT_PACKAGE_JSON` apontando para package.json de uma instalação existente de Playwright e execute o arquivo correspondente em qa. O Chrome deve estar instalado. Os ensaios operacionais do caso43 estão consumidos e não devem ser reexecutados.

O item TEST arquivado permanece como evidência. Casos C1/C2 e seus marcadores históricos foram preservados; nenhuma tentativa de seed foi retomada. Perdas/ajustes na interface, concorrência autenticada de saldo e cobertura de caixa continuam em seus escopos pendentes. Esta entrega não encerra o bloco Financeiro/estoque inteiro.

Estado: TEST conciliado e candidato pronto para a publicação do PR #11. A publicação deve ser conferida pelo SHA integrado e pelo bundle oficial, sem criar transações em produção.
