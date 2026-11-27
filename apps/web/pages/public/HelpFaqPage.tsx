import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, Download, HelpCircle, Search } from 'lucide-react';

type FaqCategory =
  | 'todas'
  | 'geral'
  | 'clientes'
  | 'operadores'
  | 'empresas'
  | 'afiliados'
  | 'financeiro';

interface FaqItem {
  id: string;
  category: Exclude<FaqCategory, 'todas'>;
  question: string;
  answer: string;
}

const FAQ_CATEGORIES: Array<{ id: FaqCategory; label: string }> = [
  { id: 'todas', label: 'Todas' },
  { id: 'geral', label: 'Geral e Cobertura' },
  { id: 'clientes', label: 'Clientes' },
  { id: 'operadores', label: 'Operadores (NexDriver)' },
  { id: 'empresas', label: 'Empresas (B2B)' },
  { id: 'afiliados', label: 'Afiliados (NexPartners)' },
  { id: 'financeiro', label: 'Pagamentos e Segurança' },
];

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'cobertura-100km',
    category: 'geral',
    question: 'Qual região faz parte da cobertura inicial da NexColetas 2.0?',
    answer:
      'A base operacional inicial fica em Manhuaçu/MG, com raio operacional configurável de até 100 km. Estar dentro do raio não significa atendimento automático: cada município precisa estar explicitamente habilitado pela administração. Você pode consultar a elegibilidade real na página Cobertura.',
  },
  {
    id: 'pwa-instalacao',
    category: 'geral',
    question: 'Preciso baixar o aplicativo na Play Store ou App Store?',
    answer:
      'Não. A NexColetas 2.0 foi projetada como Aplicativo Web (PWA) instalável diretamente pelo navegador no Android (Chrome), iOS/iPadOS (Safari) e computador (Chrome/Edge). O manifesto e o guia de instalação já estão estruturados, e o Service Worker completo será finalizado na etapa de auditoria PWA (Etapa J).',
  },
  {
    id: 'cliente-cotacao',
    category: 'clientes',
    question: 'Posso ver o valor da coleta antes de confirmar o pedido?',
    answer:
      'Sim. Antes da confirmação, a plataforma apresenta a cotação calculada com base nas regras de preço vigentes para categoria, origem e destino. Todos os valores são processados em centavos inteiros para precisão contábil.',
  },
  {
    id: 'cliente-rastreio',
    category: 'clientes',
    question: 'Como acompanho minha coleta em andamento?',
    answer:
      'Cada coleta evolui por estados oficiais validados no servidor — desde a solicitação e confirmação de pagamento até coleta realizada, em trânsito, entregue e concluída — com registro de comprovante de entrega pelo operador atribuído.',
  },
  {
    id: 'operador-selo',
    category: 'operadores',
    question: 'Como funciona o Selo Operador Verificado NexColetas?',
    answer:
      'O selo é emitido pelo módulo NexVerify exclusivamente após o envio e aprovação administrativa de todos os documentos obrigatórios (RG/CPF, CNH, CRLV, comprovante de endereço e validação de identidade). Sem aprovação documental, o operador não recebe ofertas nem exibe o selo.',
  },
  {
    id: 'operador-dinheiro',
    category: 'operadores',
    question: 'Como funciona o repasse quando o cliente paga em dinheiro ao operador?',
    answer:
      'Quando o pagamento em dinheiro está habilitado, a plataforma registra automaticamente a comissão correspondente da NexColetas na carteira NexPay do operador para compensação transparente nos lançamentos futuros, sempre registrada no ledger imutável.',
  },
  {
    id: 'empresa-b2b',
    category: 'empresas',
    question: 'Quais vantagens a conta empresarial (B2B) oferece?',
    answer:
      'A conta B2B permite vincular múltiplos colaboradores da equipe, cadastrar vários endereços recorrentes, passar pela verificação de CNPJ, consultar histórico consolidado e utilizar condições comerciais empresariais quando habilitadas pela administração.',
  },
  {
    id: 'afiliado-saque',
    category: 'afiliados',
    question: 'Quais são as regras de saque do programa de afiliados NexPartners?',
    answer:
      'O saque de afiliados é solicitado manualmente via Pix no painel NexPartners, respeitando o valor mínimo de R$ 50,00 em saldo disponível e o limite máximo de 1 solicitação por semana de referência, sempre sujeito à análise e aprovação administrativa.',
  },
  {
    id: 'financeiro-mercadopago',
    category: 'financeiro',
    question: 'Os pagamentos por Pix e cartão são seguros?',
    answer:
      'Sim. Pagamentos digitais por Pix e cartão são processados exclusivamente no backend via Mercado Pago, utilizando tokenização do provedor (sem armazenar dados de cartão na NexColetas) e confirmação somente mediante webhook autenticado e idempotente.',
  },
  {
    id: 'financeiro-lgpd',
    category: 'financeiro',
    question: 'Como a NexColetas protege meus documentos e dados pessoais (LGPD)?',
    answer:
      'Documentos de operadores, empresas, comprovantes de entrega e anexos de suporte ficam armazenados em 6 buckets privados no Supabase Storage, com acesso restrito por autorização e URLs assinadas temporárias, além de controle de acesso RBAC no backend e políticas RLS no PostgreSQL.',
  },
];

