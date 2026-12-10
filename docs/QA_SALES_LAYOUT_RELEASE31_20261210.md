# Sales: pacote de publicação do layout - 10/12/2026

O Sales abre um PDV azul e branco com carrinho à esquerda e catálogo com fotos, busca e categorias à direita. O celular alterna entre catálogo e carrinho. O histórico mantém a ação Nova Venda e os registros existentes.

## Base e escopo

Base: commit publicado 9e0b8183501519ff7c1d4112d38bdec61aeb45d9. Main no GitHub e o domínio de produção foram conferidos como essa mesma versão durante a preparação. Este pacote não promove a branch QA inteira nem inclui a instalação LIVE da Stripe do caso28. As seis alterações de aplicação estão em release/sales-layout/PLAN.json.

Os blocos de cálculos, pagamento, estoque e fidelidade foram preservados por comparação exata, SHA-256 4c7f3b3e8fc5f761a61c1360df01608c9ad818fbbc6bf3b69682e02459361c59. Todas as outras funções do App também foram preservadas. Os hooks de leitura e persistência seguem usando as mesmas coleções, RPCs e configurações de produção. Sem mudança de banco, Edge Functions, Secrets, flags, leitor, package.json ou package-lock.json.

O carrinho inicia vazio: o operador escolhe os produtos; a versão anterior selecionava automaticamente o primeiro. A guarda existente contra venda sem itens foi mantida. O controle de desconto mantém a normalização existente de produção.

## Verificação nova, sem repetir os casos concluídos

Build da nova integração: PASS, usando as versões exatas do lockfile publicado (incluindo Vite6.4.3 e React18.3.1). Quatro conferências novas do SalesView compilado na base de produção: abrir pelo histórico; mapear campos de produto e esconder inativos; manter seletores de cliente/local/funcionário/pagamento; fechar e voltar ao histórico sem gravação. Dados fictícios, zero logins reais, zero chamadas reais de serviço e zero pagamentos.

As 14 conferências visuais do caso30 foram reutilizadas como evidência da mesma estrutura e CSS, sem executar novamente a suíte. Nenhum ensaio anterior Stripe foi repetido. A integração não prova uma nova venda real nem a ativação LIVE. O build mantém o aviso de bundle principal em torno de560kB; a divisão do app não faz parte desta alteração.

## Publicação e retorno

Pacote preparado localmente; não publicado. Após autorização do usuário, reconferir deriva de main/domínio, publicar somente a branch isolada descrita no plano e preservar todas as variáveis hospedadas. Não aplicar migrations do release LIVE para publicar este layout. Conferir apenas o recibo da nova implantação e a abertura da tela em desktop/celular.

Se o layout hospedado falhar, retornar o domínio à implantação dpl_BASNGoZmMwdBZMKrbizbhrE2Lv5E (base 9e0b8183501519ff7c1d4112d38bdec61aeb45d9). Não há reversão de banco, pois não existe mudança de banco neste pacote.

O backup USB foi feito antes desta alteração; contém a versão publicada anterior e os snapshots revisados disponíveis naquele momento. O novo layout está salvo no Git local e no pacote deste caso. A restauração completa do backup continua sendo uma pendência separada.
