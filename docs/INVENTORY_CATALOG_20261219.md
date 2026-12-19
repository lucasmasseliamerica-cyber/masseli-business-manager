# Edição do catálogo de estoque — caso43

Ao criar itens, o formulário arredondava quantidades e custo para duas casas. Além disso, não havia edição dos dados do item. A candidata preserva três casas nas quantidades e quatro no custo inicial; entradas negativas, vazias, fora da precisão ou do limite são rejeitadas antes do envio.

A edição e o arquivamento/restauração alteram somente nome, SKU, categoria, mínimo, máximo, fornecedor, notas e estado ativo. Unidade, quantidade, custo, localização e histórico permanecem fora do PATCH. A atualização condiciona ID, empresa e updated_at ao snapshot aberto; outra sessão que já salvou impede a sobreposição. Colisões de SKU incluem itens arquivados e continuam sujeitas ao índice único existente.

Respostas perdidas, HTTP408/5xx, JSON truncado ou recibos divergentes mantêm o resultado desconhecido e bloqueiam novo envio na sessão. O recarregamento consulta os dados; não repete automaticamente a escrita. Esta proteção não promete idempotência durável de criação de estoque: após uma criação incerta é necessário conferir cadastro e histórico. A proteção durável publicada para despesas/compras permanece inalterada.

São usados os grants, RLS e índices já existentes. Nenhuma função SQL, política, permissão ou saldo foi alterado nesta preparação. A revisão ampla de permissões continua no bloco4.

Validação nova: 12 verificações do módulo, sete cenários do navegador com hooks/componentes reais e HTTP sintético, build de produção concluído. As 192 funções não alvo de App.jsx permaneceram idênticas após normalização de quebras de linha. Zero conexões externas nos ensaios do navegador, zero operações de negócio reais e nenhum teste histórico aceito reexecutado.

Execução local: `node qa/inventory-catalog.test.mjs`. Para o navegador, forneça `NEXALVO_PLAYWRIGHT_PACKAGE_JSON` apontando para package.json de uma instalação existente de Playwright e execute `node qa/inventory-catalog.browser.mjs`; o navegador Chrome deve estar instalado. Não foram adicionadas dependências.

Estado: candidata isolada baseada em main d4aedfe7cbd5fac8fb600785c3e80361afa1623c, ainda sem aceite autenticado TEST e sem publicação em produção. O próximo ensaio usa um item novo identificado pelo caso43, saldo inicial zero, edição e arquivamento. Os casos C1/C2 históricos e seus marcadores permanecem preservados; nenhuma tentativa de seed consumida será retomada. Perdas, ajustes e concorrência autenticada de saldo continuam pendentes.
