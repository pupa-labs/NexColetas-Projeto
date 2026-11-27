import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Building2,
  Check,
  CreditCard,
  Download,
  Headphones,
  MapPin,
  Package,
  ShieldCheck,
  Smartphone,
  Truck,
  Users,
} from 'lucide-react';
import { OPERATIONAL_BASE_MANHUACU } from '../../../../shared/constants/index.ts';
import { VerifiedBadge } from '../../components/ui/VerifiedBadge.tsx';
import heroDeliveryImg from '../../../../src/assets/images/hero_nexcoletas_delivery_1795738113689.jpg';
import b2bLogisticsImg from '../../../../src/assets/images/b2b_enterprise_logistics_1795738115438.jpg';
import driverPartnerImg from '../../../../src/assets/images/driver_partner_portrait_1795738115172.jpg';

interface HomePageProps {
  onOpenPwaModal: () => void;
}

const VALUE_PILLARS = [
  {
    icon: Package,
    title: 'Coleta sob demanda',
    description:
      'Solicite coletas e entregas locais com origem, destino, categoria e cotação transparente antes da confirmação.',
  },
  {
    icon: ShieldCheck,
    title: 'Operadores verificados',
    description:
      'Análise documental obrigatória pelo NexVerify. O selo oficial só é concedido após aprovação administrativa.',
  },
  {
    icon: CreditCard,
    title: 'Pix e cartão via backend',
    description:
      'Pagamentos processados exclusivamente no servidor via Mercado Pago, com registro financeiro auditável em centavos inteiros.',
  },
  {
    icon: Headphones,
    title: 'Rastreamento e suporte',
    description:
      'Acompanhe o status real da coleta e conte com departamentos dedicados de atendimento no NexSupport.',
  },
];

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Solicite sua coleta',
    description:
      'Informe os endereços de origem e destino, o tipo de item e as instruções de retirada ou entrega.',
  },
  {
    step: '02',
    title: 'Revise a cotação e pague',
    description:
      'Visualize o valor calculado pelas regras vigentes e finalize com segurança via Pix ou cartão no Mercado Pago.',
  },
  {
    step: '03',
    title: 'Distribuição inteligente',
    description:
      'O motor NexDispatch direciona a solicitação para operadores elegíveis, ativos e verificados no município habilitado.',
  },
  {
    step: '04',
    title: 'Acompanhe e confirme',
    description:
      'Receba atualizações de cada etapa do trajeto, comprovante de entrega e avalie o atendimento ao concluir.',
  },
];

