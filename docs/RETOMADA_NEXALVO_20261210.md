# NEXALVO — ponto de retomada de 10/12/2026

Salvo a pedido do proprietário: “ok, salve esse projeto”.
Referência temporal: 10/12/2026, 23:50 UTC. Este registro contém somente estado técnico e instruções de retomada, sem credenciais.

## Versão preservada

- Repositório: lucasmasseliamerica-cyber/masseli-business-manager.
- Código publicado: d417b273bf986890330cb0780a9616edd4c59132.
- PR3 integrado: https://github.com/lucasmasseliamerica-cyber/masseli-business-manager/pull/3.
- Produção: https://masseli-business-manager.vercel.app.
- Deployment: dpl_9uQCCAbZizSyKErC2FHt4TAaTA4k, READY confirmado ao salvar.
- Esta branch de checkpoint parte exatamente do código publicado e acrescenta somente este registro.
- O layout Sales azul e branco está publicado; a integração LIVE está presente com criação de novas cobranças bloqueada.

## O que foi concluído nesta etapa

1. Migração de produção terminal_live_disabled_pilot, versão 20261210173406, instalada no projeto Supabase ebhlfghbdfqgrgmtzpti.
2. Cinco tabelas privadas com RLS, sete RPCs restritas ao backend, quatro auxiliares privados e guard de vendas instalados.
3. terminal-live-payment v1 exige JWT; terminal-live-webhook v1 verifica a assinatura no próprio handler.
4. Seis contratos comerciais existentes e manage-staff-user v4 foram preservados na conferência da instalação.
5. Frontend revisado publicado preservando o Sales atual e as configurações públicas existentes de Supabase.
6. Bundle hospedado conferido: início de cobrança bloqueado, endpoint LIVE presente, projeto de produção correto, chave pública sb_publishable aceita pelo projeto e nenhuma chave privada encontrada.
7. O último recibo de bloqueio do backend, de 23:20 UTC, registrou zero escopos e vínculos habilitados, zero tentativas e zero autorizações LIVE. Não tratar esse horário como consulta futura.
8. Nenhum pagamento real integrado ou alteração no pareamento do leitor foi executado nessa instalação/publicação.
9. Os testes concluídos anteriormente foram reaproveitados e não devem ser repetidos.

## Configuração de criação e estado das credenciais

Configuração pública de produção conferida na publicação:

- VITE_CARD_PAYMENT_MODE=stripe_terminal
- VITE_STRIPE_TERMINAL_SCOPE=live
- VITE_STRIPE_TERMINAL_ENABLED=false

O valor atual de STRIPE_TERMINAL_LIVE_ALLOW_CHARGES no servidor não foi lido nem deve ser inferido a partir da flag TEST. Deve permanecer false durante a configuração. A ausência de escopos/vínculos habilitados foi uma barreira independente verificada.

Último estado informado pelo operador: não conseguiu obter o valor completo da chave Stripe LIVE antiga, que aparece mascarada no Dashboard. Foi orientado a usar Create secret key e criar uma chave adicional NEXALVO LIVE mantendo a antiga ativa, caso não possua o valor completo. A conclusão dessa criação e do cadastro no Supabase NÃO foi confirmada.

Também NÃO foi confirmada a conclusão dos cinco Secrets LIVE ou do destino do webhook. Não marcar essa etapa como concluída a partir de “vamos continuar”, “ok” ou deste pedido para salvar.

Não solicitar, mostrar ou registrar senhas, sk_live_, whsec_, tokens ou valores dos Secrets no chat, em commits ou nos recibos.

## Próximo ponto exato de retomada

