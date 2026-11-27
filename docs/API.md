# NEXCOLETAS 2.0 — ESPECIFICAÇÃO DA API REST (FASE 01 — FUNDAÇÃO)

Base URL local e container: `http://localhost:3000/api`

---

## 1. Endpoints de Diagnóstico, Infraestrutura e Governança

### `GET /api/health`
Executa verificação em tempo real das variáveis de ambiente e realiza consultas reais ao **Supabase PostgREST**, **Supabase Auth Admin** e **Supabase Storage** (sem jamais expor chaves ou segredos).

**Resposta `200 OK`:**
- `status`: `'healthy' | 'degraded' | 'error'`
- `environment`: indicadores booleanos de presença e validade das variáveis `SUPABASE_*` e `VITE_SUPABASE_*`.
- `supabase`:
  - `postgrestConnected`: `boolean`
  - `postgrestHttpStatus`: `number`
  - `authAdminConnected`: `boolean`
  - `storageConnected`: `boolean`
  - `bucketsConfiguredCount`: quantidade de buckets privados confirmados (`6/6`).
  - `schemaReadiness`: contagem de tabelas planejadas vs. tabelas já implantadas no PostgreSQL remoto.

---

### `POST /api/storage/ensure-buckets`
Verifica e provisiona idempotentemente os 6 buckets privados obrigatórios no Supabase Storage (`user-avatars`, `driver-documents`, `business-documents`, `service-attachments`, `delivery-proofs`, `support-attachments`).

---

### `GET /api/system/migrations`
Lista todas as 7 migrations SQL versionadas (`0001` a `0007`), o script de seed da Base Operacional de Manhuaçu/MG (`0001_manhuacu_operational_base.sql`), o script SQL consolidado não-destrutivo e o estado de implantação de cada uma das 76 tabelas no projeto Supabase.

---

### `GET /api/system/docs`
Retorna o conteúdo atualizado dos 6 documentos arquiteturais oficiais (`ARCHITECTURE.md`, `DATABASE.md`, `SECURITY.md`, `API.md`, `DEPLOYMENT.md`, `TESTING.md`).

---

## 2. Endpoints de Segurança RBAC, Cobertura Regional e Autenticação

### `GET /api/rbac/matrix`
Retorna a matriz oficial de permissões para os 10 perfis RBAC, parâmetros da Base Operacional de Manhuaçu/MG e regra ilustrativa de liquidação financeira em centavos inteiros.

### `POST /api/rbac/evaluate`
Valida via Zod (`RbacCheckRequestSchema`) se um conjunto de perfis possui determinada permissão e verifica as travas contra auto-atribuição de privilégios administrativos.

### `POST /api/coverage/evaluate`
Valida via Zod (`CoverageCheckRequestSchema`) se uma coordenada e município atendem simultaneamente às duas condições da Seção 1.2:
1. Distância geodésica $\le 100\text{ km}$ da Base Operacional de Manhuaçu (`-20.2572, -42.0336`).
2. Município explicitamente habilitado na tabela operacional.

### `GET /api/auth/me`
Rota protegida pelo middleware `requireAuth`. Exige header `Authorization: Bearer <supabase_access_token>`. Valida o token junto ao Supabase Auth e retorna o usuário autenticado e suas roles ativas carregadas no servidor.

### `GET /api/admin/audit-check`
Rota protegida por `requireAuth` + `requirePermission('admin:audit_read')`. Retorna `401 Unauthorized` sem token válido e `403 Forbidden` caso o usuário autenticado não possua permissão de auditoria administrativa.
