import React, { useState } from 'react';
import { z } from 'zod';
import { CheckCircle2, Headphones, Info, Mail, MapPin, Send } from 'lucide-react';

const ContactFormSchema = z.object({
  fullName: z.string().trim().min(3, 'Informe seu nome completo (mínimo 3 caracteres).'),
  email: z.string().trim().email('Informe um endereço de e-mail válido.'),
  phone: z
    .string()
    .trim()
    .min(10, 'Informe um telefone ou WhatsApp válido com DDD.'),
  municipality: z.string().trim().min(2, 'Informe seu município.'),
  department: z.enum(['geral', 'financeiro', 'operador', 'afiliado', 'empresas']),
  message: z
    .string()
    .trim()
    .min(15, 'Escreva sua mensagem com pelo menos 15 caracteres para podermos ajudar.'),
});

type ContactFormValues = z.infer<typeof ContactFormSchema>;

const SUPPORT_DEPARTMENTS = [
  {
    id: 'geral',
    title: 'Suporte Geral',
    description: 'Dúvidas sobre coletas, cobertura em Manhuaçu/MG, acesso à conta e aplicativo PWA.',
  },
  {
    id: 'empresas',
    title: 'Comercial e Empresas (B2B)',
    description: 'Contas corporativas, múltiplos membros, verificação CNPJ e condições comerciais.',
  },
  {
    id: 'operador',
    title: 'Operador Parceiro (NexDriver)',
    description: 'Cadastro de veículos, documentação NexVerify e dúvidas operacionais.',
  },
  {
    id: 'financeiro',
    title: 'Financeiro (NexPay)',
    description: 'Esclarecimentos sobre Pix, cartão, conciliação e repasses.',
  },
  {
    id: 'afiliado',
    title: 'Afiliados (NexPartners)',
    description: 'Campanhas, atribuições de indicações e regras de saque semanal via Pix.',
  },
] as const;