export const HomePage: React.FC<HomePageProps> = ({ onOpenPwaModal }) => {
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [b2bImgFailed, setB2bImgFailed] = useState(false);
  const [driverImgFailed, setDriverImgFailed] = useState(false);

  const enabledMunicipalities = OPERATIONAL_BASE_MANHUACU.initialEnabledMunicipalities.filter(
    (m) => m.enabled
  );
  const expansionMunicipalities = OPERATIONAL_BASE_MANHUACU.initialEnabledMunicipalities.filter(
    (m) => !m.enabled
  );

  return (
    <div className="space-y-16">
      {/* 1. HERO PRINCIPAL — Identidade Visual Oficial NexColetas */}
      <section className="relative overflow-hidden rounded-2xl bg-[#0B2E1E] text-white border border-[#166534]/50">
        {!heroImgFailed && (
          <div className="absolute inset-0">
            <img
              src={heroDeliveryImg}
              alt="Operador parceiro NexColetas realizando entrega na região de Manhuaçu/MG"
              referrerPolicy="no-referrer"
              onError={() => setHeroImgFailed(true)}
              className="w-full h-full object-cover object-[78%_center] lg:object-right opacity-90"
            />
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(95deg, #0B2E1E 0%, #0B2E1E 46%, rgba(11,46,30,0.92) 56%, rgba(11,46,30,0.38) 78%, rgba(11,46,30,0.14) 100%)',
              }}
            />
          </div>
        )}

        <div className="relative z-10 px-6 py-12 sm:px-10 sm:py-16 lg:px-14 lg:py-20 max-w-2xl space-y-6">
          <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-[#F1FDF4]">
            <MapPin className="w-3.5 h-3.5 text-[#84CC16] shrink-0" />
            <span>Manhuaçu - MG</span>
            <span aria-hidden="true">·</span>
            <span>Logística de Coletas Urbanas</span>
            <span aria-hidden="true">·</span>
            <span>Raio configurável de até 100 km</span>
          </div>

          <div className="space-y-3">
            <h1
              className="font-bold tracking-tight text-white leading-[1.12]"
              style={{
                fontSize: 'clamp(2rem, 4vw, 3.25rem)',
                textWrap: 'balance',
              }}
            >
              Coletas e entregas rápidas, seguras e conectadas com a sua região.
            </h1>
            <p className="text-base sm:text-lg text-[#F1FDF4]/95 leading-relaxed max-w-xl">
              <strong className="font-semibold text-white">NexColetas 2.0 — Sua coleta. Nossa conexão.</strong>{' '}
              Aproximamos pessoas, empresas e operadores parceiros verificados com experiência inspirada em aplicativos modernos de mobilidade.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <Link
              to="/cadastro?perfil=cliente"
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-bold text-[#0B2E1E] bg-[#22C55E] hover:bg-[#84CC16] rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <span>Solicitar Coleta</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/seja-operador"
              className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/25 rounded-xl transition-colors whitespace-nowrap shrink-0"
            >
              <span>Seja um Operador</span>
            </Link>
          </div>

          <p className="text-xs text-[#F1FDF4]/80 pt-1">
            Atendimento regional sujeito à habilitação explícita do município. Consulte a{' '}
            <Link to="/cobertura" className="underline underline-offset-2 text-white hover:text-[#84CC16]">
              cobertura oficial em tempo real
            </Link>
            .
          </p>
        </div>
      </section>

      {/* 2. FAIXA DE BENEFÍCIOS OPERACIONAIS */}
      <section aria-labelledby="beneficios-heading" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <p className="text-xs font-semibold text-[#166534]">Logística regional com rigor operacional</p>
            <h2
              id="beneficios-heading"
              className="text-2xl sm:text-3xl font-bold text-[#0B2E1E] tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              Estrutura pensada para segurança, rastreabilidade e clareza
            </h2>
          </div>
          <Link
            to="/sobre"
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B2E1E] hover:text-[#166534] transition-colors whitespace-nowrap shrink-0"
          >
            <span>Conhecer a NexColetas</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {VALUE_PILLARS.map((pillar) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="bg-white border border-neutral-200 rounded-xl p-6 space-y-3"
              >
                <div className="w-10 h-10 rounded-lg bg-[#F1FDF4] border border-[#166534]/15 text-[#166534] flex items-center justify-center">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-base font-bold text-[#111827]">{pillar.title}</h3>
                <p className="text-sm text-neutral-600 leading-relaxed">{pillar.description}</p>
              </div>
            );
          })}
        </div>
      </section>

      {/* 3. COMO FUNCIONA EM 4 ETAPAS */}
      <section
        aria-labelledby="como-funciona-heading"
        className="bg-white border border-neutral-200 rounded-2xl p-6 sm:p-10 space-y-8"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-semibold text-[#166534]">Fluxo transparente do pedido à entrega</p>
            <h2
              id="como-funciona-heading"
              className="text-2xl sm:text-3xl font-bold text-[#0B2E1E] tracking-tight"
            >
              Como funciona a NexColetas
            </h2>
            <p className="text-sm text-neutral-600">
              Cada coleta segue estados validados no servidor, garantindo rastreabilidade para clientes, empresas e operadores parceiros.
            </p>
          </div>
          <Link
            to="/como-funciona"
            className="inline-flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-[#0B2E1E] bg-[#F1FDF4] border border-[#166534]/20 hover:bg-[#22C55E]/20 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start md:self-auto"
          >
            <span>Ver fluxo detalhado</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {WORKFLOW_STEPS.map((item) => (
            <div key={item.step} className="space-y-2.5 border-t border-neutral-200 pt-4">
              <div className="font-mono text-sm font-bold text-[#166534] tabular-nums">
                {item.step}.
              </div>
              <h3 className="text-base font-bold text-[#111827]">{item.title}</h3>
              <p className="text-sm text-neutral-600 leading-relaxed">{item.description}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 4. ECOSSISTEMA POR PERFIL */}
      <section aria-labelledby="perfis-heading" className="space-y-6">
        <div className="space-y-1.5 max-w-2xl">
          <p className="text-xs font-semibold text-[#166534]">Ecossistema completo em uma só plataforma</p>
          <h2
            id="perfis-heading"
            className="text-2xl sm:text-3xl font-bold text-[#0B2E1E] tracking-tight"
          >
            Soluções dedicadas para cada perfil da operação regional
          </h2>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          {/* Card Destaque 1: Para Empresas (B2B) */}
          <article className="lg:col-span-7 bg-white border border-neutral-200 rounded-2xl overflow-hidden flex flex-col">
            <div className="grid grid-cols-1 md:grid-cols-12 flex-1 items-stretch">
              <div className="md:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-5">
                <div className="space-y-3">
                  <div className="flex items-center gap-2 text-xs font-semibold text-[#166534]">
                    <Building2 className="w-4 h-4" />
                    <span>Para Empresas (B2B)</span>
                  </div>
                  <h3 className="text-xl sm:text-2xl font-bold text-[#0B2E1E]">
                    Logística corporativa para comércio, distribuidoras e escritórios
                  </h3>
                  <p className="text-sm text-neutral-600 leading-relaxed">
                    Centralize coletas da sua empresa com múltiplos membros da equipe, endereços frequentes, verificação de CNPJ e acompanhamento de custos.
                  </p>
                  <ul className="space-y-2 text-sm text-[#111827] pt-1">
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#166534] shrink-0" />
                      <span>Gestão de equipe com permissões por perfil</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#166534] shrink-0" />
                      <span>Tabela comercial B2B habilitada pela administração</span>
                    </li>
                    <li className="flex items-center gap-2">
                      <Check className="w-4 h-4 text-[#166534] shrink-0" />
                      <span>Histórico de pedidos, comprovantes e suporte dedicado</span>
                    </li>
                  </ul>
                </div>

                <div>
                  <Link
                    to="/empresas"
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B2E1E] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap"
                  >
                    <span>Conhecer Soluções B2B</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>

              <div className="md:col-span-5 min-h-[220px] bg-[#F1FDF4]">
                {!b2bImgFailed ? (
                  <img
                    src={b2bLogisticsImg}
                    alt="Gestão logística empresarial B2B NexColetas"
                    referrerPolicy="no-referrer"
                    onError={() => setB2bImgFailed(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex items-center justify-center p-6 text-[#0B2E1E]">
                    <Building2 className="w-12 h-12 opacity-60" />
                  </div>
                )}
              </div>
            </div>
          </article>

          {/* Card Destaque 2: Seja um Operador (NexDriver) */}
          <article className="lg:col-span-5 bg-white border border-neutral-200 rounded-2xl overflow-hidden flex flex-col">
            <div className="h-48 bg-[#F1FDF4]">
              {!driverImgFailed ? (
                <img
                  src={driverPartnerImg}
                  alt="Operador parceiro NexDriver com veículo utilitário em Minas Gerais"
                  referrerPolicy="no-referrer"
                  onError={() => setDriverImgFailed(true)}
                  className="w-full h-full object-cover object-[center_22%]"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center p-6 text-[#0B2E1E]">
                  <Truck className="w-12 h-12 opacity-60" />
                </div>
              )}
            </div>
            <div className="p-6 sm:p-7 flex-1 flex flex-col justify-between space-y-4">
              <div className="space-y-2.5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#166534]">
                    <Truck className="w-4 h-4" />
                    <span>Operador Parceiro (NexDriver)</span>
                  </span>
                  <VerifiedBadge isVerified entityType="NEXDRIVER" compact />
                </div>
                <h3 className="text-xl font-bold text-[#0B2E1E]">
                  Atue na sua região com autonomia e extrato transparente
                </h3>
                <p className="text-sm text-neutral-600 leading-relaxed">
                  Envie seus documentos com privacidade (NexVerify), receba ofertas elegíveis na sua área e acompanhe sua carteira NexPay em tempo real.
                </p>
              </div>
              <div>
                <Link
                  to="/seja-operador"
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-[#0B2E1E] bg-[#F1FDF4] border border-[#166534]/20 hover:bg-[#22C55E]/20 rounded-lg transition-colors whitespace-nowrap"
                >
                  <span>Quero ser Operador</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </article>

          {/* Card 3: Programa de Afiliados (NexPartners) */}
          <article className="lg:col-span-6 bg-white border border-neutral-200 rounded-2xl p-6 sm:p-8 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#166534]">
                <Users className="w-4 h-4" />
                <span>Programa de Afiliados (NexPartners)</span>
              </div>
              <h3 className="text-xl font-bold text-[#0B2E1E]">
                Indique clientes e empresas e acompanhe suas conversões
              </h3>
              <p className="text-sm text-neutral-600 leading-relaxed">
                Receba seu link exclusivo de indicação, acompanhe cliques e conversões qualificadas e solicite saque manual via Pix a partir de R$ 50,00 (até 1 solicitação semanal sujeita a aprovação administrativa).
              </p>
            </div>
            <div>
              <Link
                to="/afiliados"
                className="inline-flex items-center gap-1.5 text-sm font-semibold text-[#0B2E1E] hover:text-[#166534] transition-colors whitespace-nowrap"
              >
                <span>Entender o Programa NexPartners</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </article>

          {/* Card 4: Aplicativo Web Instalável (PWA) */}
          <article className="lg:col-span-6 bg-[#F1FDF4] border border-[#166534]/25 rounded-2xl p-6 sm:p-8 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#166534]">
                <Smartphone className="w-4 h-4" />
                <span>Aplicativo Web (PWA) — Android, iOS e Desktop</span>
              </div>
              <h3 className="text-xl font-bold text-[#0B2E1E]">
                Instale a NexColetas direto do navegador, sem ocupar espaço de loja
              </h3>
              <p className="text-sm text-[#0B2E1E]/85 leading-relaxed">
                Interface 100% responsiva projetada para celular, tablet e computador, com atalho na tela inicial e atualização automática.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={onOpenPwaModal}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B2E1E] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="w-4 h-4 text-[#22C55E]" />
                <span>Ver guia de instalação PWA</span>
              </button>
            </div>
          </article>
        </div>
      </section>

      {/* 5. COBERTURA REGIONAL — MANHUAÇU/MG + RAIO ATÉ 100 KM */}
      <section
        aria-labelledby="cobertura-heading"
        className="bg-white border border-neutral-200 rounded-2xl p-6 sm:p-10 space-y-6"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#166534]">
              <MapPin className="w-4 h-4" />
              <span>Cobertura Regional Controlada</span>
            </div>
            <h2
              id="cobertura-heading"
              className="text-2xl sm:text-3xl font-bold text-[#0B2E1E] tracking-tight"
            >
              Base em Manhuaçu - MG com raio operacional de até 100 km
            </h2>
            <p className="text-sm text-neutral-600 leading-relaxed">
              A operação inicia concentrada em Manhuaçu/MG e municípios vizinhos explicitamente habilitados pela gestão operacional. Estar dentro do raio geográfico de 100 km não implica ativação automática sem validação do município.
            </p>
            <div className="pt-1">
              <Link
                to="/cobertura"
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#166534] hover:bg-[#0B2E1E] rounded-lg transition-colors whitespace-nowrap"
              >
                <span>Consultar cobertura do meu município</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="space-y-3">
              <h3 className="text-sm font-bold text-[#0B2E1E]">
                Municípios habilitados na base inicial ({enabledMunicipalities.length})
              </h3>
              <ul className="space-y-2 text-sm text-[#111827]">
                {enabledMunicipalities.map((city) => (
                  <li
                    key={city.ibgeCode}
                    className="flex items-center justify-between border-b border-neutral-100 pb-1.5"
                  >
                    <span className="flex items-center gap-2 font-medium">
                      <Check className="w-3.5 h-3.5 text-[#166534]" />
                      {city.name}/{city.state}
                    </span>
                    <span className="font-mono text-xs text-neutral-500 tabular-nums">
                      {city.distanceKm === 0 ? 'Base central' : `${city.distanceKm} km`}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-bold text-neutral-700">
                No raio de 100 km (expansão sob habilitação)
              </h3>
              <ul className="space-y-2 text-sm text-neutral-600">
                {expansionMunicipalities.map((city) => (
                  <li
                    key={city.ibgeCode}
                    className="flex items-center justify-between border-b border-neutral-100 pb-1.5"
                  >
                    <span>
                      {city.name}/{city.state}
                    </span>
                    <span className="font-mono text-xs text-neutral-500 tabular-nums">
                      {city.distanceKm} km · Aguardando ativação
                    </span>
                  </li>
                ))}
              </ul>
              <p className="text-xs text-neutral-500 leading-relaxed pt-1">
                Novos municípios podem ser ativados individualmente no painel NexColetas Control conforme a entrada de operadores verificados.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 6. CTA FINAL */}
      <section className="rounded-2xl bg-[#0B2E1E] text-white px-6 py-10 sm:px-10 sm:py-12 space-y-6">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">
              Pronto para conectar suas coletas e entregas na região?
            </h2>
            <p className="text-sm sm:text-base text-[#F1FDF4]/90">
              NexColetas 2.0 — Sua coleta. Nossa conexão. Escolha seu perfil ou tire dúvidas com nossa equipe regional.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to="/cadastro"
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-bold text-[#0B2E1E] bg-[#22C55E] hover:bg-[#84CC16] rounded-xl transition-colors whitespace-nowrap"
            >
              <span>Criar Conta</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/contato"
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-white/10 hover:bg-white/20 border border-white/25 rounded-xl transition-colors whitespace-nowrap"
            >
              <span>Falar com a NexColetas</span>
            </Link>
          </div>
        </div>
        <p className="text-xs text-[#F1FDF4]/75 border-t border-white/15 pt-4">
          Transparência de implantação: esta entrega apresenta o site institucional e a validação real de cobertura (Etapa B) integrados à identidade visual oficial da NexColetas. Autenticação Supabase Auth, solicitação de coletas, pagamentos Mercado Pago e painéis operacionais serão ativados progressivamente nas Etapas C a I.
        </p>
      </section>
    </div>
  );
};
