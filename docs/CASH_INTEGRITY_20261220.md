# Integridade do caixa — caso 46

O saldo legado excluía qualquer categoria chamada Cash Register - Opening. Uma despesa com esse nome podia desaparecer do saldo exibido e do limite de retirada. A migração alinha a soma pelo tipo do lançamento: abertura contada uma vez; income/expense em Cash normalizado, vinculados ao mesmo caixa, empresa e unidade. A interface mantém o tipo original do servidor para distinguir abertura de categoria editável; dados locais legados conservam o fallback existente.

A abertura em produção passa a usar a definição TEST revisada, com lock da unidade e retorno do caixa já aberto. O fechamento recebe a definição TEST que calcula o saldo pelo tipo. A função de movimento muda somente o predicado da soma disponível. Não há alteração de tabela, owner, ACL, RLS, dados financeiros ou valores dos registros existentes. O guard da migração exige as definições previamente revisadas.

O cliente valida recibos de abertura, retirada/sangria e fechamento por empresa, unidade e contrato, incluindo vínculo do caixa e valores relevantes. Um caixa existente ou já fechado conserva os valores retornados pelo servidor. Rede interrompida, HTTP408/5xx ou recibo incompleto/divergente ficam desconhecidos e bloqueiam outro envio na sessão. Falha de reload após recibo confirmado continua sendo apresentada como gravada. Valores vazios, sub-centavos e valores fora de numeric(10,2) são rejeitados antes do envio.

## Provas novas e limites

- Nove verificações de módulo, onze cenários Chromium locais com hooks/componentes reais, nove verificações em PostgreSQL17 isolado, git diff --check e build aprovados. As 188 funções fora do alvo mantiveram o código da main c28a5a876efef6aafb76c0113c61165f4f56ff9c.
- O banco local reproduziu o erro da categoria reservada com as funções capturadas da produção e demonstrou sua correção. Retirada e sangria reconciliaram uma despesa com essa categoria, métodos Cash normalizados e exclusão de lançamentos de outra empresa/unidade ou cartão.
- Dois operadores locais disputaram retiradas de 0,70 sobre saldo 1,03: somente uma confirmou. Duas aberturas concorrentes devolveram o mesmo caixa e uma linha de abertura. Fechamento repetido manteve o valor original; falta de permissão e empresa divergente não alteraram o ledger.
- Essas provas usam papéis e identidade simulada somente no PostgreSQL local. Não substituem aceite pela API Supabase autenticada com dois operadores, uma jornada nova real de retirada/sangria/despesa ou ensaio físico.
- Nenhum ciclo aceito de caixa (abertura10/adição2/fechamento12), C1, tentativa C2 consumida ou cobrança Stripe foi repetido. Zero nova operação financeira remota ou login nesta execução.
- A primeira execução do harness PostgreSQL parou ao receber Unicode por argv do Windows; a execução corrigida usou stdin UTF-8 e outro diretório local. Os artefatos da falha foram preservados. Não houve conexão a banco remoto nesse harness.
- Após DDL no TEST, os hashes de 24 caixas, 1362 lançamentos e 1972 auditorias permaneceram iguais, assim como owners/ACLs/RLS.

## Pendências preservadas

O bloqueio de resultado desconhecido é da sessão; após reload ainda exige conciliação de saldo e histórico. Recuperação durável de estoque/caixa e concorrência autenticada de estoque continuam separadas. A antiga admissão C2 está consumida e não pode ser contornada por novos IDs, máquina ou janela. O próximo trabalho nessa área deve começar pela revisão de sua evidência, sem seed ou replay.

Os advisors apontam APIs SECURITY DEFINER autenticadas intencionais e proteção de senhas vazadas desativada; isso não foi ampliado nesta entrega. A revisão de perfis, políticas de escrita e sessões permanece no bloco4. Documentação: https://supabase.com/docs/guides/database/database-linter?lint=0029_authenticated_security_definer_function_executable e https://supabase.com/docs/guides/auth/password-security#password-strength-and-leaked-password-protection.

Os checks estão em qa/cash-operations.test.mjs, qa/cash-integrity.browser.mjs e qa/cash-postgres-compat.mjs. O último requer NEXALVO_PG_BIN e usa somente um cluster local novo. Evidências em docs/evidence/cash-*-20261220.json. Nenhuma dependência da aplicação foi acrescentada; o CLI3.7.0 foi executado temporariamente para gerar a migração. Permanece o aviso de bundle maior que500kB.

Backend aplicado e verificado em produ??o: os hashes dos nove caixas, 52 lan?amentos e 144 auditorias ficaram iguais; owners/ACLs/RLS preservados. As tr?s defini??es finais s?o id?nticas em TEST e produ??o. A migra??o foi gerada pelo CLI e renomeada para a vers?o efetiva de produ??o 20261220160405; o MCP registrou a mesma mudan?a no TEST como 20261220160233. Esse mapeamento deve ser considerado antes de uma futura sincroniza??o de hist?rico pelo CLI; n?o houve edi??o manual de schema_migrations.
