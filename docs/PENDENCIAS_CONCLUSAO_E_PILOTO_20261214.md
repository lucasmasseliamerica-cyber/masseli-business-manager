# NEXALVO — pendências para conclusão e preparação do piloto LIVE
Atualização de 14/12/2026. Revisão de evidências e consultas de leitura; nenhum teste aceito foi repetido.

## Concluído e fora da fila de retrabalho
- Layout Sales azul e branco publicado no endereço oficial https://masseli-business-manager.vercel.app.
- Backend LIVE instalado e configuração da chave adicional e do webhook de produção concluída.
- Cinco Secrets LIVE conferidos; assinatura e resposta do endpoint verificadas com HTTP 200, sem pagamento.
- Ensaios TEST anteriores, standalone com chip/aproximação e perda/retorno do Wi-Fi já registrados. Reutilizar os respectivos recibos.
- Backup protegido no pendrive com oito arquivos, descriptografia e leitura conferidas. Isso não equivale a restauração completa.

## Sete áreas restantes
| Área | O que falta encerrar |
|---|---|
| Stripe integrada e pagamentos | Piloto real pelo NEXALVO com venda, confirmação do servidor, entrega real da Stripe e conciliação. Implementação/homologação do estorno integrado e definição das devoluções. Revisar limites para operação comercial. Validar somente os cenários ainda sem prova no escopo real. |
| Vendas, produtos e clientes | Meios de pagamento/recibos ainda sem aceite; decisão de escopo sobre pagamento misto; cadastro/edição/desativação e foto real persistente de produtos; composição/custo; duplicidades de clientes, fidelidade e devolução dos pontos. |
| Financeiro, compras e estoque | Fechar proteção contra criação repetida em compras/despesas e valores especiais de Cash; cadastro/ajuste/perda/transferência e histórico; estoque insuficiente/concorrência; conciliar venda, custos, despesas, caixa e estoque. Reutilizar compras/caixa/C1 aprovados. |
| Perfis, equipe e acesso | Validar OWNER/MANAGER/EMPLOYEE em UI/API/RPC; funcionário, ponto/pausa e tarefas; recuperação de senha e convite com login real; revogação em sessão e múltiplos dispositivos. |
| Configurações e unidades | Conferir persistência dos dados/listas da empresa, duas unidades e seus saldos; moeda, fuso e impostos nos módulos; PT/EN e preferências operacionais. |
| Relatórios e impressão | Histórico acima de 500 registros, totais completos, filtros/exportações por perfil, períodos/fuso; recibo fiel, impressora física e segunda via. |
| Recuperação e operação | Atualizar a proteção do código/banco após as mudanças; cópia própria dos Secrets/configurações; restauração integral isolada; confirmar cenários adversos ainda sem aceite, monitoramento e plano de contingência. |

Alguns itens já têm implementação na QA ou em produção e precisam de homologação/consolidação. Esta lista não afirma que sejam todos defeitos ou funcionalidades inexistentes. IA permanece fora da primeira entrega. Pagamento misto e redes adicionais dependem do escopo operacional aprovado.

## Preparação do próximo passo — somente leitura
- Empresa encontrada em produção: Masseli Açaíberry, USD, America/New_York.
- Unidades ativas: Main Location e test location. QA ZERO RELEASE 20261007 está inativa.
- Main Location é a candidata operacional; confirmar a unidade antes de qualquer associação financeira.
- Configuração fiscal encontrada: impostos habilitados e taxa 0,00. Conferir a taxa operacional correta, sem presumir regra tributária a partir desse valor.
- Cadastro LIVE da V660p localizado no Dashboard da conta esperada: Reader ID tmr_GxN19gtfZq6qgI; série 713-201-437; Stripe location tml_GKxSFw7f4cxsmO, Masseli Acai; firmware 2.47.3.0.
- O Dashboard registrou última comunicação em 13/12, 17:15 no horário exibido. A tela mostrava dados anteriores de Wi-Fi, mas isso não comprova conexão atual. Verificar prontidão somente quando o piloto estiver preparado.
- Consulta atual ao módulo LIVE: zero escopos, zero vínculos, zero tentativas e zero autorizações. Nenhuma dessas estruturas foi criada/habilitada nesta preparação.
- terminal-live-payment consultada: v8, JWT habilitado. O núcleo limita o valor a 50–200 centavos de USD. Não ampliar esse limite automaticamente.
- O serviço consultado tem readiness, start, status e cancel. Cancelamento de tentativa não implementa estorno de pagamento aprovado; não foi encontrado fluxo refund nesse serviço.
- A chave LIVE restrita foi criada para as operações atuais; qualquer permissão adicional deve corresponder ao fluxo de estorno revisado, sem ampliar acesso por antecipação.
- Próximo trabalho técnico: fechar desenho/implementação do estorno e a revisão dos limites, depois definir a execução controlada do piloto (unidade, valor, cartão e reversão).
- Credenciais configuradas não liberam compra real: frontend e controle de cobranças seguem bloqueados. Não reconfigurar o pareamento standalone nem mover o aparelho a TEST.

