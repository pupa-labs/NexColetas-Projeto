# NEXCOLETAS 2.0 — ESTRATÉGIA DE TESTES E QUALIDADE (FASE 01)

**Executor de Testes:** Node.js Built-in Test Runner via `tsx --test` (`tests/foundation.test.ts`)

---

## 1. Escopo dos Testes da Fase 01 — Fundação

1. **Validação de Variáveis e Conectividade Real Supabase**:
   - Verifica presença e formato HTTPS de `SUPABASE_URL` e `VITE_SUPABASE_URL`.
   - Verifica distinção entre `SUPABASE_ANON_KEY` e `SUPABASE_SERVICE_ROLE_KEY`.
   - Executa consulta real ao PostgREST (`/rest/v1/`), Supabase Auth Admin e Supabase Storage (`listBuckets`), confirmando os 6 buckets privados criados no projeto.
2. **Regras RBAC e Prevenção de Escalonamento de Privilégios**:
   - Verifica que `CUSTOMER`, `NEXDRIVER`, `NEXPARTNER` e `BUSINESS` possuem apenas permissões do seu domínio e nunca permissões administrativas (`admin:roles_manage`, `wallet:manage_all`).
   - Verifica que `canAssignRole()` bloqueia qualquer tentativa de auto-atribuição de `ADMIN` ou `SUPERADMIN` por usuários não-superadministradores.
3. **Regras Financeiras em Centavos Inteiros (`NexPay`)**:
   - Valida que valores em ponto flutuante (ex.: `19.99`) são rejeitados pelo `MonetaryCentsSchema` e `formatCentsToBRL`.
   - Valida o cálculo exato de comissão e geração de dívida em espécie (`R$ 100,00 = 10000 centavos`, comissão `10% = 1000 bps` $\rightarrow$ dívida de `1000 centavos / R$ 10,00`).
4. **Regras de Cobertura Regional (Manhuaçu/MG — Raio 100 km)**:
   - Confirma que municípios habilitados dentro de 100 km (Manhuaçu, Manhumirim, Reduto, Simonésia, Matipó, Abre Campo) são aprovados.
   - Confirma que municípios dentro de 100 km mas ainda não habilitados (ex.: Caratinga, Carangola) são recusados (cumprindo a Seção 1.2).
   - Confirma que coordenadas fora do raio de 100 km (ex.: Belo Horizonte) são recusadas.
5. **Integridade e Não-Destrutividade das Migrations SQL**:
   - Inspeciona todos os arquivos em `supabase/migrations/*.sql` garantindo a ausência de `DROP TABLE` ou `TRUNCATE` e a presença das 76 tabelas planejadas.
6. **Segurança dos Endpoints da API Express**:
   - Testa `GET /api/health`, `GET /api/auth/me` (bloqueio `401` sem JWT e com JWT forjado) e `GET /api/admin/audit-check` (bloqueio `401`).
