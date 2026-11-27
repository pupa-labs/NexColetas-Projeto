import React from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Building2, Lock, ShieldCheck, Truck, User, Users } from 'lucide-react';
import { BrandLogo } from '../../components/ui/BrandLogo.tsx';

interface AuthEntryPlaceholderPageProps {
  mode: 'login' | 'register';
}

const PROFILE_LABELS: Record<string, { label: string; icon: React.ComponentType<{ className?: string }> }> = {
  cliente: { label: 'Cliente (Solicitante)', icon: User },
  operador: { label: 'Operador Parceiro (NexDriver)', icon: Truck },
  empresa: { label: 'Conta Empresarial (B2B)', icon: Building2 },
  afiliado: { label: 'Afiliado Comercial (NexPartners)', icon: Users },
};

export const AuthEntryPlaceholderPage: React.FC<AuthEntryPlaceholderPageProps> = ({ mode }) => {
  const [searchParams] = useSearchParams();
  const requestedProfile = searchParams.get('perfil') || 'cliente';
  const profileInfo = PROFILE_LABELS[requestedProfile] || PROFILE_LABELS.cliente;
  const ProfileIcon = profileInfo.icon;

  const isLogin = mode === 'login';

  return (
    <div className="max-w-xl mx-auto py-4 space-y-6">
      <div className="bg-white border border-neutral-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="space-y-3">
          <BrandLogo variant="light" size="md" />
          <div className="pt-2 space-y-1.5">
            <h1 className="text-2xl font-bold text-[#0B2E1E] tracking-tight">
              {isLogin ? 'Entrar na NexColetas' : 'Criar conta na NexColetas'}
            </h1>
            <p className="text-sm text-neutral-600 leading-relaxed">
              {isLogin
                ? 'A autenticação oficial utilizará exclusivamente o Supabase Auth com validação de sessão e permissões RBAC no backend.'
                : 'O cadastro de novos usuários e a atribuição controlada de perfis serão ativados na próxima fase do cronograma.'}
            </p>
          </div>
        </div>

        {!isLogin && (
          <div className="p-4 rounded-xl bg-[#F8FAF9] border border-neutral-200 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-[#F1FDF4] border border-[#166534]/20 text-[#166534] flex items-center justify-center shrink-0">
              <ProfileIcon className="w-4 h-4" />
            </div>
            <div className="text-xs">
              <span className="text-neutral-500 block">Perfil selecionado para cadastro</span>
              <span className="font-bold text-[#0B2E1E] text-sm">{profileInfo.label}</span>
            </div>
          </div>
        )}

        <div className="p-4 rounded-xl bg-[#F1FDF4] border border-[#166534]/30 space-y-2 text-xs text-[#0B2E1E]">
          <div className="flex items-center gap-2 font-bold">
            <Lock className="w-4 h-4 text-[#166534] shrink-0" />
            <span>Módulo programado para a ETAPA C — Login, Cadastro e Autenticação</span>
          </div>
          <p className="leading-relaxed">
            Seguindo a regra de não criar autenticação paralela nem telas simuladas sem backend real, o formulário completo de login, recuperação de senha e cadastro conectado ao <strong>Supabase Auth</strong> será implementado na <strong>Etapa C</strong> após sua autorização.
          </p>
        </div>

        <div className="flex items-center justify-between gap-3 pt-2 border-t border-neutral-100 text-xs">
          <Link
            to={isLogin ? '/cadastro' : '/entrar'}
            className="font-semibold text-[#0B2E1E] hover:text-[#166534] transition-colors"
          >
            {isLogin ? 'Ver página de Cadastro (/cadastro)' : 'Ver página de Login (/entrar)'}
          </Link>
          <Link
            to="/sistema/fundacao"
            className="inline-flex items-center gap-1.5 font-semibold text-neutral-600 hover:text-[#0B2E1E] transition-colors"
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Validar Supabase Auth (Fase 01)</span>
          </Link>
        </div>
      </div>

      <div className="text-center">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B2E1E] hover:text-[#166534] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Voltar para a Página Inicial</span>
        </Link>
      </div>
    </div>
  );
};
