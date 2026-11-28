# Conta Clara — mapa da aplicação e blueprint de evolução

Aplicação web responsiva para organização financeira pessoal. A interface é em português (Brasil), usa valores em BRL e autenticação por usuário.

## 1. Stack confirmada

- React 19 e TypeScript.
- TanStack Start / TanStack Router para a aplicação e rotas.
- Recharts para gráficos.
- lucide-react para ícones.
- Supabase Auth e API REST para persistência e isolamento por usuário.
- Vite para desenvolvimento e build.

## 2. Mapa de arquivos principais

| Caminho | Responsabilidade |
| --- | --- |
| `src/routes/__root.tsx` | Shell HTML, metadados, folha de estilos global, QueryClient e tratamento de erros/404. |
| `src/routes/index.tsx` | Tela principal, autenticação, navegação entre áreas, cálculos e módulos financeiros. |
| `src/components/AuthScreen.tsx` | Interface de entrada/criação de conta. |
| `src/lib/supabase-rest.ts` | Sessão, autenticação e operações de dados no Supabase. |
| `src/styles.css` | Estilos globais, responsividade, identidade visual, animações e temas. |
| `package.json` | Dependências e comandos de desenvolvimento, lint, teste e build. |
| `AGENTS.md` | Regras de colaboração e sincronização com Lovable. |

## 3. Mapa funcional

- **Visão geral:** saldo, receitas, despesas, orçamento, fluxo financeiro e movimentações recentes.
- **Relatórios:** evolução mensal, distribuição por categoria, histórico de orçamentos, alertas de variação e exportação/ impressão.
- **Transações:** cadastro, edição, exclusão, pesquisa e filtros.
- **Planejamento:** orçamentos, metas, calendário financeiro, dívidas, patrimônio, investimentos, rendimentos, renda passiva, independência financeira e aposentadoria.
- **Recorrências:** lançamentos periódicos, ativação/pausa e próximas ocorrências.
- **Configurações:** perfil, senha, backup/restauração e saída da conta.
- **Marketing e autenticação:** página pública de apresentação e fluxo existente de autenticação.

## 4. Dados e segurança

A aplicação utiliza Supabase para autenticação e persistência de dados financeiros. As tabelas já utilizadas incluem transações, metas, recorrências, orçamentos por categoria e dados financeiros agregados por usuário. As políticas RLS devem continuar restringindo cada registro ao usuário autenticado.

Alguns módulos também mantêm cópias locais por usuário para recuperação e experiência offline/rápida. Alterações visuais não devem apagar, renomear ou sobrescrever essas chaves nem modificar o schema do banco.

## 5. Blueprint de experiência (30 minutos de planejamento)

1. **0–5 min — identidade:** consolidar paleta verde, tipografia, contraste, cartões e superfícies.
2. **5–10 min — gráficos:** animações curtas, sem distorcer valores ou eixos; respeitar preferência por movimento reduzido.
3. **10–15 min — tema escuro:** alternância acessível, persistência por usuário e contraste de formulários, tabelas, gráficos e modais.
4. **15–20 min — navegação:** transições discretas, estado ativo claro e comportamento mobile preservado.
5. **20–25 min — estados:** mensagens vazias úteis e skeletons apenas durante carregamento real.
6. **25–30 min — documentação:** revisar fluxos, arquivos, persistência, acessibilidade e checklist de publicação.

## 6. Padrões de qualidade

- Não inserir dados demonstrativos nas contas reais.
- Não apagar funcionalidades, transações ou dados existentes.
- Preservar RLS e o isolamento entre usuários.
- Garantir layout mobile e desktop.
- Usar rótulos acessíveis e foco visível.
- Respeitar `prefers-reduced-motion`.
- Não declarar build ou testes como aprovados sem execução comprovada.
- Mudanças de banco devem seguir o fluxo do Lovable/Supabase; não editar migrations geradas manualmente.

## 7. Comandos do projeto

- `npm run dev` — ambiente local.
- `npm run build` — build de produção.
- `npm run lint` — análise estática.
- `npm test` — testes automatizados.
