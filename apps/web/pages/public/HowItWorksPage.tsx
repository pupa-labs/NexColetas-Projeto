import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, CreditCard, MapPin, PackageCheck, ShieldAlert } from 'lucide-react';
import { ServiceStatus } from '../../../../shared/types/index.ts';
import { StatusBadge } from '../../components/ui/StatusBadge.tsx';

const JOURNEY_STEPS = [
  {
    number: '01',
    title: 'Cadastro da solicitação e validação de cobertura',
    detail:
      'O cliente ou a empresa informa endereço de coleta (origem), destino, categoria do item, dimensões/peso quando aplicável e observações. O backend valida se os pontos pertencem a municípios explicitamente habilitados no raio de Manhuaçu/MG.',
    statuses: [ServiceStatus.SOLICITADA],
  },
  {
    number: '02',
    title: 'Cotação transparente e confirmação de pagamento',
    detail:
      'Antes de confirmar, a plataforma apresenta o valor calculado pela tabela de preços vigente (em centavos inteiros). Pagamentos por Pix ou cartão são processados no backend via Mercado Pago com confirmação exclusiva por webhook autenticado.',
    statuses: [ServiceStatus.AGUARDANDO_PAGAMENTO, ServiceStatus.PAGAMENTO_CONFIRMADO],
  },
  {
    number: '03',
    title: 'Distribuição para operador elegível (NexDispatch)',
    detail:
      'A coleta entra na fila de distribuição geral ou direcionada. Somente operadores aprovados, ativos e com documentação regular no NexVerify podem receber ofertas e aceitar a execução.',
    statuses: [ServiceStatus.AGUARDANDO_OPERADOR, ServiceStatus.OFERTADA, ServiceStatus.ACEITA],
  },
  {
    number: '04',
    title: 'Execução, acompanhamento e prova de entrega',
    detail:
      'O operador atualiza cada marco da rota (a caminho da origem, chegou na origem, coletada, em trânsito, chegou no destino e entregue), registrando comprovante em armazenamento privado.',
    statuses: [
      ServiceStatus.A_CAMINHO_DA_ORIGEM,
      ServiceStatus.COLETADA,
      ServiceStatus.EM_TRANSITO,
      ServiceStatus.ENTREGUE,
    ],
  },
  {
    number: '05',
    title: 'Conclusão, liquidação contábil e avaliação',
    detail:
      'Com a entrega concluída, o cliente avalia o atendimento e o motor NexPay registra o lançamento auditável no ledger imutável conforme o meio de pagamento utilizado.',
    statuses: [ServiceStatus.CONCLUIDA],
  },
];

