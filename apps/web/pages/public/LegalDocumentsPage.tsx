import React from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, Cookie, FileText, Lock } from 'lucide-react';

export type LegalDocumentType = 'termos' | 'privacidade' | 'cookies';

interface LegalDocumentsPageProps {
  documentType: LegalDocumentType;
}

const LEGAL_CONTENT: Record<
  LegalDocumentType,
  {
    title: string;
    subtitle: string;
    version: string;
    icon: React.ComponentType<{ className?: string }>;
    sections: Array<{ heading: string; body: string }>;
  }
> = {
  termos: {
    title: 'Termos de Uso — NexColetas 2.0',
    subtitle:
      'Condições gerais de utilização da plataforma regional de intermediação, gerenciamento e operação de coletas e entregas.',
    version: 'Minuta Estrutural v2.0.0-draft',
    icon: FileText,
    sections: [
      {
        heading: '1. Objeto e posicionamento da plataforma',
        body: 'A NexColetas 2.0 atua como plataforma tecnológica regional de intermediação e gestão operacional entre clientes solicitantes, empresas B2B, operadores parceiros independentes (NexDrivers) e parceiros comerciais afiliados (NexPartners), iniciando na base operacional de Manhuaçu/MG com raio configurável de até 100 km e ativação explícita por município.',
      },
      {
        heading: '2. Elegibilidade, contas e verificação documental (NexVerify)',
        body: 'O acesso às áreas logadas exige conta autêntica via Supabase Auth e perfil compatível. Operadores parceiros e contas empresariais só podem atuar após aprovação administrativa dos documentos obrigatórios. O Selo NexColetas Verificado é concedido somente após aprovação integral e pode ser suspenso ou revogado em caso de vencimento ou irregularidade.',
      },
      {
        heading: '3. Precificação, pagamentos e carteira digital (NexPay)',
        body: 'Todas as cotações são exibidas previamente em Real Brasileiro (BRL), processadas internamente em centavos inteiros. Pagamentos digitais por Pix ou cartão são processados exclusivamente no backend via Mercado Pago. Quando habilitado pagamento em dinheiro ao operador, a obrigação de comissão da plataforma é registrada no livro-razão (ledger) imutável para compensação conforme regras vigentes.',
      },
      {
        heading: '4. Programa de afiliados (NexPartners)',
        body: 'Participantes aprovados recebem link e código de indicação sujeitos às campanhas configuráveis pela administração. Comissões são qualificadas somente após conclusão efetiva de serviços elegíveis, estando sujeitas a auditoria antifraude e estorno em caso de cancelamento. Solicitações de saque são realizadas manualmente via Pix, respeitando valor mínimo de R$ 50,00 e limite máximo de uma solicitação por semana.',
      },
      {
        heading: '5. Responsabilidades e conduta',
        body: 'É vedado o transporte de itens proibidos por lei, fraude documental, tentativa de escalonamento de privilégios ou uso indevido de dados de terceiros. A plataforma mantém trilha de auditoria administrativa e pode suspender contas em caso de violação.',
      },
    ],
  },
  privacidade: {
    title: 'Política de Privacidade e LGPD — NexColetas 2.0',
    subtitle:
      'Diretrizes de coleta, armazenamento seguro, finalidade, retenção e direitos dos titulares conforme a Lei nº 13.709/2018 (LGPD).',
    version: 'Minuta Estrutural v2.0.0-draft',
    icon: Lock,
    sections: [
      {
        heading: '1. Dados pessoais coletados e finalidade',
        body: 'Coletamos exclusivamente os dados estritamente necessários à operação logística, verificação de identidade, liquidação financeira e atendimento: dados cadastrais (nome, CPF/CNPJ, telefone, e-mail), endereços de coleta/entrega, documentos obrigatórios de operadores/empresas, comprovantes de entrega e registros de suporte.',
      },
      {
        heading: '2. Isolamento, segurança e armazenamento privado',
        body: 'A infraestrutura utiliza PostgreSQL no Supabase com Row Level Security (RLS), controle de acesso por função (RBAC) no servidor e seis buckets estritamente privados no Supabase Storage (user-avatars, driver-documents, business-documents, service-attachments, delivery-proofs e support-attachments), acessados apenas mediante autorização e URLs assinadas temporárias.',
      },
      {
        heading: '3. Dados de pagamento e localização',
        body: 'A NexColetas não armazena dados sensíveis de cartão de crédito, delegando a tokenização ao provedor Mercado Pago. Dados de localização de operadores são utilizados apenas durante serviços ativos e autorizados para fins de rastreamento operacional e segurança.',
      },
      {
        heading: '4. Direitos do titular (Art. 18 da LGPD)',
        body: 'O titular pode solicitar confirmação de tratamento, acesso, correção de dados incompletos, revogação de consentimentos opcionais e eliminação quando não houver obrigação legal ou regulatória de retenção (como registros fiscais, contábeis do ledger e auditoria de segurança).',
      },
    ],
  },
  cookies: {
    title: 'Política de Cookies — NexColetas 2.0',
    subtitle:
      'Transparência sobre cookies estritamente necessários, sessão de autenticação e armazenamento local do Aplicativo Web (PWA).',
    version: 'Minuta Estrutural v2.0.0-draft',
    icon: Cookie,
    sections: [
      {
        heading: '1. O que são cookies e armazenamento local',
        body: 'Cookies e tecnologias equivalentes do navegador (como armazenamento local e cache do shell PWA) são pequenos arquivos usados para manter sua sessão autenticada, preservar preferências essenciais de interface e oferecer carregamento rápido em dispositivos móveis e desktop.',
      },
      {
        heading: '2. Categorias utilizadas na NexColetas 2.0',
        body: 'Utilizamos cookies estritamente necessários para autenticação segura (Supabase Auth), proteção contra fraudes, atribuição válida de links de indicação do programa NexPartners (dentro da janela configurada) e preferências técnicas de navegação.',
      },
      {
        heading: '3. Limite de funcionamento offline (PWA)',
        body: 'O cache PWA restringe-se ao shell visual e conteúdos públicos não sensíveis. Nenhuma transação financeira, confirmação de pagamento ou operação administrativa é autorizada offline.',
      },
      {
        heading: '4. Gerenciamento pelo usuário',
        body: 'Você pode gerenciar ou limpar cookies diretamente nas configurações do seu navegador. A desativação de cookies estritamente necessários pode impedir o login e o uso das áreas autenticadas da plataforma.',
      },
    ],
  },
};

