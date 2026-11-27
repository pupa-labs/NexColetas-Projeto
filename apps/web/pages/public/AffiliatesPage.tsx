import React from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CalendarClock,
  Check,
  Link2,
  ShieldCheck,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';

const COMMISSION_MODELS = [
  {
    code: 'CTA',
    title: 'Comissão por Ação Qualificada',
    description:
      'Remuneração definida por cadastro e primeira coleta concluída por usuários ou empresas indicados dentro da janela de atribuição.',
  },
  {
    code: 'REV',
    title: 'Participação Recorrente (Revenue Share)',
    description:
      'Percentual configurável sobre a receita elegível gerada pelas coletas concluídas dos indicados vinculados ao afiliado.',
  },
  {
    code: 'HÍBRIDO',
    title: 'Modelo Híbrido Configurável',
    description:
      'Combina bonificação inicial qualificada com participação recorrente, conforme campanhas ativas gerenciadas pela administração.',
  },
];

export const AffiliatesPage: React.FC = () => {
  return (
    <div className="space-y-12">
      {/* Cabeçalho NexPartners */}
      <section className="bg-[#0B2E1E] text-white rounded-2xl p-6 sm:p-10 space-y-5">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#22C55E]">
          <Users className="w-4 h-4" />
          <span>Programa de Afiliados — NexPartners</span>
        </div>
        <h1
          className="text-3xl sm:text-4xl font-bold tracking-tight max-w-3xl"
          style={{ textWrap: 'balance' }}
        >
          Indique clientes e empresas na região de Manhuaçu/MG e acompanhe cada conversão com auditoria real
        </h1>
        <p className="text-base text-[#F1FDF4]/90 leading-relaxed max-w-2xl">
          Parceiros comerciais, criadores locais e representantes podem divulgar a NexColetas 2.0 com link e código exclusivo, acompanhamento de cliques e carteira de comissões integrada ao NexPay.
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Link
            to="/cadastro?perfil=afiliado"
            className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0B2E1E] bg-[#22C55E] hover:bg-white rounded-xl transition-colors whitespace-nowrap"
          >
            <span>Participar do NexPartners</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/contato"
            className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/25 rounded-xl transition-colors whitespace-nowrap"
          >
            <span>Falar sobre parcerias comerciais</span>
          </Link>
        </div>
      </section>

      {/* Modelos Configuráveis */}
      <section className="space-y-6">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-semibold text-[#166534]">Flexibilidade comercial</p>
          <h2 className="text-2xl font-bold text-[#0B2E1E] tracking-tight">
            Modelos de comissão configuráveis pela administração
          </h2>
          <p className="text-sm text-neutral-600">
            Todas as taxas, percentuais, janelas de atribuição e campanhas são configuráveis pelo painel administrativo NexColetas Control, com histórico de versões que protege transações já consolidadas.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {COMMISSION_MODELS.map((model) => (
            <div key={model.code} className="bg-white border border-neutral-200 rounded-xl p-6 space-y-3">
              <div className="font-mono text-xs font-bold text-[#166534]">{model.code}</div>
              <h3 className="text-base font-bold text-[#0B2E1E]">{model.title}</h3>
              <p className="text-sm text-neutral-600 leading-relaxed">{model.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Regras Oficiais de Saque e Antifraude */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-white border border-neutral-200 rounded-2xl p-6 sm:p-8 space-y-5">
          <div className="flex items-center gap-2 text-[#0B2E1E]">
            <Wallet className="w-5 h-5 text-[#166534]" />
            <h2 className="text-xl font-bold">Regras oficiais de saque de afiliados</h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-[#F8FAF9] border border-neutral-200 rounded-xl p-4 space-y-1">
              <p className="text-xs text-neutral-500">Valor mínimo</p>
              <p className="text-xl font-bold text-[#0B2E1E] font-mono tabular-nums">R$ 50,00</p>
              <p className="text-xs text-neutral-600">5.000 centavos disponíveis</p>
            </div>
            <div className="bg-[#F8FAF9] border border-neutral-200 rounded-xl p-4 space-y-1">
              <p className="text-xs text-neutral-500">Frequência máxima</p>
              <p className="text-xl font-bold text-[#0B2E1E]">1x por semana</p>
              <p className="text-xs text-neutral-600">Trava por semana de referência</p>
            </div>
            <div className="bg-[#F8FAF9] border border-neutral-200 rounded-xl p-4 space-y-1">
              <p className="text-xs text-neutral-500">Meio de repasse</p>
              <p className="text-xl font-bold text-[#0B2E1E]">Pix manual</p>
              <p className="text-xs text-neutral-600">Sujeito a aprovação admin</p>
            </div>
          </div>

          <ul className="space-y-2 text-sm text-neutral-600">
            <li className="flex items-start gap-2">
              <Check className="w-4 h-4 text-[#166534] mt-0.5 shrink-0" />
              <span>A solicitação de saque é feita manualmente pelo afiliado no painel NexPartners e passa por validação financeira antes do pagamento via Pix.</span>
            </li>
            <li className="flex items-start gap-2">
              <Check className="w-4 h-4 text-[#166534] mt-0.5 shrink-0" />
              <span>Comissões somente são qualificadas após serviços realmente concluídos e confirmados no backend, protegendo contra estornos e autoindicação.</span>
            </li>
          </ul>
        </div>

        <div className="lg:col-span-5 bg-white border border-neutral-200 rounded-2xl p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2 text-[#0B2E1E]">
            <ShieldCheck className="w-5 h-5 text-[#166534]" />
            <h2 className="text-xl font-bold">Recursos do painel NexPartners</h2>
          </div>
          <ul className="space-y-3 text-sm text-neutral-700">
            <li className="flex items-start gap-2.5">
              <Link2 className="w-4 h-4 text-[#166534] mt-0.5 shrink-0" />
              <span>Link e código de indicação individuais vinculados ao seu perfil aprovado.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <TrendingUp className="w-4 h-4 text-[#166534] mt-0.5 shrink-0" />
              <span>Registro auditável de cliques, atribuições, indicações e conversões qualificadas.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <CalendarClock className="w-4 h-4 text-[#166534] mt-0.5 shrink-0" />
              <span>Extrato completo no ledger NexPay e trilha antifraude transparente.</span>
            </li>
          </ul>
          <p className="text-xs text-neutral-500 pt-2 border-t border-neutral-100">
            Nota: o painel funcional do afiliado será entregue na Etapa G, conectado ao banco Supabase e às regras reais de comissão.
          </p>
        </div>
      </section>
    </div>
  );
};
