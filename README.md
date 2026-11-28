# Conta Clara — painel financeiro pessoal

Aplicação web responsiva para organizar entradas, despesas e orçamento mensal.

## Recursos
- Resumo de saldo, entradas, saídas e economia mensal.
- Gráfico de fluxo financeiro e acompanhamento de orçamento.
- Cadastro, edição, exclusão, busca e filtro de transações.
- Exportação das movimentações em CSV.
- Interface adaptada para celular e computador.

## Desenvolvimento
O projeto usa React, TanStack Router, Recharts e lucide-react. Instale as dependências com `npm install` e inicie o ambiente com `npm run dev`.

## Armazenamento e próximos passos
As transações desta versão são salvas no `localStorage` do navegador e ficam neste dispositivo. O saldo inicial e os valores históricos do gráfico são demonstrativos. Esta versão ainda não inclui autenticação, banco de dados compartilhado nem sincronização entre dispositivos. Para uso real multiusuário, será necessário integrar um backend e persistir os dados com segurança.
