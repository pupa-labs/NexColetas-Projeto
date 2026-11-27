import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Check,
  FileCheck2,
  Headphones,
  Layers,
  MapPin,
  ReceiptText,
  Users,
} from 'lucide-react';
import { VerifiedBadge } from '../../components/ui/VerifiedBadge.tsx';
import b2bLogisticsImg from '../../../../src/assets/images/b2b_enterprise_logistics_1795738115438.jpg';

const B2B_CAPABILITIES = [
  {
    icon: Users,
    title: 'Múltiplos membros e permissões',
    description:
      'Cadastre colaboradores e gestores vinculados ao mesmo CNPJ, mantendo controle sobre quem solicita e quem acompanha os pedidos.',
  },
  {
    icon: MapPin,
    title: 'Múltiplos endereços operacionais',
    description:
      'Salve matriz, filiais, depósitos e pontos recorrentes de entrega dentro dos municípios habilitados da região de Manhuaçu/MG.',
  },
  {
    icon: FileCheck2,
    title: 'Verificação documental de CNPJ',
    description:
      'Documentos societários enviados em bucket privado no Supabase Storage e auditados pela equipe NexVerify.',
  },
  {
    icon: ReceiptText,
    title: 'Tabela corporativa e relatórios',
    description:
      'Condições comerciais configuráveis pelo administrador NexColetas, histórico completo de coletas, comprovantes e faturamento.',
  },
  {
    icon: Layers,
    title: 'Operadores preferenciais e direcionamento',
    description:
      'Possibilidade de direcionamento operacional organizado pelo motor NexDispatch, sempre restrito a operadores ativos e verificados.',
  },
  {
    icon: Headphones,
    title: 'Suporte empresarial (NexSupport)',
    description:
      'Canal estruturado com histórico de protocolos e anexos privados para atendimento ágil de demandas corporativas.',
  },
];

export const BusinessPage: React.FC = () => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="space-y-12">
      {/* Hero B2B */}
      <section className="bg-white border border-neutral-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#166534]">
                <Building2 className="w-4 h-4" />
                <span>Soluções para Empresas (B2B)</span>
              </span>
              <VerifiedBadge isVerified entityType="BUSINESS" compact />
            </div>

            <h1
              className="text-3xl sm:text-4xl font-bold text-[#0B2E1E] tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              Logística regional organizada para a rotina da sua empresa
            </h1>
            <p className="text-base text-neutral-600 leading-relaxed">
              Ideal para distribuidoras, comércios, farmácias, escritórios, laboratórios e indústrias locais que precisam de coletas e entregas previsíveis em Manhuaçu/MG e municípios habilitados.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/cadastro?perfil=empresa"
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#0B2E1E] hover:bg-[#166534] rounded-xl transition-colors whitespace-nowrap"
            >
              <span>Cadastrar Empresa</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/contato"
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0B2E1E] bg-[#F1FDF4] hover:bg-[#22C55E]/30 rounded-xl transition-colors whitespace-nowrap"
            >
              <span>Falar com o Comercial</span>
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5 min-h-[260px] bg-[#F1FDF4]">
          {!imgFailed ? (
            <img
              src={b2bLogisticsImg}
              alt="Gestora empresarial acompanhando expedição de pacotes com a NexColetas"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center p-8 text-[#0B2E1E]">
              <Building2 className="w-14 h-14 opacity-50" />
            </div>
          )}
        </div>
      </section>

      {/* Recursos Corporativos */}
      <section className="space-y-6">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-semibold text-[#166534]">Governança para operações recorrentes</p>
          <h2 className="text-2xl font-bold text-[#0B2E1E] tracking-tight">
            Recursos previstos no Painel Empresarial B2B
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {B2B_CAPABILITIES.map((cap) => {
            const Icon = cap.icon;
            return (
              <div key={cap.title} className="bg-white border border-neutral-200 rounded-xl p-6 space-y-3">
                <div className="w-10 h-10 rounded-lg bg-[#F1FDF4] text-[#0B2E1E] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-[#111827]">{cap.title}</h3>
                <p className="text-sm text-neutral-600 leading-relaxed">{cap.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* Checklist de Ativação B2B */}
      <section className="bg-white border border-neutral-200 rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="space-y-1">
          <h2 className="text-xl font-bold text-[#0B2E1E]">Etapas de habilitação da conta empresarial</h2>
          <p className="text-sm text-neutral-600">
            Todo cadastro B2B segue validação documental para segurança de operadores, clientes e faturamento.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 text-sm">
          {[
            '01. Criação de conta e vinculação do representante legal',
            '02. Envio privado de cartão CNPJ e documentação societária',
            '03. Revisão NexVerify e liberação da conta empresarial',
            '04. Cadastro da equipe, locais e solicitação de coletas B2B',
          ].map((step) => (
            <div key={step} className="bg-[#F8FAF9] border border-neutral-200 rounded-xl p-4 flex items-start gap-2.5">
              <Check className="w-4 h-4 text-[#166534] mt-0.5 shrink-0" />
              <span className="text-[#111827] font-medium leading-snug">{step}</span>
            </div>
          ))}
        </div>

        <p className="text-xs text-neutral-500">
          Observação de transparência: o painel operacional B2B com criação de pedidos e gestão de equipe será ativado na Etapa F após conclusão do fluxo de autenticação (Etapa C) e aplicação das tabelas no banco de dados.
        </p>
      </section>
    </div>
  );
};