1. Perguntar somente se a chave LIVE adicional já foi criada e salva em STRIPE_TERMINAL_LIVE_SECRET_KEY ou se o operador ainda está na tela de criação/permissões. Não pedir o valor.
2. Se pedir permissões, orientar segundo as operações do backend revisado, mantendo a chave antiga ativa; não assumir que a nova chave existe.
3. Concluir no Dashboard protegido do Supabase de PRODUÇÃO os cinco Secrets:
   - STRIPE_TERMINAL_LIVE_ALLOW_CHARGES: false
   - STRIPE_TERMINAL_LIVE_ACCOUNT_ID: acct_1RChJIAxUgIf3rQ1
   - STRIPE_TERMINAL_LIVE_ALLOWED_ORIGINS: https://masseli-business-manager.vercel.app
   - STRIPE_TERMINAL_LIVE_SECRET_KEY: chave LIVE atual, preenchida diretamente pelo operador
   - STRIPE_TERMINAL_LIVE_WEBHOOK_SECRET: segredo do destino LIVE correto, preenchido diretamente pelo operador
4. Conferir ou criar no Workbench Stripe LIVE um destino desta própria conta para:
   https://ebhlfghbdfqgrgmtzpti.supabase.co/functions/v1/terminal-live-webhook
   Eventos implementados: payment_intent.created, payment_intent.succeeded, payment_intent.payment_failed, payment_intent.canceled.
   Versão da API no código revisado: 2026-10-28.endive.
   Preservar os destinos de outros sistemas e usar o signing secret desse destino LIVE, sem copiar o segredo TEST.
5. Confirmar somente o status da configuração; validar apenas o que for novo, sem repetir as suítes aceitas.
6. Antes de qualquer ativação futura: verificar por leitura a empresa/unidade real, conta, location e reader. Referências fornecidas pelo operador não substituem consulta atual.
7. Não habilitar cobranças, escopos ou vínculos, não gerar outro pareamento, não mover para TEST e não executar compra real como parte da retomada de configuração. Um piloto financeiro integrado precisa de escopo separado de valor, cartão e tratamento de estorno.

## Evidências já salvas no notebook

Frontend e guias:
C:/Users/lucas/Documents/Codex/2026-11-02/co/outputs/nexalvo-live-frontend-release-20261210/QA_TERMINAL_LIVE_FRONTEND_20261210_33

Arquivos principais: production-publication-receipt.json, hosted-artifact-verification.json, merged-source-verification.json, PUBLICACAO_CONCLUIDA_20261210.md, CONFIGURAR_LIVE_SEM_ATIVAR.html e .md.

Instalação e backend revisado:
C:/Users/lucas/Documents/Codex/2026-11-02/co/outputs/nexalvo-terminal-live-sales-20261210/QA_TERMINAL_LIVE_SALES_20261210_32

Fonte revisada local: f6e7ca690704a798e980c34dd9dd7b9c2109408c.
Subpasta disabled-installation-20261210 contém os recibos da instalação. O arquivo local live-disabled-install-payload.tar contém o payload revisado; não reaplicar o histórico inteiro com db push.

O acesso Remote Desktop Commander demorou a responder durante este pedido de salvar. Nenhuma nova gravação no notebook ou no pendrive foi confirmada por este checkpoint GitHub. As leituras pendentes eram somente de documentação, não incluíam valores de Secrets ou operações financeiras.

## Backup e limites

Backup protegido previamente conferido no pendrive:
D:/NEXALVO-PROD-20261210-29-650f1ca7

Oito arquivos cifrados, descriptografia e leitura posterior verificadas. Esse backup precede o novo Sales e a instalação LIVE; este checkpoint do código não o transforma em um dump atual do banco. Não contém cópia gerenciada de Secrets e não comprova restauração integral.

Este ponto de retomada não declara Stripe nem app 100% concluídos. Continuam pendentes a configuração LIVE, aceitação operacional integrada, refund, revisão de limites comerciais e restauração completa, além dos demais critérios abertos da matriz do app. Não refazer automaticamente testes já concluídos, não incluir AI na primeira entrega e não exigir cartão de teste oficial para continuar a preparação.

Preservar os outros worktrees e as alterações locais de QA; não executar reset, limpeza geral ou alteração de configurações globais.
