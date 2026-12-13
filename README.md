# Meus Gastos

App web (PWA) para controle de receitas e despesas, feito para o celular.

- Lançamento rápido de receitas e despesas (valor, descrição, tag, forma de pagamento, empresa opcional, data, fixa)
- Tags editáveis (Farmácia, Educação, Terceiros, Mercado, Contas da casa…)
- Pagamento: Cartão, Fatura externa (água, luz), Pix/Débito, Dinheiro
- Início com visão consolidada do mês (entradas, saídas, saldo) e gráfico de rosca por tag
- Lista detalhada com busca e filtros
- Exportar para Excel (CSV), backup e restauração em JSON
- PIN opcional para abrir o app
- Funciona offline e pode ser instalado na tela inicial

## Como instalar no celular
Abra o link no navegador do celular:
- **Android (Chrome):** menu ⋮ → *Adicionar à tela inicial* / *Instalar app*
- **iPhone (Safari):** botão Compartilhar → *Adicionar à Tela de Início*

## Onde ficam os dados
No próprio aparelho (localStorage do navegador). Faça backups em *Ajustes → Salvar backup*.

## Login no futuro
Toda a leitura e gravação passa por `js/store.js`. Para ter login/cadastro e sincronização,
crie outro adapter com os mesmos métodos (ex.: Supabase ou Firebase) e ative com `Store.use(adapter)`.

## Rodar localmente
`python3 -m http.server 8080` e abra http://localhost:8080
