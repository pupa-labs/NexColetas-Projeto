/**
 * NEXCOLETAS 2.0 — PÁGINA DE CADASTRO POR PERFIL (/cadastro)
 * Etapa C — Cadastro Real no Supabase Auth + Validação Zod + 4 Perfis Públicos:
 *   1. Cliente (CUSTOMER)
 *   2. Operador NexDriver (NEXDRIVER)
 *   3. Empresa B2B (BUSINESS)
 *   4. Afiliado NexPartners (NEXPARTNER)
 */

import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  MailCheck,
  ShieldCheck,
  Truck,
  User,
  Users,
} from 'lucide-react';
import {
  RegisterAccountRequest,
  RegisterAccountRequestSchema,
} from '../../../../shared/schemas/index.ts';
import {
  AppRole,
  PixKeyType,
  PublicSignupAccountType,
} from '../../../../shared/types/index.ts';
import { useAuth } from '../../context/AuthContext.tsx';

interface ProfileOption {
  type: PublicSignupAccountType;
  querySlug: string;
  label: string;
  subtitle: string;
  badgeText: string;
  icon: React.FC<{ className?: string }>;
}

const PROFILE_OPTIONS: ProfileOption[] = [
  {
    type: AppRole.CUSTOMER,
    querySlug: 'cliente',
    label: 'Cliente',
    subtitle: 'Pessoa física para solicitar coletas e entregas locais.',
    badgeText: 'Ativação imediata após confirmação',
    icon: User,
  },
  {
    type: AppRole.NEXDRIVER,
    querySlug: 'operador',
    label: 'Operador (NexDriver)',
    subtitle: 'Autônomo com veículo e CNH para operar na região.',
    badgeText: 'Status inicial PENDENTE (NexVerify)',
    icon: Truck,
  },
  {
    type: AppRole.BUSINESS,
    querySlug: 'empresa',
    label: 'Empresa (B2B)',
    subtitle: 'Conta corporativa com CNPJ e gestão de equipe.',
    badgeText: 'Validação cadastral empresarial',
    icon: Building2,
  },
  {
    type: AppRole.NEXPARTNER,
    querySlug: 'afiliado',
    label: 'Afiliado (NexPartners)',
    subtitle: 'Parceiro divulgador com link exclusivo e comissões.',
    badgeText: 'Análise NexPartners após cadastro',
    icon: Users,
  },
];

function resolveInitialAccountType(perfilParam: string | null): PublicSignupAccountType {
  switch ((perfilParam || '').toLowerCase()) {
    case 'operador':
    case 'nexdriver':
    case 'motorista':
      return AppRole.NEXDRIVER;
    case 'empresa':
    case 'b2b':
    case 'business':
      return AppRole.BUSINESS;
    case 'afiliado':
    case 'nexpartner':
    case 'parceiro':
      return AppRole.NEXPARTNER;
    case 'cliente':
    case 'customer':
    default:
      return AppRole.CUSTOMER;
  }
}