export const ContactPage: React.FC = () => {
  const [formValues, setFormValues] = useState<ContactFormValues>({
    fullName: '',
    email: '',
    phone: '',
    municipality: 'Manhuaçu/MG',
    department: 'geral',
    message: '',
  });
  const [fieldErrors, setFieldErrors] = useState<Partial<Record<keyof ContactFormValues, string>>>({});
  const [validatedSummary, setValidatedSummary] = useState<ContactFormValues | null>(null);

  const handleChange = <K extends keyof ContactFormValues>(key: K, value: ContactFormValues[K]) => {
    setFormValues((prev) => ({ ...prev, [key]: value }));
    if (fieldErrors[key]) {
      setFieldErrors((prev) => ({ ...prev, [key]: undefined }));
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = ContactFormSchema.safeParse(formValues);
    if (!parsed.success) {
      const nextErrors: Partial<Record<keyof ContactFormValues, string>> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as keyof ContactFormValues | undefined;
        if (field && !nextErrors[field]) {
          nextErrors[field] = issue.message;
        }
      }
      setFieldErrors(nextErrors);
      setValidatedSummary(null);
      return;
    }

    setFieldErrors({});
    setValidatedSummary(parsed.data);
  };

  return (
    <div className="space-y-10">
      <section className="bg-white border border-neutral-200 rounded-2xl p-6 sm:p-10 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#166534]">
          <Headphones className="w-4 h-4" />
          <span>Contato e Departamentos NexSupport</span>
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold text-[#0B2E1E] tracking-tight">
          Fale com a equipe NexColetas
        </h1>
        <p className="text-base text-neutral-600 max-w-3xl">
          Selecione o departamento correspondente à sua necessidade. Nosso atendimento é estruturado por perfil para dar respostas objetivas a clientes, empresas, operadores e afiliados.
        </p>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Departamentos e Base Regional */}
        <div className="lg:col-span-5 space-y-5">
          <div className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-4">
            <h2 className="text-base font-bold text-[#0B2E1E]">Departamentos de atendimento</h2>
            <ul className="space-y-3 text-sm">
              {SUPPORT_DEPARTMENTS.map((dept) => (
                <li key={dept.id} className="border-b border-neutral-100 last:border-0 pb-3 last:pb-0">
                  <p className="font-bold text-[#111827]">{dept.title}</p>
                  <p className="text-xs text-neutral-600 mt-0.5 leading-relaxed">
                    {dept.description}
                  </p>
                </li>
              ))}
            </ul>
          </div>

          <div className="bg-[#0B2E1E] text-white rounded-2xl p-6 space-y-3">
            <h2 className="text-base font-bold">Base Operacional Regional</h2>
            <div className="space-y-2 text-xs text-[#F1FDF4]/90">
              <p className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#22C55E] shrink-0" />
                <span>Manhuaçu, Minas Gerais, Brasil · Raio configurável até 100 km</span>
              </p>
              <p className="flex items-center gap-2">
                <Mail className="w-4 h-4 text-[#22C55E] shrink-0" />
                <span>Fuso horário oficial: America/Sao_Paulo · Moeda: BRL</span>
              </p>
            </div>
          </div>
        </div>

        {/* Formulário validado por Zod */}
        <div className="lg:col-span-7 bg-white border border-neutral-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-[#0B2E1E]">Enviar mensagem</h2>
            <p className="text-sm text-neutral-600">
              Todos os campos são validados com Zod seguindo o contrato de atendimento da NexColetas 2.0.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-[#F8FAF9] border border-neutral-200 flex items-start gap-3 text-xs text-neutral-700">
            <Info className="w-4 h-4 text-[#0B2E1E] shrink-0 mt-0.5" />
            <span>
              <strong>Transparência da etapa atual (Etapa B):</strong> este formulário executa validação estrutural real no cliente. A abertura persistente de chamados com protocolo nas tabelas <code className="font-mono">support_conversations</code> e <code className="font-mono">support_messages</code> do Supabase será conectada na <strong>Etapa H (NexSupport)</strong>.
            </span>
          </div>

          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="contact-name" className="block text-xs font-semibold text-[#111827] mb-1.5">
                  Nome completo
                </label>
                <input
                  id="contact-name"
                  type="text"
                  value={formValues.fullName}
                  onChange={(e) => handleChange('fullName', e.target.value)}
                  placeholder="Seu nome completo"
                  className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#166534]"
                />
                {fieldErrors.fullName && (
                  <p className="text-xs text-red-600 mt-1">{fieldErrors.fullName}</p>
                )}
              </div>

              <div>
                <label htmlFor="contact-email" className="block text-xs font-semibold text-[#111827] mb-1.5">
                  E-mail
                </label>
                <input
                  id="contact-email"
                  type="email"
                  value={formValues.email}
                  onChange={(e) => handleChange('email', e.target.value)}
                  placeholder="voce@empresa.com.br"
                  className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#166534]"
                />
                {fieldErrors.email && (
                  <p className="text-xs text-red-600 mt-1">{fieldErrors.email}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="contact-phone" className="block text-xs font-semibold text-[#111827] mb-1.5">
                  Telefone / WhatsApp com DDD
                </label>
                <input
                  id="contact-phone"
                  type="tel"
                  value={formValues.phone}
                  onChange={(e) => handleChange('phone', e.target.value)}
                  placeholder="(33) 99999-0000"
                  className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#166534]"
                />
                {fieldErrors.phone && (
                  <p className="text-xs text-red-600 mt-1">{fieldErrors.phone}</p>
                )}
              </div>

              <div>
                <label htmlFor="contact-city" className="block text-xs font-semibold text-[#111827] mb-1.5">
                  Município / UF
                </label>
                <input
                  id="contact-city"
                  type="text"
                  value={formValues.municipality}
                  onChange={(e) => handleChange('municipality', e.target.value)}
                  placeholder="Manhuaçu/MG"
                  className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#166534]"
                />
                {fieldErrors.municipality && (
                  <p className="text-xs text-red-600 mt-1">{fieldErrors.municipality}</p>
                )}
              </div>
            </div>

            <div>
              <label htmlFor="contact-dept" className="block text-xs font-semibold text-[#111827] mb-1.5">
                Departamento NexSupport
              </label>
              <select
                id="contact-dept"
                value={formValues.department}
                onChange={(e) =>
                  handleChange('department', e.target.value as ContactFormValues['department'])
                }
                className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#166534]"
              >
                {SUPPORT_DEPARTMENTS.map((dept) => (
                  <option key={dept.id} value={dept.id}>
                    {dept.title}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="contact-message" className="block text-xs font-semibold text-[#111827] mb-1.5">
                Mensagem
              </label>
              <textarea
                id="contact-message"
                rows={4}
                value={formValues.message}
                onChange={(e) => handleChange('message', e.target.value)}
                placeholder="Descreva sua solicitação, cidade de atendimento ou dúvida..."
                className="w-full px-3.5 py-2.5 text-sm border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#166534]"
              />
              {fieldErrors.message && (
                <p className="text-xs text-red-600 mt-1">{fieldErrors.message}</p>
              )}
            </div>

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B2E1E] hover:bg-[#166534] rounded-lg transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4" />
              <span>Validar Mensagem</span>
            </button>
          </form>

          {validatedSummary && (
            <div className="p-4 rounded-xl bg-[#F1FDF4] border border-[#22C55E] flex items-start gap-3 text-sm text-[#0B2E1E]">
              <CheckCircle2 className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="font-bold">Dados validados corretamente</p>
                <p className="text-xs leading-relaxed">
                  Sua mensagem para o departamento <strong>{validatedSummary.department}</strong> ({validatedSummary.municipality}) passou na validação de contrato. Nenhuma gravação simulada foi criada porque a persistência real de chamados no Supabase será ativada na Etapa H (NexSupport).
                </p>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
