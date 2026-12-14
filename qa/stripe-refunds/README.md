# Novos cenários de estorno Stripe integrado

Estes testes usam dados sintéticos. A suíte financeira cria um PostgreSQL temporário em 127.0.0.1, em porta aleatória diferente de 5432, e encerra/remove o cluster ao terminar. Não apontar para bancos existentes.

Requisitos: Node 24, npm ci --ignore-scripts e distribuição completa do PostgreSQL 17 (incluindo initdb e arquivos share).

Defina NEXALVO_REFUND_PG_BIN para o diretório bin da distribuição PostgreSQL. Execute:

    node --test qa/stripe-refunds/full-refund.postgres.test.mjs
    node --test qa/stripe-refunds/refund-client.test.mjs qa/stripe-refunds/limits.test.mjs qa/stripe-refunds/refund-receipt.test.mjs

O teste de navegador requer Playwright e Chrome. Opcionalmente defina NEXALVO_REFUND_PLAYWRIGHT_MODULE para um módulo Playwright já instalado. Execute os cenários sequencialmente:

    node qa/stripe-refunds/refund-ui.browser.mjs
    node qa/stripe-refunds/refund-ui.browser.mjs payment-state
    node qa/stripe-refunds/refund-ui.browser.mjs receipt
    node qa/stripe-refunds/refund-ui.browser.mjs refunded-payment
    npm run build

Os relatórios e capturas são gravados no diretório pai do checkout. O navegador usa contexto novo e endpoints sintéticos; não usa perfil/cookies de produção. A fixture JSX temporária é removida ao terminar. As fixtures PostgreSQL representam contratos de produção, mas são somente para montar o banco de teste; nunca são migrações de implantação.