export const RegisterPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { registerAccount, isAuthenticated, user, isLoading } = useAuth();

  const [accountType, setAccountType] = useState<PublicSignupAccountType>(() =>
    resolveInitialAccountType(searchParams.get('perfil'))
  );

  // Campos comuns
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);
  const [acceptedPrivacy, setAcceptedPrivacy] = useState(false);

  // Cliente
  const [cpf, setCpf] = useState('');
  const [city, setCity] = useState('Manhuaçu');

  // NexDriver
  const [birthDate, setBirthDate] = useState('');
  const [cnhNumber, setCnhNumber] = useState('');
  const [cnhCategory, setCnhCategory] = useState<'A' | 'B' | 'AB' | 'C' | 'D' | 'E'>('AB');
  const [vehicleType, setVehicleType] = useState<
    'MOTO' | 'CARRO_PASSEIO' | 'UTILITARIO' | 'VAN' | 'CAMINHONETE'
  >('MOTO');

  // Empresa B2B
  const [legalName, setLegalName] = useState('');
  const [tradeName, setTradeName] = useState('');
  const [cnpj, setCnpj] = useState('');
  const [stateRegistration, setStateRegistration] = useState('');
  const [corporateEmail, setCorporateEmail] = useState('');
  const [corporatePhone, setCorporatePhone] = useState('');

  // Afiliado NexPartners + PIX compartilhado com NexDriver
  const [documentCpfCnpj, setDocumentCpfCnpj] = useState('');
  const [customSlug, setCustomSlug] = useState('');
  const [pixKeyType, setPixKeyType] = useState<PixKeyType>('CPF');
  const [pixKey, setPixKey] = useState('');

  // Estados de submissão e feedback
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [confirmationView, setConfirmationView] = useState<{
    email: string;
    message: string;
    statusLabel?: string;
    requiresEmailConfirmation: boolean;
  } | null>(null);

  useEffect(() => {
    const param = searchParams.get('perfil');
    if (param) {
      setAccountType(resolveInitialAccountType(param));
    }
  }, [searchParams]);

  useEffect(() => {
    if (!isLoading && isAuthenticated && user && !confirmationView) {
      navigate(user.defaultRoute, { replace: true });
    }
  }, [confirmationView, isAuthenticated, isLoading, navigate, user]);

  const handleSelectProfile = (option: ProfileOption) => {
    setAccountType(option.type);
    setFormError(null);
    setFieldErrors({});
    setSearchParams({ perfil: option.querySlug }, { replace: true });
  };

  const buildPayload = (): RegisterAccountRequest => {
    const base = {
      fullName,
      email,
      phone,
      password,
      acceptedTerms: acceptedTerms as true,
      acceptedPrivacy: acceptedPrivacy as true,
    };

    switch (accountType) {
      case AppRole.CUSTOMER:
        return {
          accountType: AppRole.CUSTOMER,
          ...base,
          cpf,
          city,
        };
      case AppRole.NEXDRIVER:
        return {
          accountType: AppRole.NEXDRIVER,
          ...base,
          cpf,
          birthDate,
          cnhNumber,
          cnhCategory,
          vehicleType,
          pixKeyType,
          pixKey,
        };
      case AppRole.BUSINESS:
        return {
          accountType: AppRole.BUSINESS,
          ...base,
          cpf,
          legalName,
          tradeName,
          cnpj,
          stateRegistration,
          corporateEmail,
          corporatePhone,
        };
      case AppRole.NEXPARTNER:
        return {
          accountType: AppRole.NEXPARTNER,
          ...base,
          documentCpfCnpj,
          customSlug,
          pixKeyType,
          pixKey,
        };
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setFieldErrors({});

    if (password !== confirmPassword) {
      setFieldErrors({ confirmPassword: 'As senhas informadas não conferem.' });
      setFormError('Confirme corretamente a sua senha antes de continuar.');
      return;
    }

    const candidate = buildPayload();
    const parsed = RegisterAccountRequestSchema.safeParse(candidate);

    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = String(issue.path[0] || 'form');
        if (!nextErrors[key]) nextErrors[key] = issue.message;
      }
      setFieldErrors(nextErrors);
      setFormError('Revise os campos destacados abaixo antes de concluir o cadastro.');
      return;
    }

    setSubmitting(true);
    try {
      const result = await registerAccount(parsed.data);
      if (!result.success) {
        if (result.fieldErrors) setFieldErrors(result.fieldErrors);
        setFormError(result.message);
        return;
      }

      if (result.autoSignedIn && result.redirectPath) {
        navigate(result.redirectPath, { replace: true });
        return;
      }

      setConfirmationView({
        email: parsed.data.email,
        message: result.message,
        statusLabel: result.onboarding?.statusLabel,
        requiresEmailConfirmation: Boolean(result.requiresEmailConfirmation),
      });
    } finally {
      setSubmitting(false);
    }
  };

  const hasMinLen = password.length >= 8;
  const hasLetter = /[A-Za-z]/.test(password);
  const hasNumber = /\d/.test(password);

  if (confirmationView) {
    return (
      <div className="max-w-xl mx-auto py-8">
        <div className="bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8 shadow-sm space-y-6 text-center">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#F1FDF4] border border-[#22C55E]/40 flex items-center justify-center">
            {confirmationView.requiresEmailConfirmation ? (
              <MailCheck className="w-7 h-7 text-[#166534]" />
            ) : (
              <CheckCircle2 className="w-7 h-7 text-[#166534]" />
            )}
          </div>

          <div className="space-y-2">
            <h1 className="font-display text-2xl font-bold text-[#0B2E1E]">
              {confirmationView.requiresEmailConfirmation
                ? 'Confirme seu e-mail para ativar a conta'
                : 'Cadastro realizado com sucesso'}
            </h1>
            <p className="text-sm text-neutral-600 leading-relaxed">
              {confirmationView.message}
            </p>
          </div>

          <div className="bg-[#F8FAF9] border border-neutral-200 rounded-xl p-4 text-left text-xs space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-neutral-500">E-mail cadastrado</span>
              <span className="font-semibold text-[#111827]">{confirmationView.email}</span>
            </div>
            {confirmationView.statusLabel && (
              <div className="flex items-center justify-between gap-2">
                <span className="text-neutral-500">Status inicial do perfil</span>
                <span className="font-semibold text-[#166534]">
                  {confirmationView.statusLabel}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 pt-2">
            <Link
              to="/entrar"
              state={{ registeredEmail: confirmationView.email }}
              className="flex-1 inline-flex items-center justify-center px-5 py-3 text-sm font-bold text-[#0B2E1E] bg-[#22C55E] hover:bg-[#84CC16] rounded-xl transition-colors"
            >
              Ir para Login
            </Link>
            <Link
              to="/"
              className="flex-1 inline-flex items-center justify-center px-5 py-3 text-sm font-semibold text-[#0B2E1E] bg-[#F1FDF4] border border-[#166534]/20 hover:bg-[#22C55E]/20 rounded-xl transition-colors"
            >
              Voltar ao início
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const activeProfileOption =
    PROFILE_OPTIONS.find((opt) => opt.type === accountType) || PROFILE_OPTIONS[0];

  return (
    <div className="max-w-5xl mx-auto py-4 sm:py-6 space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#166534]">
            <ShieldCheck className="w-4 h-4" />
            <span>Cadastro oficial integrado ao Supabase Auth</span>
          </div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-[#0B2E1E]">
            Crie sua conta na NexColetas
          </h1>
          <p className="text-sm text-neutral-600 max-w-2xl">
            Escolha o perfil que melhor corresponde à sua atuação. Perfis administrativos não podem
            ser criados pelo cadastro público.
          </p>
        </div>

        <Link
          to="/entrar"
          className="text-xs font-bold text-[#166534] hover:text-[#0B2E1E] underline underline-offset-4 self-start md:self-auto"
        >
          Já tenho conta · Entrar
        </Link>
      </div>

      {/* Seletor dos 4 Perfis Públicos */}
      <div
        className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3"
        role="tablist"
        aria-label="Selecionar perfil de cadastro"
      >
        {PROFILE_OPTIONS.map((opt) => {
          const Icon = opt.icon;
          const selected = opt.type === accountType;
          return (
            <button
              key={opt.type}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => handleSelectProfile(opt)}
              className={`text-left p-4 rounded-xl border transition-all cursor-pointer space-y-2 ${
                selected
                  ? 'bg-[#0B2E1E] text-white border-[#0B2E1E] shadow-sm'
                  : 'bg-white text-[#111827] border-neutral-200 hover:border-[#166534]/50'
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <div
                  className={`w-9 h-9 rounded-lg flex items-center justify-center ${
                    selected ? 'bg-[#166534] text-[#84CC16]' : 'bg-[#F1FDF4] text-[#166534]'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                {selected && (
                  <span className="text-[11px] font-semibold text-[#84CC16]">Selecionado</span>
                )}
              </div>
              <div>
                <div className="font-display text-sm font-bold">{opt.label}</div>
                <p
                  className={`text-xs mt-0.5 leading-snug ${
                    selected ? 'text-white/80' : 'text-neutral-600'
                  }`}
                >
                  {opt.subtitle}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {/* Formulário Completo por Perfil */}
      <form
        onSubmit={handleSubmit}
        noValidate
        className="bg-white rounded-2xl border border-neutral-200 p-6 sm:p-8 shadow-sm space-y-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-neutral-200">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0B2E1E]">
              Dados de cadastro — {activeProfileOption.label}
            </h2>
            <p className="text-xs text-neutral-600 mt-0.5">{activeProfileOption.badgeText}</p>
          </div>
          <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-[#F1FDF4] text-[#166534] border border-[#166534]/20 font-semibold">
            Perfil: {accountType}
          </span>
        </div>

        {formError && (
          <div
            role="alert"
            className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-start gap-2.5"
          >
            <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>{formError}</span>
          </div>
        )}

        {/* Bloco 1: Identificação Pessoal / Representante */}
        <div className="space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wide text-[#166534]">
            1. Dados de acesso e identificação
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="reg-fullname" className="block text-xs font-semibold text-[#111827]">
                {accountType === AppRole.BUSINESS
                  ? 'Nome completo do representante legal *'
                  : 'Nome completo *'}
              </label>
              <input
                id="reg-fullname"
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Ex: Maria Clara Oliveira"
                className={`w-full px-3.5 py-2.5 text-sm rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#22C55E] ${
                  fieldErrors.fullName ? 'border-red-400' : 'border-neutral-300'
                }`}
              />
              {fieldErrors.fullName && (
                <p className="text-xs text-red-600">{fieldErrors.fullName}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reg-email" className="block text-xs font-semibold text-[#111827]">
                E-mail de acesso *
              </label>
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="voce@exemplo.com.br"
                className={`w-full px-3.5 py-2.5 text-sm rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#22C55E] ${
                  fieldErrors.email ? 'border-red-400' : 'border-neutral-300'
                }`}
              />
              {fieldErrors.email && <p className="text-xs text-red-600">{fieldErrors.email}</p>}
            </div>

            <div className="space-y-1.5">
              <label htmlFor="reg-phone" className="block text-xs font-semibold text-[#111827]">
                Telefone / WhatsApp com DDD *
              </label>
              <input
                id="reg-phone"
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="(33) 99999-0000"
                className={`w-full px-3.5 py-2.5 text-sm rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#22C55E] ${
                  fieldErrors.phone ? 'border-red-400' : 'border-neutral-300'
                }`}
              />
              {fieldErrors.phone && <p className="text-xs text-red-600">{fieldErrors.phone}</p>}
            </div>

            {accountType !== AppRole.NEXPARTNER && (
              <div className="space-y-1.5">
                <label htmlFor="reg-cpf" className="block text-xs font-semibold text-[#111827]">
                  CPF {accountType === AppRole.NEXDRIVER ? '*' : '(opcional)'}
                </label>
                <input
                  id="reg-cpf"
                  type="text"
                  value={cpf}
                  onChange={(e) => setCpf(e.target.value)}
                  placeholder="000.000.000-00"
                  className={`w-full px-3.5 py-2.5 text-sm rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#22C55E] ${
                    fieldErrors.cpf ? 'border-red-400' : 'border-neutral-300'
                  }`}
                />
                {fieldErrors.cpf && <p className="text-xs text-red-600">{fieldErrors.cpf}</p>}
              </div>
            )}

            {accountType === AppRole.CUSTOMER && (
              <div className="space-y-1.5">
                <label htmlFor="reg-city" className="block text-xs font-semibold text-[#111827]">
                  Cidade principal (MG)
                </label>
                <input
                  id="reg-city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Manhuaçu"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-neutral-300 focus:outline-none focus:ring-2 focus:ring-[#22C55E]"
                />
              </div>
            )}
          </div>
        </div>

        {/* Bloco 2: Campos Específicos por Perfil */}
        {accountType === AppRole.NEXDRIVER && (
          <div className="space-y-4 pt-4 border-t border-neutral-200">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#166534]">
              2. Dados do Operador NexDriver & Recebimentos
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="reg-birthdate" className="block text-xs font-semibold text-[#111827]">
                  Data de nascimento *
                </label>
                <input
                  id="reg-birthdate"
                  type="date"
                  required
                  value={birthDate}
                  onChange={(e) => setBirthDate(e.target.value)}
                  className={`w-full px-3.5 py-2.5 text-sm rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#22C55E] ${
                    fieldErrors.birthDate ? 'border-red-400' : 'border-neutral-300'
                  }`}
                />
                {fieldErrors.birthDate && (
                  <p className="text-xs text-red-600">{fieldErrors.birthDate}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-cnh" className="block text-xs font-semibold text-[#111827]">
                  Número da CNH *
                </label>
                <input
                  id="reg-cnh"
                  type="text"
                  required
                  value={cnhNumber}
                  onChange={(e) => setCnhNumber(e.target.value)}
                  placeholder="00000000000"
                  className={`w-full px-3.5 py-2.5 text-sm rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#22C55E] ${
                    fieldErrors.cnhNumber ? 'border-red-400' : 'border-neutral-300'
                  }`}
                />
                {fieldErrors.cnhNumber && (
                  <p className="text-xs text-red-600">{fieldErrors.cnhNumber}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-cnh-cat" className="block text-xs font-semibold text-[#111827]">
                  Categoria CNH *
                </label>
                <select
                  id="reg-cnh-cat"
                  value={cnhCategory}
                  onChange={(e) =>
                    setCnhCategory(e.target.value as 'A' | 'B' | 'AB' | 'C' | 'D' | 'E')
                  }
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-neutral-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#22C55E]"
                >
                  <option value="A">Categoria A (Moto)</option>
                  <option value="B">Categoria B (Carro/Utilitário)</option>
                  <option value="AB">Categoria AB</option>
                  <option value="C">Categoria C</option>
                  <option value="D">Categoria D</option>
                  <option value="E">Categoria E</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-vehicle" className="block text-xs font-semibold text-[#111827]">
                  Veículo principal *
                </label>
                <select
                  id="reg-vehicle"
                  value={vehicleType}
                  onChange={(e) =>
                    setVehicleType(
                      e.target.value as
                        | 'MOTO'
                        | 'CARRO_PASSEIO'
                        | 'UTILITARIO'
                        | 'VAN'
                        | 'CAMINHONETE'
                    )
                  }
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-neutral-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#22C55E]"
                >
                  <option value="MOTO">Motocicleta</option>
                  <option value="CARRO_PASSEIO">Carro de passeio</option>
                  <option value="UTILITARIO">Utilitário (Fiorino/Strada)</option>
                  <option value="VAN">Van / Furgão</option>
                  <option value="CAMINHONETE">Caminhonete</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-pix-type" className="block text-xs font-semibold text-[#111827]">
                  Tipo de chave PIX *
                </label>
                <select
                  id="reg-pix-type"
                  value={pixKeyType}
                  onChange={(e) => setPixKeyType(e.target.value as PixKeyType)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-neutral-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#22C55E]"
                >
                  <option value="CPF">CPF</option>
                  <option value="EMAIL">E-mail</option>
                  <option value="TELEFONE">Telefone</option>
                  <option value="ALEATORIA">Chave Aleatória</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-pix-key" className="block text-xs font-semibold text-[#111827]">
                  Chave PIX *
                </label>
                <input
                  id="reg-pix-key"
                  type="text"
                  required
                  value={pixKey}
                  onChange={(e) => setPixKey(e.target.value)}
                  placeholder="Informe sua chave PIX"
                  className={`w-full px-3.5 py-2.5 text-sm rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#22C55E] ${
                    fieldErrors.pixKey ? 'border-red-400' : 'border-neutral-300'
                  }`}
                />
                {fieldErrors.pixKey && (
                  <p className="text-xs text-red-600">{fieldErrors.pixKey}</p>
                )}
              </div>
            </div>
          </div>
        )}

        {accountType === AppRole.BUSINESS && (
          <div className="space-y-4 pt-4 border-t border-neutral-200">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#166534]">
              2. Dados da Empresa (Conta B2B)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="reg-legal-name" className="block text-xs font-semibold text-[#111827]">
                  Razão Social *
                </label>
                <input
                  id="reg-legal-name"
                  type="text"
                  required
                  value={legalName}
                  onChange={(e) => setLegalName(e.target.value)}
                  placeholder="Ex: Distribuidora Zona da Mata Ltda"
                  className={`w-full px-3.5 py-2.5 text-sm rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#22C55E] ${
                    fieldErrors.legalName ? 'border-red-400' : 'border-neutral-300'
                  }`}
                />
                {fieldErrors.legalName && (
                  <p className="text-xs text-red-600">{fieldErrors.legalName}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-trade-name" className="block text-xs font-semibold text-[#111827]">
                  Nome Fantasia *
                </label>
                <input
                  id="reg-trade-name"
                  type="text"
                  required
                  value={tradeName}
                  onChange={(e) => setTradeName(e.target.value)}
                  placeholder="Ex: Distribuidora Manhuaçu"
                  className={`w-full px-3.5 py-2.5 text-sm rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#22C55E] ${
                    fieldErrors.tradeName ? 'border-red-400' : 'border-neutral-300'
                  }`}
                />
                {fieldErrors.tradeName && (
                  <p className="text-xs text-red-600">{fieldErrors.tradeName}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-cnpj" className="block text-xs font-semibold text-[#111827]">
                  CNPJ *
                </label>
                <input
                  id="reg-cnpj"
                  type="text"
                  required
                  value={cnpj}
                  onChange={(e) => setCnpj(e.target.value)}
                  placeholder="00.000.000/0001-00"
                  className={`w-full px-3.5 py-2.5 text-sm rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#22C55E] ${
                    fieldErrors.cnpj ? 'border-red-400' : 'border-neutral-300'
                  }`}
                />
                {fieldErrors.cnpj && <p className="text-xs text-red-600">{fieldErrors.cnpj}</p>}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-ie" className="block text-xs font-semibold text-[#111827]">
                  Inscrição Estadual (opcional)
                </label>
                <input
                  id="reg-ie"
                  type="text"
                  value={stateRegistration}
                  onChange={(e) => setStateRegistration(e.target.value)}
                  placeholder="Isento ou número IE"
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-neutral-300 focus:outline-none focus:ring-2 focus:ring-[#22C55E]"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-corp-email" className="block text-xs font-semibold text-[#111827]">
                  E-mail corporativo / financeiro *
                </label>
                <input
                  id="reg-corp-email"
                  type="email"
                  required
                  value={corporateEmail}
                  onChange={(e) => setCorporateEmail(e.target.value)}
                  placeholder="financeiro@suaempresa.com.br"
                  className={`w-full px-3.5 py-2.5 text-sm rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#22C55E] ${
                    fieldErrors.corporateEmail ? 'border-red-400' : 'border-neutral-300'
                  }`}
                />
                {fieldErrors.corporateEmail && (
                  <p className="text-xs text-red-600">{fieldErrors.corporateEmail}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-corp-phone" className="block text-xs font-semibold text-[#111827]">
                  Telefone comercial *
                </label>
                <input
                  id="reg-corp-phone"
                  type="tel"
                  required
                  value={corporatePhone}
                  onChange={(e) => setCorporatePhone(e.target.value)}
                  placeholder="(33) 3331-0000"
                  className={`w-full px-3.5 py-2.5 text-sm rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#22C55E] ${
                    fieldErrors.corporatePhone ? 'border-red-400' : 'border-neutral-300'
                  }`}
                />
                {fieldErrors.corporatePhone && (
                  <p className="text-xs text-red-600">{fieldErrors.corporatePhone}</p>
                )}
              </div>
            </div>
          </div>
        )}

        {accountType === AppRole.NEXPARTNER && (
          <div className="space-y-4 pt-4 border-t border-neutral-200">
            <h3 className="text-xs font-bold uppercase tracking-wide text-[#166534]">
              2. Dados do Afiliado (NexPartners)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label htmlFor="reg-doc" className="block text-xs font-semibold text-[#111827]">
                  CPF ou CNPJ do afiliado *
                </label>
                <input
                  id="reg-doc"
                  type="text"
                  required
                  value={documentCpfCnpj}
                  onChange={(e) => setDocumentCpfCnpj(e.target.value)}
                  placeholder="000.000.000-00 ou 00.000.000/0001-00"
                  className={`w-full px-3.5 py-2.5 text-sm rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#22C55E] ${
                    fieldErrors.documentCpfCnpj ? 'border-red-400' : 'border-neutral-300'
                  }`}
                />
                {fieldErrors.documentCpfCnpj && (
                  <p className="text-xs text-red-600">{fieldErrors.documentCpfCnpj}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-slug" className="block text-xs font-semibold text-[#111827]">
                  Slug desejado para indicação *
                </label>
                <div className="flex items-center">
                  <span className="px-3 py-2.5 text-xs font-mono bg-neutral-100 border border-r-0 border-neutral-300 rounded-l-xl text-neutral-600">
                    /r/
                  </span>
                  <input
                    id="reg-slug"
                    type="text"
                    required
                    value={customSlug}
                    onChange={(e) =>
                      setCustomSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ''))
                    }
                    placeholder="manhuacu-parceiro"
                    className={`w-full px-3.5 py-2.5 text-sm rounded-r-xl border focus:outline-none focus:ring-2 focus:ring-[#22C55E] ${
                      fieldErrors.customSlug ? 'border-red-400' : 'border-neutral-300'
                    }`}
                  />
                </div>
                {fieldErrors.customSlug && (
                  <p className="text-xs text-red-600">{fieldErrors.customSlug}</p>
                )}
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-aff-pix-type" className="block text-xs font-semibold text-[#111827]">
                  Tipo de chave PIX *
                </label>
                <select
                  id="reg-aff-pix-type"
                  value={pixKeyType}
                  onChange={(e) => setPixKeyType(e.target.value as PixKeyType)}
                  className="w-full px-3.5 py-2.5 text-sm rounded-xl border border-neutral-300 bg-white focus:outline-none focus:ring-2 focus:ring-[#22C55E]"
                >
                  <option value="CPF">CPF</option>
                  <option value="CNPJ">CNPJ</option>
                  <option value="EMAIL">E-mail</option>
                  <option value="TELEFONE">Telefone</option>
                  <option value="ALEATORIA">Chave Aleatória</option>
                </select>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="reg-aff-pix-key" className="block text-xs font-semibold text-[#111827]">
                  Chave PIX para repasses futuros *
                </label>
                <input
                  id="reg-aff-pix-key"
                  type="text"
                  required
                  value={pixKey}
                  onChange={(e) => setPixKey(e.target.value)}
                  placeholder="Informe sua chave PIX"
                  className={`w-full px-3.5 py-2.5 text-sm rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#22C55E] ${
                    fieldErrors.pixKey ? 'border-red-400' : 'border-neutral-300'
                  }`}
                />
                {fieldErrors.pixKey && (
                  <p className="text-xs text-red-600">{fieldErrors.pixKey}</p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Bloco 3: Segurança da Senha e Consentimentos LGPD */}
        <div className="space-y-4 pt-4 border-t border-neutral-200">
          <h3 className="text-xs font-bold uppercase tracking-wide text-[#166534]">
            {accountType === AppRole.CUSTOMER ? '2' : '3'}. Segurança e consentimentos LGPD
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="reg-password" className="block text-xs font-semibold text-[#111827]">
                Crie uma senha *
              </label>
              <div className="relative">
                <input
                  id="reg-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Mínimo 8 caracteres com letras e números"
                  className={`w-full pr-11 px-3.5 py-2.5 text-sm rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#22C55E] ${
                    fieldErrors.password ? 'border-red-400' : 'border-neutral-300'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-neutral-500 hover:text-[#0B2E1E] cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <div className="flex flex-wrap gap-3 text-[11px] pt-1">
                <span className={hasMinLen ? 'text-[#166534] font-semibold' : 'text-neutral-500'}>
                  {hasMinLen ? '✓' : '·'} 8+ caracteres
                </span>
                <span className={hasLetter ? 'text-[#166534] font-semibold' : 'text-neutral-500'}>
                  {hasLetter ? '✓' : '·'} Letra
                </span>
                <span className={hasNumber ? 'text-[#166534] font-semibold' : 'text-neutral-500'}>
                  {hasNumber ? '✓' : '·'} Número
                </span>
              </div>
              {fieldErrors.password && (
                <p className="text-xs text-red-600">{fieldErrors.password}</p>
              )}
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reg-confirm-password"
                className="block text-xs font-semibold text-[#111827]"
              >
                Confirmar senha *
              </label>
              <input
                id="reg-confirm-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Repita a senha escolhida"
                className={`w-full px-3.5 py-2.5 text-sm rounded-xl border focus:outline-none focus:ring-2 focus:ring-[#22C55E] ${
                  fieldErrors.confirmPassword ? 'border-red-400' : 'border-neutral-300'
                }`}
              />
              {fieldErrors.confirmPassword && (
                <p className="text-xs text-red-600">{fieldErrors.confirmPassword}</p>
              )}
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            <label className="flex items-start gap-2.5 text-xs text-neutral-700 cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedTerms}
                onChange={(e) => setAcceptedTerms(e.target.checked)}
                className="mt-0.5 rounded border-neutral-300 text-[#166534] focus:ring-[#22C55E]"
              />
              <span>
                Li e aceito os{' '}
                <Link
                  to="/termos-de-uso"
                  target="_blank"
                  className="font-semibold text-[#166534] underline"
                >
                  Termos de Uso da NexColetas
                </Link>
                .
              </span>
            </label>
            {fieldErrors.acceptedTerms && (
              <p className="text-xs text-red-600">{fieldErrors.acceptedTerms}</p>
            )}

            <label className="flex items-start gap-2.5 text-xs text-neutral-700 cursor-pointer">
              <input
                type="checkbox"
                checked={acceptedPrivacy}
                onChange={(e) => setAcceptedPrivacy(e.target.checked)}
                className="mt-0.5 rounded border-neutral-300 text-[#166534] focus:ring-[#22C55E]"
              />
              <span>
                Li e concordo com a{' '}
                <Link
                  to="/privacidade"
                  target="_blank"
                  className="font-semibold text-[#166534] underline"
                >
                  Política de Privacidade e tratamento de dados (LGPD)
                </Link>
                .
              </span>
            </label>
            {fieldErrors.acceptedPrivacy && (
              <p className="text-xs text-red-600">{fieldErrors.acceptedPrivacy}</p>
            )}
          </div>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
          <p className="text-xs text-neutral-500">
            Sua senha é protegida diretamente pelo Supabase Auth e nunca é armazenada em texto puro.
          </p>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 px-6 py-3 text-sm font-bold text-[#0B2E1E] bg-[#22C55E] hover:bg-[#84CC16] disabled:opacity-60 rounded-xl transition-colors cursor-pointer shrink-0"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Criando cadastro...</span>
              </>
            ) : (
              <span>Concluir cadastro ({activeProfileOption.label})</span>
            )}
          </button>
        </div>
      </form>
    </div>
  );
};