export const HowItWorksPage: React.FC = () => {
  return (
    <div className="space-y-12">
      <section className="bg-white border border-neutral-200 rounded-2xl p-6 sm:p-10 space-y-4">
        <p className="text-xs font-semibold text-[#166534]">Operação ponta a ponta</p>
        <h1
          className="text-3xl sm:text-4xl font-bold text-[#0B2E1E] tracking-tight max-w-3xl"
          style={{ textWrap: 'balance' }}
        >
          Como funciona a NexColetas do pedido até a comprovação da entrega
        </h1>
        <p className="text-base text-neutral-600 leading-relaxed max-w-3xl">
          Cada etapa do serviço é controlada por transições de estado validadas no servidor, oferecendo previsibilidade para quem envia, segurança para quem transporta e auditoria completa para a operação.
        </p>
      </section>

      {/* Linha de Etapas */}
      <section className="space-y-4">
        {JOURNEY_STEPS.map((item) => (
          <article
            key={item.number}
            className="bg-white border border-neutral-200 rounded-xl p-6 sm:p-7 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start"
          >
            <div className="lg:col-span-8 space-y-2.5">
              <div className="flex items-center gap-3">
                <span className="font-mono text-sm font-bold text-[#166534] tabular-nums">
                  {item.number}.
                </span>
                <h2 className="text-lg font-bold text-[#0B2E1E]">{item.title}</h2>
              </div>
              <p className="text-sm text-neutral-600 leading-relaxed">{item.detail}</p>
            </div>
            <div className="lg:col-span-4 space-y-2">
              <p className="text-xs font-semibold text-neutral-500">Estados oficiais associados</p>
              <div className="flex flex-wrap gap-2">
                {item.statuses.map((st) => (
                  <StatusBadge key={st} domain="service" status={st} />
                ))}
              </div>
            </div>
          </article>
        ))}
      </section>

      {/* Regras de Exceção e Pagamento */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-[#0B2E1E]">
            <CreditCard className="w-5 h-5 text-[#166534]" />
            <h2 className="text-lg font-bold">Regras claras de pagamento</h2>
          </div>
          <ul className="space-y-2.5 text-sm text-neutral-600">
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#166534] mt-0.5 shrink-0" />
              <span>
                <strong>Pix e Cartão (Mercado Pago):</strong> processados exclusivamente no backend com cálculo automático da parcela da plataforma e do repasse ao operador.
              </span>
            </li>
            <li className="flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#166534] mt-0.5 shrink-0" />
              <span>
                <strong>Pagamento em dinheiro ao operador (quando habilitado):</strong> registra automaticamente a obrigação correspondente na carteira NexPay do operador para compensação transparente.
              </span>
            </li>
          </ul>
        </div>

        <div className="bg-white border border-neutral-200 rounded-xl p-6 space-y-3">
          <div className="flex items-center gap-2 text-[#0B2E1E]">
            <ShieldAlert className="w-5 h-5 text-[#166534]" />
            <h2 className="text-lg font-bold">Tratamento de exceções e disputas</h2>
          </div>
          <p className="text-sm text-neutral-600 leading-relaxed">
            O fluxo também prevê controle formal para situações extraordinárias, como recusa de oferta, expiração, cancelamento, falha na entrega ou abertura de disputa acompanhada pelo NexSupport:
          </p>
          <div className="flex flex-wrap gap-2 pt-1">
            <StatusBadge domain="service" status={ServiceStatus.RECUSADA} />
            <StatusBadge domain="service" status={ServiceStatus.EXPIRADA} />
            <StatusBadge domain="service" status={ServiceStatus.CANCELADA} />
            <StatusBadge domain="service" status={ServiceStatus.FALHA_NA_ENTREGA} />
            <StatusBadge domain="service" status={ServiceStatus.EM_DISPUTA} />
          </div>
        </div>
      </section>

      {/* Navegação para próximos passos */}
      <section className="bg-[#F1FDF4] border border-[#22C55E]/40 rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-lg font-bold text-[#0B2E1E] flex items-center gap-2">
              <PackageCheck className="w-5 h-5 text-[#166534]" />
              <span>Quer verificar se sua cidade está habilitada na cobertura inicial?</span>
            </h2>
            <p className="text-sm text-[#0B2E1E]/85">
              Consulte a cobertura oficial da Base Operacional de Manhuaçu/MG em tempo real.
            </p>
          </div>
          <div className="flex flex-wrap gap-3 shrink-0">
            <Link
              to="/cobertura"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-[#0B2E1E] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap"
            >
              <MapPin className="w-4 h-4" />
              <span>Consultar Cobertura</span>
            </Link>
            <Link
              to="/cadastro"
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-[#0B2E1E] bg-white hover:bg-neutral-50 border border-[#0B2E1E]/20 rounded-lg transition-colors whitespace-nowrap"
            >
              <span>Criar Conta</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
        <p className="text-xs text-[#0B2E1E]/80 border-t border-[#22C55E]/30 pt-3">
          Nota de fase: o fluxo acima descreve a especificação oficial da NexColetas 2.0. A abertura de pedidos, pagamentos Mercado Pago e motor NexDispatch serão ativados nos módulos das Etapas C a I após a aplicação das tabelas no Supabase.
        </p>
      </section>
    </div>
  );
};
