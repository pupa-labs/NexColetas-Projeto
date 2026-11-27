# NEXCOLETAS 2.0 — GUIA DE DEPLOY E AMBIENTES (SUPABASE + HOSTINGER)

**Fase:** 01 — Fundação

---

## 1. Variáveis de Ambiente Obrigatórias

Configure as variáveis abaixo no ambiente do servidor Node.js (Hostinger / Google AI Studio Secrets):

```dotenv
NODE_ENV="production"
PORT="3000"
TIMEZONE="America/Sao_Paulo"
CURRENCY="BRL"

# Servidor Backend (Privado)
SUPABASE_URL="https://SEU_PROJETO.supabase.co"
SUPABASE_ANON_KEY="SUA_CHAVE_PUBLICA_ANON"
SUPABASE_SERVICE_ROLE_KEY="SUA_CHAVE_SECRETA_SERVICE_ROLE"

# Frontend Build (Vite)
VITE_SUPABASE_URL="https://SEU_PROJETO.supabase.co"
VITE_SUPABASE_ANON_KEY="SUA_CHAVE_PUBLICA_ANON"
```

---

## 2. Aplicação das Migrations SQL no Projeto Supabase

Como a plataforma utiliza um único projeto Supabase compartilhado:

1. Acesse o **Supabase Dashboard** do projeto -> menu **SQL Editor**.
2. Copie o conteúdo das migrations em `supabase/migrations/0001_extensions_and_enums.sql` até `0007_rls_policies_and_storage.sql` (ou utilize o botão **"Copiar SQL Consolidado Não-Destrutivo"** disponível no Console de Fundação da aplicação em `/`).
3. Execute o script no **SQL Editor** e, em seguida, execute `supabase/seed/0001_manhuacu_operational_base.sql`.
4. Clique em **"Revalidar Conectividade"** no Console da NexColetas 2.0 para confirmar `76/76` tabelas ativas via `GET /api/health`.

> **Segurança de Dados:** Nenhum script contém `DROP TABLE`, `TRUNCATE` ou remoção de colunas. Todas as instruções são idempotentes (`IF NOT EXISTS` / `ON CONFLICT DO NOTHING`).

---

## 3. Execução Local e Build para Hostinger

```bash
# 1. Instalar dependências
npm install

# 2. Executar testes automatizados da Fase 01
npm test

# 3. Verificar tipagem TypeScript
npm run lint

# 4. Iniciar servidor integrado em desenvolvimento (porta 3000)
npm run dev

# 5. Gerar bundle de produção do frontend
npm run build

# 6. Iniciar servidor Node.js em produção
npm start
```
