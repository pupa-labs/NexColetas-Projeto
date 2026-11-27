import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Check,
  FileCheck2,
  Lock,
  ShieldCheck,
  Smartphone,
  Truck,
  Wallet,
} from 'lucide-react';
import { VerifiedBadge } from '../../components/ui/VerifiedBadge.tsx';
import driverPartnerImg from '../../../../src/assets/images/driver_partner_portrait_1795738115172.jpg';

const REQUIRED_DOCUMENTS = [
  'Documento pessoal oficial com foto (RG ou CPF)',
  'Carteira Nacional de Habilitação (CNH) válida na categoria do veículo',
  'Certificado de Registro e Licenciamento do Veículo (CRLV) regular',
  'Comprovante de endereço atualizado na região de atuação',
  'Selfie de validação para conferência de identidade pelo NexVerify',
];

export const BecomeDriverPage: React.FC = () => {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="space-y-12">
      {/* Hero NexDriver */}
      <section className="bg-white border border-neutral-200 rounded-2xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 items-stretch">
        <div className="lg:col-span-7 p-6 sm:p-10 flex flex-col justify-between space-y-6">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#166534]">
                <Truck className="w-4 h-4" />
                <span>Seja um Operador Parceiro (NexDriver)</span>
              </span>
              <VerifiedBadge isVerified entityType="NEXDRIVER" compact />
            </div>

            <h1
              className="text-3xl sm:text-4xl font-bold text-[#0B2E1E] tracking-tight"
              style={{ textWrap: 'balance' }}
            >
              Atue com liberdade na região de Manhuaçu/MG e acompanhe cada centavo na carteira NexPay
            </h1>
            <p className="text-base text-neutral-600 leading-relaxed">
              Receba ofertas de coletas e entregas compatíveis com o seu veículo e disponibilidade, opere com comprovação digital de entrega e conquiste o selo oficial <strong>Operador Verificado NexColetas</strong> após aprovação documental.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/cadastro?perfil=operador"
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-[#0B2E1E] hover:bg-[#166534] rounded-xl transition-colors whitespace-nowrap"
            >
              <span>Quero ser Operador</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            <Link
              to="/cobertura"
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-[#0B2E1E] bg-[#F1FDF4] hover:bg-[#22C55E]/30 rounded-xl transition-colors whitespace-nowrap"
            >
              <span>Ver municípios atendidos</span>
            </Link>
          </div>
        </div>

        <div className="lg:col-span-5 min-h-[260px] bg-[#F1FDF4]">
          {!imgFailed ? (
            <img
              src={driverPartnerImg}
              alt="Operadora parceira NexDriver sorrindo ao lado de veículo de coleta em Minas Gerais"
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover object-[center_20%]"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center p-8 text-[#0B2E1E]">
              <Truck className="w-14 h-14 opacity-50" />
            </div>
          )}
        </div>
      </section>

      {/* Benefícios + Transparência NexPay */}
      <section className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-3">
          <div className="w-10 h-10 rounded-lg bg-[#F1FDF4] text-[#0B2E1E] flex items-center justify-center">
            <Smartphone className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-[#111827]">Controle total de disponibilidade</h2>
          <p className="text-sm text-neutral-600 leading-relaxed">
            Ative ou pause sua disponibilidade quando desejar, aceite ofertas compatíveis com seu veículo e registre comprovantes direto do celular (PWA).
          </p>
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-3">
          <div className="w-10 h-10 rounded-lg bg-[#F1FDF4] text-[#0B2E1E] flex items-center justify-center">
            <Wallet className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-[#111827]">Carteira NexPay auditável</h2>
          <p className="text-sm text-neutral-600 leading-relaxed">
            Acompanhe saldo disponível, pendente, reservado e eventuais compensações em extrato detalhado registrado em centavos inteiros.
          </p>
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-3">
          <div className="w-10 h-10 rounded-lg bg-[#F1FDF4] text-[#0B2E1E] flex items-center justify-center">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <h2 className="text-base font-bold text-[#111827]">Selo NexColetas Verificado</h2>
          <p className="text-sm text-neutral-600 leading-relaxed">
            Exibido no seu perfil exclusivamente após a aprovação de todos os documentos obrigatórios, transmitindo confiança a clientes e empresas.
          </p>
        </div>
      </section>

      {/* Requisitos Documentais (NexVerify) e Regras Financeiras */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-6 bg-white border border-neutral-200 rounded-2xl p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2 text-[#0B2E1E]">
            <FileCheck2 className="w-5 h-5 text-[#166534]" />
            <h2 className="text-xl font-bold">Documentação obrigatória (NexVerify)</h2>
          </div>
          <p className="text-sm text-neutral-600 leading-relaxed">
            Para proteger clientes, empresas e operadores, nenhum cadastro recebe coletas antes da aprovação documental completa. Todos os arquivos são gravados em bucket estritamente privado:
          </p>
          <ul className="space-y-2.5 text-sm text-[#111827]">
            {REQUIRED_DOCUMENTS.map((doc) => (
              <li key={doc} className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-[#166534] mt-0.5 shrink-0" />
                <span>{doc}</span>
              </li>
            ))}
          </ul>
          <div className="pt-2 flex items-center gap-2 text-xs text-neutral-500">
            <Lock className="w-3.5 h-3.5 text-[#0B2E1E] shrink-0" />
            <span>Armazenamento em bucket privado (`driver-documents`) com acesso via URL assinada temporária conforme LGPD.</span>
          </div>
        </div>

        <div className="lg:col-span-6 bg-[#F8FAF9] border border-neutral-200 rounded-2xl p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2 text-[#0B2E1E]">
            <Wallet className="w-5 h-5 text-[#166534]" />
            <h2 className="text-xl font-bold">Transparência nas regras financeiras</h2>
          </div>
          <div className="space-y-3 text-sm text-neutral-700 leading-relaxed">
            <p>
              <strong>Pagamentos digitais (Pix ou Cartão via Mercado Pago):</strong> processados integralmente no servidor. Após confirmação do webhook oficial, a parcela da plataforma e o repasse do operador são calculados automaticamente pelas taxas vigentes configuradas pelo administrador.
            </p>
            <p>
              <strong>Pagamentos em dinheiro recebidos pelo operador:</strong> quando o serviço for pago em espécie diretamente ao operador, o valor da comissão da plataforma é registrado como obrigação transparente na carteira NexPay para compensação em repasses futuros.
            </p>
            <p className="text-xs text-neutral-500 pt-1">
              O painel NexDriver completo (envio documental, ofertas, status de rota e carteira) será conectado na Etapa E, após o fluxo de autenticação (Etapa C) e a ativação das tabelas no Supabase.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
};
