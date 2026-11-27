# NEXCOLETAS 2.0 — SEGURANÇA, RBAC, RLS E LGPD

**Fase:** 01 — Fundação

---

## 1. Controle de Acesso Baseado em Papéis (RBAC)

O sistema implementa 10 perfis distintos definidos no tipo `public.app_role`:

- **Perfis Externos / Operacionais:**
  - `CUSTOMER`: Cliente pessoa física / consumidor.
  - `NEXDRIVER`: Operador logístico parceiro.
  - `NEXPARTNER`: Afiliado e parceiro comercial.
  - `BUSINESS`: Conta empresarial B2B e seus representantes.
- **Perfis Administrativos Internos (`NexColetas Control`):**
  - `SUPERADMIN`: Controle total da plataforma e gestão de roles.
  - `ADMIN`: Gestão operacional, aprovação cadastral e configurações.
  - `FINANCIAL`: Gestão do `NexPay`, conciliação, repasses e aprovação de saques.
  - `OPERATIONAL`: Monitoramento de mapa, `NexDispatch` e `NexVerify`.
  - `SUPPORT`: Atendimento humano nas filas do `NexSupport`.
  - `ANALYST`: Acesso somente-leitura a indicadores, relatórios e auditoria.

### Prevenção contra Escalonamento de Privilégios
- O trigger `public.handle_new_auth_user()` atribui exclusivamente a role `CUSTOMER` no momento do cadastro.
- A tabela `public.user_roles` possui política RLS que permite ao usuário autenticado apenas `SELECT` sobre seus próprios registros (`auth.uid() = user_id`). Operações de `INSERT`, `UPDATE` e `DELETE` em `user_roles` são restritas a `SUPERADMIN` ou ao backend via `service_role`.

---

## 2. Estratégia Row Level Security (RLS)

1. **Sem uso indiscriminado de `FORCE ROW LEVEL SECURITY`**:
   - Todas as tabelas públicas possuem `ALTER TABLE ... ENABLE ROW LEVEL SECURITY;`.
   - `FORCE ROW LEVEL SECURITY` não é aplicado indiscriminadamente para garantir que triggers internas (`SECURITY DEFINER` com `SET search_path = public`) e rotinas transacionais do backend operem de maneira previsível e segura.
2. **Isolamento Financeiro (`NexPay`)**:
   - As tabelas `wallets`, `wallet_transactions`, `ledger_entries`, `driver_debts`, `debt_compensations`, `payments`, `withdrawals` e `settlements` concedem ao titular (`owner_user_id = auth.uid()`) **exclusivamente permissão `SELECT`**.
   - Nenhuma escrita financeira pode ser executada diretamente pelo cliente frontend.

---

## 3. Isolamento de Buckets no Supabase Storage e LGPD

Todos os 6 buckets oficiais são provisionados com `public = false`:

| Bucket | Limite | MIME Types Permitidos | Política de Acesso |
| :--- | :--- | :--- | :--- |
| `user-avatars` | 2 MB | `image/jpeg`, `image/png`, `image/webp` | Privado; escrita na pasta `auth.uid()`. |
| `driver-documents` | 10 MB | `image/jpeg`, `image/png`, `image/webp`, `application/pdf` | Estritamente privado (LGPD); titular e analistas `NexVerify`. |
| `business-documents` | 10 MB | `image/jpeg`, `image/png`, `image/webp`, `application/pdf` | Estritamente privado; empresa titular e Administração. |
| `service-attachments` | 8 MB | `image/jpeg`, `image/png`, `image/webp` | Privado; cliente solicitante, operador atribuído e operação. |
| `delivery-proofs` | 8 MB | `image/jpeg`, `image/png`, `image/webp` | Privado; upload do operador atribuído, leitura do cliente e Admin. |
| `support-attachments` | 10 MB | `image/jpeg`, `image/png`, `image/webp`, `application/pdf` | Privado; participante do chamado e atendentes `NexSupport`. |

---

## 4. Proteção de Credenciais

- A `SUPABASE_SERVICE_ROLE_KEY` é lida exclusivamente em `apps/api/config/env.ts` e utilizada em `apps/api/lib/supabaseAdmin.ts`.
- O filtro `redactSensitiveText()` em `apps/api/middleware/errorHandler.ts` remove qualquer padrão de chave (`sb_secret_*`, `sb_publishable_*`, JWTs) antes de registrar logs ou retornar mensagens de erro.