interface HelpFaqPageProps {
  onOpenPwaModal: () => void;
}

export const HelpFaqPage: React.FC<HelpFaqPageProps> = ({ onOpenPwaModal }) => {
  const [selectedCategory, setSelectedCategory] = useState<FaqCategory>('todas');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [openId, setOpenId] = useState<string>(FAQ_ITEMS[0].id);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return FAQ_ITEMS.filter((item) => {
      const matchesCat = selectedCategory === 'todas' || item.category === selectedCategory;
      const matchesSearch =
        !q ||
        item.question.toLowerCase().includes(q) ||
        item.answer.toLowerCase().includes(q);
      return matchesCat && matchesSearch;
    });
  }, [selectedCategory, searchQuery]);

  return (
    <div className="space-y-10">
      {/* Cabeçalho */}
      <section className="bg-white border border-neutral-200 rounded-2xl p-6 sm:p-10 space-y-5">
        <div className="space-y-2 max-w-3xl">
          <div className="flex items-center gap-2 text-xs font-semibold text-[#166534]">
            <HelpCircle className="w-4 h-4" />
            <span>Central de Ajuda e Perguntas Frequentes (FAQ)</span>
          </div>
          <h1 className="text-3xl sm:text-4xl font-bold text-[#0B2E1E] tracking-tight">
            Como podemos ajudar você hoje?
          </h1>
          <p className="text-base text-neutral-600">
            Consulte respostas diretas sobre cobertura em Manhuaçu/MG, verificação documental, pagamentos, programa de afiliados e instalação do PWA.
          </p>
        </div>

        {/* Busca */}
        <div className="relative max-w-xl">
          <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Buscar por cobertura, Pix, saque, documentos, PWA..."
            aria-label="Buscar nas perguntas frequentes"
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-[#F8FAF9] border border-neutral-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-[#166534] focus:bg-white"
          />
        </div>

        {/* Filtros */}
        <div className="flex flex-wrap gap-2">
          {FAQ_CATEGORIES.map((cat) => {
            const active = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#0B2E1E] text-white'
                    : 'bg-[#F8FAF9] text-neutral-700 hover:bg-[#F1FDF4] hover:text-[#0B2E1E]'
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Lista de Perguntas */}
      <section className="space-y-3">
        {filteredItems.length === 0 ? (
          <div className="bg-white border border-neutral-200 rounded-xl p-8 text-center space-y-2">
            <p className="text-sm font-semibold text-[#111827]">
              Nenhuma pergunta encontrada para "{searchQuery}"
            </p>
            <p className="text-xs text-neutral-600">
              Tente outro termo ou fale com nossa equipe pela página de contato.
            </p>
          </div>
        ) : (
          filteredItems.map((item) => {
            const isOpen = openId === item.id;
            return (
              <div
                key={item.id}
                className="bg-white border border-neutral-200 rounded-xl overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenId(isOpen ? '' : item.id)}
                  aria-expanded={isOpen}
                  className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 hover:bg-[#F8FAF9]/70 transition-colors cursor-pointer"
                >
                  <span className="text-sm sm:text-base font-bold text-[#0B2E1E]">
                    {item.question}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-neutral-500 shrink-0 transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 pt-1 text-sm text-neutral-600 leading-relaxed border-t border-neutral-100">
                    {item.answer}
                  </div>
                )}
              </div>
            );
          })
        )}
      </section>

      {/* Rodapé de Apoio */}
      <section className="bg-[#F1FDF4] border border-[#22C55E]/40 rounded-2xl p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-lg font-bold text-[#0B2E1E]">Ainda precisa de ajuda?</h2>
          <p className="text-sm text-[#0B2E1E]/85">
            Consulte o guia de instalação PWA ou entre em contato com os departamentos NexSupport.
          </p>
        </div>
        <div className="flex flex-wrap gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenPwaModal}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-[#0B2E1E] bg-white hover:bg-neutral-50 border border-[#0B2E1E]/20 rounded-lg transition-colors cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Guia de Instalação PWA</span>
          </button>
          <Link
            to="/contato"
            className="inline-flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#0B2E1E] hover:bg-[#166534] rounded-lg transition-colors"
          >
            <span>Ir para Contato</span>
          </Link>
        </div>
      </section>
    </div>
  );
};
