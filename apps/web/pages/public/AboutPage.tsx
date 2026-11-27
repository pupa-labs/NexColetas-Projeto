import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Database, Lock, MapPin, ShieldCheck, Wallet } from 'lucide-react';
import { VerifiedBadge } from '../../components/ui/VerifiedBadge.tsx';

export const AboutPage: React.FC = () => {
  return (
    <div className="space-y-12">
      {/* Cabeçalho Institucional */}
      <section className="bg-white border border-neutral-200 rounded-2xl p-6 sm:p-10 space-y-4">
        <p className="text-xs font-semibold text-[#166534]">Sobre a NexColetas</p>
        <h1
          className="text-3xl sm:text-4xl font-bold text-[#0B2E1E] tracking-tight max-w-3xl"
          style={{ textWrap: 'balance' }}
        >
          Conectando logística regional com tecnologia, segurança e transparência.
        </h1>
        <p className="text-base text-neutral-600 leading-relaxed max-w-3xl">
          A <strong className="text-[#0B2E1E]">NexColetas 2.0 — Sua coleta. Nossa conexão.</strong> nasceu para modernizar o transporte de encomendas, documentos e mercadorias a partir de Manhuaçu/MG e municípios da região em um raio operacional configurável de até 100 km.
        </p>
      </section>

      {/* Pilares da Operação */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-3">
          <div className="w-10 h-10 rounded-lg bg-[#F1FDF4] text-[#0B2E1E] flex items-center justify-center">
            <MapPin className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-bold text-[#0B2E1E]">Foco regional com expansão controlada</h2>
          <p className="text-sm text-neutral-600 leading-relaxed">
            Diferente de soluções genéricas desconectadas da realidade do interior mineiro, operamos com base dedicada em Manhuaçu/MG e ativação individual de cada município atendido dentro do raio de até 100 km, garantindo qualidade antes de escalar.
          </p>
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-3">
          <div className="w-10 h-10 rounded-lg bg-[#F1FDF4] text-[#0B2E1E] flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h2 className="text-lg font-bold text-[#0B2E1E]">Verificação rigorosa (NexVerify)</h2>
            <VerifiedBadge isVerified entityType="NEXDRIVER" compact />
          </div>
          <p className="text-sm text-neutral-600 leading-relaxed">
            Operadores parceiros e contas empresariais passam por análise documental auditável. Documentos são armazenados em buckets privados e o selo NexColetas Verificado é exibido exclusivamente após aprovação completa.
          </p>
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-3">
          <div className="w-10 h-10 rounded-lg bg-[#F1FDF4] text-[#0B2E1E] flex items-center justify-center">
            <Wallet className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-bold text-[#0B2E1E]">Integridade financeira (NexPay)</h2>
          <p className="text-sm text-neutral-600 leading-relaxed">
            Todos os valores são registrados em centavos inteiros em um livro-razão (ledger) imutável e auditável. Pagamentos via Pix e cartão são liquidados exclusivamente no backend via Mercado Pago, sem confirmações fictícias.
          </p>
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-3">
          <div className="w-10 h-10 rounded-lg bg-[#F1FDF4] text-[#0B2E1E] flex items-center justify-center">
            <Lock className="w-5 h-5" />
          </div>
          <h2 className="text-lg font-bold text-[#0B2E1E]">Privacidade, RBAC e conformidade LGPD</h2>
          <p className="text-sm text-neutral-600 leading-relaxed">
            Cada perfil (Cliente, NexDriver, Empresa B2B, NexPartner, Suporte e Administração) possui permissões estritas no servidor e políticas de isolamento em banco de dados (RLS), protegendo dados pessoais e documentos.
          </p>
        </div>
      </section>

      {/* Ecossistema Integrado */}
      <section className="bg-[#0B2E1E] text-white rounded-2xl p-6 sm:p-10 space-y-6">
        <div className="space-y-2 max-w-2xl">
          <p className="text-xs font-semibold text-[#22C55E]">Arquitetura SaaS de ponta a ponta</p>
          <h2 className="text-2xl font-bold tracking-tight">
            Módulos que compõem a plataforma NexColetas 2.0
          </h2>
          <p className="text-sm text-[#F1FDF4]/85 leading-relaxed">
            Nossa plataforma está sendo construída em fases independentes e auditáveis, integrando operação, finanças, verificação documental e atendimento em um único ecossistema.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-sm">
          {[
            { name: 'NexDriver', desc: 'Aplicativo operacional para operadores parceiros com ofertas, rotas e carteira.' },
            { name: 'NexPay', desc: 'Carteira digital, ledger imutável em centavos e integração backend Mercado Pago.' },
            { name: 'NexVerify', desc: 'Envio privado de documentos, revisão administrativa e emissão do Selo Verificado.' },
            { name: 'NexDispatch', desc: 'Distribuição inteligente por município habilitado, categoria e elegibilidade.' },
            { name: 'NexPartners', desc: 'Programa de afiliados com campanhas configuráveis e saque semanal Pix.' },
            { name: 'NexSupport & Control', desc: 'Atendimento departamentalizado e governança administrativa auditável.' },
          ].map((mod) => (
            <div key={mod.name} className="bg-white/10 border border-white/15 rounded-xl p-4 space-y-1">
              <h3 className="font-bold text-white">{mod.name}</h3>
              <p className="text-xs text-[#F1FDF4]/85 leading-relaxed">{mod.desc}</p>
            </div>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 pt-2">
          <Link
            to="/cobertura"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#0B2E1E] bg-[#22C55E] hover:bg-white rounded-lg transition-colors whitespace-nowrap"
          >
            <span>Consultar Cobertura Regional</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
          <Link
            to="/como-funciona"
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/25 rounded-lg transition-colors whitespace-nowrap"
          >
            <Database className="w-4 h-4" />
            <span>Ver Como Funciona</span>
          </Link>
        </div>
      </section>
    </div>
  );
};