## Rastreabilidade dos critérios abertos
A última matriz formal, de 10/12, registrou 25 aceitos em 60 e 35 critérios abertos. Isso não mede porcentagem de código pronto. Não foi feita nesta revisão uma nova homologação de todos os critérios; por isso não há novo percentual ou contagem de aceites.
As implementações/publicações e a configuração LIVE posteriores superam trechos antigos do relatório, como a alegação de ausência de Edge Functions LIVE. Não repetir essa instalação nem seus ensaios.

| ID da relação anterior | Aceite ainda a reconciliar |
|---|---|
| 1 | Meios de pagamento operacionais e recibos. |
| 2 | Pagamento misto (se incluído) e regras de devolução. |
| 3 | Política de operação online aplicada às integrações entregues; reutilizar evidências já aceitas. |
| 4 | Recuperação de tentativa desconhecida sem criar cobrança duplicada; reutilizar ensaios já aceitos. |
| 5 | Entrega assinada, duplicada/fora de ordem e concorrência sem duplicar efeitos; não repetir suítes anteriores. |
| 6 | Estados do PDV PT/EN e aprovação após confirmação do servidor no fluxo operacional integrado. |
| 7 | Redes efetivamente incluídas, compatíveis com modelo/região/firmware; Wi-Fi físico anterior já conferido. |
| 8 | Cadastro, edição e desativação de produto pela interface com persistência. |
| 9 | Receita/composição, custo e baixa por unidade. |
| 10 | Foto real no catálogo/PDV após recarregar. |
| 11 | Estoque: cadastro/edição, ajuste/perda/transferência e histórico. |
| 12 | Concorrência e estoque insuficiente nas sessões operacionais. |
| 13 | Criação de compras sem duplicação, implantada e homologada. |
| 14 | Despesa Cash e valores especiais protegidos no servidor. |
| 15 | Reenvio/interrupção de despesas sem duplicação. |
| 16 | Duplicidades e validação de dados no fluxo real. |
| 17 | Histórico, fidelidade e devolução de pontos. |
| 18 | Funcionário, ponto/pausa e tarefas persistidos/reconsultados. |
| 19 | Dados/listas da empresa persistidos após recarregar. |
| 20 | Operação e saldos em duas unidades. |
| 21 | Moeda, fuso e impostos em todos os módulos. |
| 22 | PT/EN e preferências operacionais de impressão. |
| 23 | Perfis OWNER/MANAGER/EMPLOYEE em UI/API/RPC. |
| 24 | Recuperação de senha com e-mail e novo login. |
| 25 | Convite e primeiro acesso de identidade existente. |
| 26 | Revogação em sessão e múltiplos dispositivos. |
| 27 | Histórico além de 500 registros sem totais parciais. |
| 28 | Receita, custos, despesas e caixa conciliados com os lançamentos reais. |
| 29 | Filtros/exportações e proteção de custos/salários por perfil. |
| 30 | Fuso, intervalos e comparação entre períodos na interface. |
| 31 | Falhas 502/504/408 e JSON truncado sem duplicar operações; somente lacunas ainda não verificadas. |
| 32 | Recibo e impressão/exportação no navegador operacional. |
| 33 | Impressora física e segunda via. |
| 34 | Restauração completa do backup em ambiente isolado. |
| 35 | Monitoramento, recuperação de falha e contingência. |

## Evidências
- Matriz histórica local: outputs/nexalvo-completion-status-20261210/RESUMO_CONCLUSAO_20261210/O_QUE_FALTA.md e STATUS_ATUAL.json.
- Configuração concluída: docs/RETOMADA_CONFIGURACAO_LIVE_20261214.md e recibos locais do caso 34.
- Esta preparação usa consultas de produção e leitura do Dashboard; não cria pagamento, estorno, vínculo, usuário ou lançamento, e não altera o código ou o leitor.