export const LegalDocumentsPage: React.FC<LegalDocumentsPageProps> = ({ documentType }) => {
  const doc = LEGAL_CONTENT[documentType];
  const Icon = doc.icon;

  return (
    <div className="space-y-8">
      {/* Navegação entre os 3 documentos legais */}
      <div className="flex flex-wrap items-center gap-2">
        <Link
          to="/termos-de-uso"
          className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
            documentType === 'termos'
              ? 'bg-[#0B2E1E] text-white'
              : 'bg-white border border-neutral-200 text-neutral-700 hover:border-[#166534]'
          }`}
        >
          Termos de Uso
        </Link>
        <Link
          to="/privacidade"
          className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
            documentType === 'privacidade'
              ? 'bg-[#0B2E1E] text-white'
              : 'bg-white border border-neutral-200 text-neutral-700 hover:border-[#166534]'
          }`}
        >
          Política de Privacidade (LGPD)
        </Link>
        <Link
          to="/cookies"
          className={`px-3.5 py-2 text-xs font-semibold rounded-lg transition-colors ${
            documentType === 'cookies'
              ? 'bg-[#0B2E1E] text-white'
              : 'bg-white border border-neutral-200 text-neutral-700 hover:border-[#166534]'
          }`}
        >
          Política de Cookies
        </Link>
      </div>

      {/* Cabeçalho do Documento */}
      <section className="bg-white border border-neutral-200 rounded-2xl p-6 sm:p-10 space-y-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#166534]">
          <Icon className="w-4 h-4" />
          <span>{doc.version}</span>
          <span aria-hidden="true">·</span>
          <span>Manhuaçu/MG — Brasil</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold text-[#0B2E1E] tracking-tight">
          {doc.title}
        </h1>
        <p className="text-sm sm:text-base text-neutral-600 leading-relaxed max-w-3xl">
          {doc.subtitle}
        </p>

        {/* Aviso obrigatório conforme Seção 3 do MARKUP_FUNCIONAL_COMPLETO.md */}
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 flex items-start gap-3 text-xs text-amber-900">
          <AlertTriangle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
          <span>
            <strong>Aviso de versionamento e governança jurídica:</strong> este documento estrutural representa a minuta técnica alinhada à arquitetura NexColetas 2.0 e deve ser formalmente revisado e aprovado por assessoria jurídica antes da publicação comercial definitiva.
          </span>
        </div>
      </section>

      {/* Cláusulas */}
      <section className="bg-white border border-neutral-200 rounded-2xl p-6 sm:p-10 space-y-6">
        {doc.sections.map((section) => (
          <article key={section.heading} className="space-y-2 border-b border-neutral-100 last:border-0 pb-6 last:pb-0">
            <h2 className="text-base sm:text-lg font-bold text-[#0B2E1E]">{section.heading}</h2>
            <p className="text-sm text-neutral-700 leading-relaxed">{section.body}</p>
          </article>
        ))}
      </section>
    </div>
  );
};
