# NEXALVO — continuação por blocos, 15/12/2026

Este registro distingue aceites históricos, implantação e trabalho novo. Não reabrir casos encerrados nem executar suas suítes novamente.

## 1. Stripe integrada

O caso QA_STRIPE_LIVE_PILOT_20261215_36 encerrou a primeira compra real pelo NEXALVO: pedido #1018, US$ 1, PaymentIntent confirmado, estorno integral confirmado, estoque restaurado e caixa líquido zero. Houve uma cobrança bem-sucedida e um estorno. As três entregas observadas ao webhook responderam HTTP 200. A primeira tentativa retornou 409 antes da reserva e não criou pagamento.

Os controles foram restaurados para false no servidor, frontend, escopo e vínculo. O teto comercial aprovado é US$ 500. Falta escolher a unidade comercial (Main Location ou test location); o vínculo desabilitado atual pertence a test location. Não repetir a compra/estorno para essa decisão. Preservar a chave, webhook, cadastro do leitor e standalone. O recibo completo está em evidence/stripe-live-pilot-20261215.json.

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

Caso novo: QA_PRODUCTS_CLIENTS_20261215_37. Branch local automation/nexalvo-products-clients-20261215. Zero alteração de produção nesta etapa. Checkout original com 14 caminhos modificados preservado.
