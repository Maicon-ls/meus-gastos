# Versões do Meus Gastos

Para voltar a uma versão, peça ao Claude "volte para a V1" (ou V2, V3…). Ele restaura os arquivos
daquela versão em um novo commit no `main`, e o site atualiza sozinho. Os lançamentos ficam no
celular e não são afetados.

| Versão | Commit  | O que tem |
|--------|---------|-----------|
| V1     | ca57275 | App original (roxo): lançamentos, tags, parcelas, fixas automáticas, pago/a pagar, lembretes, limpar dados |
| V2     | 90c6bb9 | Visual verde, página inicial reorganizada, ícones de marcas, terceiros nas receitas, listas com "ver todos" |
| V3     | 6f70df1 | Identidade visual (Inter, ícones Lucide, cartão de saldo com chip, menu com destaque), "Olá, nome", editar fixos/parcelas em só este / próximos / todos, Entradas e Saídas abrem a lista |
| V4     | 3d16c9c | Aba Gráficos (barras mês a mês: receitas, despesas, sobra), Ajustes no botão do perfil, caixinhas menores, sem "Últimos lançamentos" no início, contas a pagar do maior para o menor, ordenar categorias por valor ou A–Z |
| V5     | 94a95a4 | Recuperar o PIN com palavra de segurança (com dica opcional); pedido para quem já tinha PIN |
| V6     | a472e14 | Lançamentos em fluxo de caixa (Entradas, Saídas e saldo do mês) com ordenação por data, valor ou A–Z; atualização do app sem esperar o cache |
| V7     | b8baa8b | Tudo da V7 anterior + tela de boas-vindas antes do PIN (pergunta o nome na primeira vez), aba Ajuda com resumo e guia completo ("Saiba mais"), teclado do PIN estilo discador (transparente) e aviso de PIN errado em destaque |
| V7 (antes da capa) | b157c03 | V7 sem boas-vindas/Ajuda: "Já está pago" desmarcado; "Recebido de terceiros"; fixos sem limite |
| V8     | 09cdb62 | PIN primeiro e depois boas-vindas; "Olá, nome" com "Seja bem-vindo(a)" embaixo; frase "Seu dinheiro organizado em poucos minutos."; mais espaço em Gráficos e Ajuda; ícones de Cartão/Faturas/Pix/Fixas em cinza claro |
| V9     | 2f72b8d | "Sobra" virou "Saldo restante" nos gráficos; mais espaço no topo de Ajustes; data da última atualização ao lado da versão |
| V10    | 5ebbd2f | Gráficos ganham a visão Planejamento: barra do salário considerado, divisão 50/30/20, contas fixas sugerido x atual, reserva de emergência (6x salário ou gastos fixos), viver de renda (salário x 300, 4% a.a. real) com idade atual e de aposentadoria, aviso de valores sugeridos |
| V11    | e4595a9 | Planejamento acha o salário pela tag Salário, por tags com "salário" no nome ou pela descrição, e usa o mês atual, o último anterior ou o próximo; mostra de qual mês é o salário e explica "dinheiro de hoje" com a data |
| V12    | cfd9562 | Planejamento: linha de Doação (10% do salário, à parte dos 50/30/20); mais espaço na comparação das contas fixas |
| V13    | 734f4f7 | Novo tipo de lançamento Investimento (tags Investimentos, Reserva de emergência, Previdência; pode ser fixo): sai do saldo mas fica fora de Saídas, Despesas fixas, gráfico de gastos e Contas a pagar; linha "Investido no mês" no Início; seção Investimentos na lista; Planejamento 50/20/20/10 com meta x investido |
| V14    | ae75525 | Sem doação (volta 50/30/20); Viver de renda mostra quanto a pessoa terá aos X anos investindo 20% (e o que investe hoje, se diferente) e quantos anos a mais levaria para a meta |
| V15    | 34fd980 | Rodapé de Ajustes mostra versão, data e horário da atualização (horário de Brasília) |
| V16    | 5e7876c | Viver de renda: além dos 20%, mostra quanto a pessoa terá e quanto rende por mês com o valor que ela investe hoje |
| V17    | a2e7959 | Viver de renda: escolha de rendimento (4% conservador padrão, Poupança, Caixinha/100% CDI, Tesouro Selic, CDB 110%, LCI/LCA 90%) com taxas do Banco Central menos IR e IPCA 12 meses, data da taxa e aviso; campo de quanto já tem investido e onde |
| V18    | eef754b | Taxas: poupança calculada pela regra oficial (Selic + TR) em vez da série que falhava; novas tentativas por série; usa a última taxa salva se uma falhar; service worker não intercepta o Banco Central |
| V19    | 6955230 | Viver de renda: sem a linha separada do valor já investido; ele é somado nas duas projeções (20% e o que investe hoje) quando preenchido |
| V20    | 53bd8b3 | Contador anônimo GoatCounter (minhasfinancas): conta aberturas e, uma vez por dia por aparelho, a faixa de uso (primeiro dia, 1ª semana, 1º mês, 1 a 3 meses, mais de 3 meses); aviso em Ajuda > Seus dados |
| V21    | ae1a584 | Backup automático: pergunta na primeira entrada (frequência diário/semanal/mensal e modo salvar sozinho/só lembrar), opção em Ajustes, gera o arquivo ao abrir quando o prazo vence (no iPhone pede um toque em Salvar) |
| V22    | 51f07ff | Campos de preenchimento maiores e mais visíveis (fundo branco, borda mais escura, destaque ao tocar), no app oficial e na Beta |
| V23    | 8786873 | Textos mais naturais (revisão anti-texto de IA): formas neutras em vez de (a)/(o), menos "sozinho", sem ✓ nos avisos, aviso do Planejamento mais curto, Entradas/Saídas e Pix/Dinheiro iguais na tela e na Ajuda, sem chip/NFC decorativos no cartão de saldo; oficial e Beta |
| V24    | 3a0b5c2 | Ajustes > Tags: campo do nome da nova tag em linha inteira, com tipo e botão Adicionar embaixo; oficial e Beta |
| V25    | 36a11b7 | Preencher por voz no formulário: fala uma frase ("gastei 45 reais no mercado ontem no Pix") e o app preenche valor, descrição, tag, data, pagamento, parcelas e fixo para conferir; guia na Ajuda; só no app oficial (não na Beta) |
| V26    | 3999841 | Textos revisados com as regras do no-ai-slop: um nome só para cada coisa (Despesas fixas, Pix/Débito/Dinheiro, Excluir, celular, saldo restante), aviso de backup no lugar certo em Seus dados, Planejamento sem frases genéricas e com o motivo da opção de 4%, Ajuda mais enxuta; oficial e Beta (Beta sem "versão de teste" repetido no cartão de opinião) |
| V27    | e5461d8 | Formulário e Extrato: valor sem o traço embaixo e centralizado (o campo cresce com o número), Empresa alinhada com Tag e Data com Pagamento, mais espaço entre busca, filtros e lançamentos; aba "Lançamentos" passa a se chamar "Extrato"; oficial e Beta |
| V28    | e35aa2d | Aviso "Contas a pagar" ao abrir o app: mostra despesas a pagar que vencem hoje ou já venceram (até 2 meses), com "Marcar paga" em cada uma e "Lembrar mais tarde" (daqui a 1 hora, hoje às 12/18/20h, amanhã às 9h ou outro horário); o lembrete marcado aparece discreto ao lado do círculo de Ajustes; oficial e Beta |
| V29    | 8eefe24 | Aviso "Contas a pagar" aparece uma vez só: depois de "Ok, entendi" ele só volta se surgir conta nova ou se uma que vencia hoje passar a vencida ("Lembrar mais tarde" continua funcionando); Extrato filtrado por Cartão ganha "Marcar cartão como pago", que marca todas as compras do cartão no mês de uma vez; oficial e Beta |
| V30    | facc52a | "Marcar cartão como pago" fica no Início: faixa "Cartão a pagar" logo abaixo dos quadros, com número de compras, total e o botão (aparece só quando há compras do cartão a pagar no mês); continua também no Extrato filtrado por Cartão; oficial e Beta |
| V31    | 7059c18 | Correção: o gráfico de rosca do Início às vezes não aparecia ao abrir o app (só depois de atualizar). Agora ele é desenhado de um jeito que o Safari do iPhone sempre pinta e é redesenhado ao voltar para o app e ao fechar a tela de boas-vindas; oficial e Beta |
| V32    | (este PR) | Revisão de design com as regras do impeccable, para tirar a "cara de IA": cartão de saldo sem enfeites (Entradas, Saídas e Investido em linhas), quadros do Início viram uma lista que mostra só o que tem valor, ícones sem quadradinho na Ajuda e no Planejamento, vermelho das despesas mais escuro para ler melhor, título da aba no topo (Olá só no Início), botão "Ajustes" com nome, ordenar por "Valor" e "A–Z", lembretes de contas numa linha só, boas-vindas sem brilho, microfone ao lado da descrição, gráfico do ano a partir do primeiro mês com lançamentos, explicações do Planejamento em "Como é calculado", textos sem "(s)" e CSS antigo removido; só no app oficial (a Beta continua na V31) |
