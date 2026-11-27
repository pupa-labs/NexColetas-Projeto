# NEXCOLETAS 2.0 — ARQUITETURA GERAL DO SISTEMA

**Versão:** 2.0.0  
**Fase Atual:** Fase 01 — Fundação  
**Região Inicial:** Manhuaçu, Minas Gerais, Brasil (Raio Operacional Configurável até 100 km)  
**Moeda:** Real Brasileiro (`BRL` — armazenado exclusivamente em centavos inteiros `BIGINT`)  
**Fuso Horário:** `America/Sao_Paulo`

---

## 1. Visão Arquitetural

A **NexColetas 2.0** é uma plataforma SaaS regional de logística, coletas e entregas estruturada em camadas independentes, separando responsabilidades entre aplicação cliente, API transacional, banco de dados PostgreSQL, autenticação, armazenamento seguro de documentos e motores especializados (`NexDispatch`, `NexVerify`, `NexPay`, `NexPartners`, `NexSupport` e `NexColetas Control`).

### 1.1. Infraestrutura Oficial Exclusiva

- **Banco de Dados:** Supabase PostgreSQL (com Row Level Security ativo e migrations SQL versionadas).
- **Autenticação:** Supabase Auth (única fonte de identidade; sem autenticação duplicada).
- **Armazenamento:** Supabase Storage (buckets privados com URLs assinadas e validação de MIME/tamanho).
- **Tempo Real:** Supabase Realtime (atualizações de status de coletas, disponibilidade e suporte).
- **Backend Principal:** Node.js + Express + TypeScript + Zod.
- **Frontend:** React 19 + TypeScript + Vite + Tailwind CSS + TanStack Query + React Hook Form.

---

## 2. Organização Modular do Repositório

```text
nexcoletas-platform/
├── apps/
│   ├── web/                  # Aplicação Frontend React 19 + TypeScript
│   │   ├── components/       # Componentes modulares do Console e Plataforma
│   │   ├── context/          # Contexto de Sessão Supabase Auth
│   │   ├── lib/              # Inicialização do cliente Supabase Frontend (Anon Key)
│   │   └── pages/            # Visualizações da Fase 01 — Fundação
│   └── api/                  # API Backend Node.js + Express + TypeScript
│       ├── config/           # Validação de variáveis de ambiente
│       ├── lib/              # Clientes Supabase Admin (Service Role) e User-Scoped
│       ├── middleware/       # Auth JWT, RBAC, Validação Zod e Tratamento de Erros
│       ├── routes/           # Endpoints REST (/api/health, /api/system/*, /api/rbac/*)
│       └── services/         # Serviços de conectividade real, Storage e Migrations
├── shared/
│   ├── constants/            # Identidade visual, Base Manhuaçu, Matriz RBAC e Catálogo de Tabelas
│   ├── schemas/              # Schemas Zod e regras puras (Cobertura 100 km, Centavos BRL, RBAC)
│   └── types/                # Contratos TypeScript compartilhados entre Frontend e Backend
├── supabase/
│   ├── migrations/           # Migrations SQL versionadas e idempotentes (0001 a 0007)
│   └── seed/                 # Seed não-destrutivo da Base Operacional de Manhuaçu/MG
├── docs/                     # Documentação Oficial (ARCHITECTURE, DATABASE, SECURITY, API, DEPLOYMENT, TESTING)
└── tests/                    # Testes automatizados unitários e de integração real com Supabase
```

---

## 3. Separação de Responsabilidades (Fronteiras de Segurança)

1. **Frontend (`apps/web`)**:
   - Consome apenas `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY`.
   - Nunca realiza cálculos financeiros definitivos, confirmações de pagamento, escrita direta em carteiras (`wallets`, `ledger_entries`) ou alteração de roles (`user_roles`).
2. **Backend (`apps/api`)**:
   - Detém exclusivamente a `SUPABASE_SERVICE_ROLE_KEY` em memória do servidor Node.js.
   - Executa toda operação sensível: precificação dinâmica, distribuição `NexDispatch`, emissão de selos `NexVerify`, conciliação de webhooks Mercado Pago, lançamentos no ledger imutável `NexPay` e gravação de logs de auditoria (`admin_audit_logs`).
