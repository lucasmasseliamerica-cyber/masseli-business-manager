# NEXALVO — continuação por blocos, 15/12/2026

Este registro distingue aceites históricos, implantação e trabalho novo. Não reabrir casos encerrados nem executar suas suítes novamente.

## 1. Stripe integrada — piloto aceito e configuração comercial ativa

O caso QA_STRIPE_LIVE_PILOT_20261215_36 confirmou pedido #1018 de US$ 1, estorno integral, estoque restaurado e caixa líquido zero. Não repetir a cobrança/estorno.

O proprietário escolheu Main Location. O caso QA_STRIPE_COMMERCIAL_MAIN_20261215_38 habilitou o vínculo dessa unidade e o teto de US$ 500 no servidor e vínculo, com criação/estorno ativos no frontend e backend. A unidade test location não mantém outro vínculo do mesmo leitor. O histórico do piloto conserva sua unidade original.

A conferência atualizada mostra a V660p Offline e a interface bloqueia cobrança. A Main Location não tem saldo registrado do insumo da receita. Não foram criadas transações nem ajustados saldos nesta ativação. A configuração comercial deve permanecer ativa; o bloqueio temporário do fim do piloto é um estado histórico.

Consulte STRIPE_MAIN_LOCATION_ATIVA_20261215.md e evidence/stripe-commercial-main-20261215.json. O código candidato do bloco2 continua separado e não publicado.

## 2. Produtos e clientes — candidata preparada, ainda não publicada

Foram integrados na base main 18fc40270fee477ff103bb31cca79b99fd40c6aa os recortes de catálogo/fotos e validação de clientes existentes no checkout QA. Mantidos Sales azul e branco e os componentes atuais da cobrança/estorno Stripe.

O novo código inclui validação do produto e receita, upload privado e resolução de fotos, prévia local pelo componente atual do Sales e validação de contato duplicado. Respostas HTTP 408/5xx, JSON truncado ou recibo de produto com identidade divergente preservam o resultado desconhecido e bloqueiam novo envio. Desativação desconhecida não é descrita como rollback confirmado.

Aceites reaproveitados:
- QA_PHOTO_A_JORNADA_20261020: armazenamento/isolamento A confirmado em 21/10; não equivale ao aceite de foto no novo PDV.
- QA_CUSTOMER_UI_A901AAB_20261118_01: criação, edição, reload e arquivamento passaram no TEST em 18/11; não repetir.
- QA_STRIPE_LIVE_PILOT_20261215_36: baixa e devolução da receita na venda real; não equivale a CRUD completo de produtos ou fidelidade.

Verificação nova: oito checagens da integração e um cenário de navegador com quatro verificações de composição/resultado incerto, todos sem rede real. Build de produção concluído. Não foram repetidas as suítes aceitas.

Pendências: bucket privado e políticas em produção; conferência operacional do cadastro/edição/desativação e foto no novo PDV após reload; duplicidades concorrentes e fidelidade/estorno de pontos. A leitura de produção confirmou ausência do bucket e que fn_save_product retorna products e armazena p_image_url sem restrição a HTTPS; não é necessário inferir incompatibilidade apenas pela ausência do texto storage:// na função.

## 3 a 7. Continuação

Preservar os recortes aceitos de C1, compras, caixa RPC/UI, staff API e Terminal TEST/físico. Consultar os recibos existentes antes de cada pendência. Financeiro/estoque, equipe/acesso, unidades/configurações, relatórios/impressão e recuperação permanecem sujeitos às lacunas da matriz histórica. Nenhum percentual geral foi promovido por esta preparação.

O backup USB de 10/12 antecede as alterações recentes. Restauração integral e configurações/Secrets gerenciados continuam pendentes. Não sobrescrever a cópia existente.

## Estado da execução

Caso novo: QA_PRODUCTS_CLIENTS_20261215_37. Branch local automation/nexalvo-products-clients-20261215. O caso37 não alterou produção. Depois dele, o caso38 ativou somente a configuração comercial descrita no bloco1. Checkout original com 14 caminhos modificados preservado.
