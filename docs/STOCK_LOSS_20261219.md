# Perdas de estoque e precisão da interface — caso44

A contagem publicada usava duas casas decimais, embora o C1 histórico já tivesse validado três. A candidata restaura a precisão de estoque separada dos valores monetários, rejeita quantidade vazia/negativa ou fora de três casas antes do envio e bloqueia novas ações em itens arquivados. O ciclo C1 de ajustes/transferências não foi reexecutado; a interface de transferência permanece idêntica à main.

As respostas de fn_receive_manual_stock, fn_adjust_inventory_count e fn_record_waste precisam confirmar empresa, item, local e tipo de recibo. Recebimento/perda conferem quantidade; perda exige vínculo com movimento e seus dados. A contagem absoluta aceita o delta calculado sob lock no servidor. HTTP408/5xx, falha de rede, JSON truncado ou recibo divergente ficam como resultado desconhecido e bloqueiam outro envio na sessão. Falha de atualização visual após recibo confirmado continua sendo descrita como gravada.

Nenhuma função SQL, política ou permissão foi alterada. Catálogo confirmou as mesmas definições/ACLs das três RPCs no TEST e na produção. As regras de estoque insuficiente e locks continuam no servidor. Esta entrega não promete idempotência durável após reload: resultado desconhecido exige reconciliar saldo e histórico, sem retry automático ou compensação presumida.

## Aceite e validação

- 11 verificações novas do módulo, oito cenários Chromium com componente/hook reais e HTTP sintético, 194 funções não alvo preservadas e build concluído.
- TEST autenticado OWNER A: um cadastro novo, uma perda integral e um arquivamento. Item próprio QA44-LOSS, quantidade inicial 0,123 litro a custo unitário 0,1000; perda de 0,123 litro e custo US$0,01. Estoque inicial, perda e histórico conferidos após reload.
- Reconciliação de leitura confirmou um item arquivado, uma posição com saldo zero, dois movimentos vinculados ao item (+0,123 e -0,123), uma perda vinculada ao movimento WASTE e quatro auditorias (uma de servidor no cadastro e três do cliente). Todos os seis itens, dez posições, 340 movimentos e 27 perdas anteriores conservaram seus hashes.
- Zero operação de produção, nova contagem, transferência, recebimento adicional ou movimento financeiro. O registro TEST de perda e os demais resíduos descritos permanecem como evidência; não são apagados. C1 e tentativas C2 consumidas não foram repetidos, alterados nem reabertos.

## Aviso de fotos no ensaio local

O usuário observou productImages: failed to load. O dispatcher restrito permitia GETs e somente os POSTs de negócio definidos; por isso bloqueava a autorização de leitura das fotos, que usa POST /storage/v1/object/sign/nexalvo-product-images. A leitura do catálogo Storage confirmou uma referência e um arquivo existente, sem arquivo ausente. O código de fotos da aplicação permanece idêntico ao release aceito.

O novo helper QA controlled-photo-read.mjs classifica apenas essa consulta: perfil confirmado, projeto/bucket conhecidos, caminhos do próprio negócio referenciados por produtos, validade até 600 segundos e sem campos de escrita. Sete verificações novas passaram, sem rede. Upload, exclusão, outros projetos, caminhos alheios e RPCs de estoque continuam fora dessa exceção. O helper é para os próximos dispatchers; o controlador consumido do caso44 e seus marcadores foram preservados. Não foi reexecutada a jornada de fotos nem exigido outro login para repetir negócio. O aviso específico não é apresentado como regressão de fotos em produção nem como aceite geral de todas as telas.

Evidências: stock-operation-browser-20261219.json, stock-operation-contracts-20261219.json, stock-loss-operational-20261219.json e controlled-photo-read-20261219.json em docs/evidence. Os checks portáveis estão em qa. Nenhuma dependência foi adicionada; permanece o aviso de bundle maior que 500kB.

Estado: TEST conciliado e candidato pronto para publicação do PR #12. Concorrência autenticada entre operadores, estoque insuficiente concorrente, cobertura de caixa e blocos4–7 permanecem pendentes. O aceite C1 histórico não implica paridade integral do legado publicado, especialmente da auditoria de transferências; essa diferença deve ser revisada sem repetir o ciclo aceito.
