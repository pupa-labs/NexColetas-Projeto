import React from 'react';
import { ShieldCheck, ShieldAlert } from 'lucide-react';

interface VerifiedBadgeProps {
  isVerified: boolean;
  entityType?: 'NEXDRIVER' | 'BUSINESS';
  validUntil?: string | null;
  compact?: boolean;
}

/**
 * Selo Oficial NexColetas Verificado (Seção 10 do Markup Funcional)
 * Regra obrigatória: Somente exibe o estado verificado quando todos os documentos
 * obrigatórios estiverem aprovados e vigentes no NexVerify.
 */
export const VerifiedBadge: React.FC<VerifiedBadgeProps> = ({
  isVerified,
  entityType = 'NEXDRIVER',
  validUntil,
  compact = false,
}) => {
  const entityLabel =
    entityType === 'BUSINESS' ? 'Empresa Verificada NexColetas' : 'Operador Verificado NexColetas';

  if (!isVerified) {
    return (
      <div className="inline-flex items-center gap-1.5 text-xs text-neutral-600">
        <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
        <span>Verificação documental pendente (NexVerify)</span>
      </div>
    );
  }

  if (compact) {
    return (
      <span
        className="inline-flex items-center gap-1 text-xs font-semibold text-[#0B2E1E]"
        title={entityLabel}
      >
        <ShieldCheck className="w-4 h-4 text-[#166534] shrink-0" />
        <span>Verificado NexColetas</span>
      </span>
    );
  }

  return (
    <div className="p-3.5 rounded-xl bg-[#F1FDF4] border border-[#22C55E]/60 flex items-center justify-between gap-3">
      <div className="flex items-center gap-2.5">
        <div className="w-8 h-8 rounded-lg bg-[#166534] text-white flex items-center justify-center shrink-0">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div>
          <div className="text-xs font-bold text-[#0B2E1E]">{entityLabel}</div>
          <div className="text-[11px] text-[#0B2E1E]/80">
            Documentação aprovada e auditada pelo módulo NexVerify
          </div>
        </div>
      </div>
      {validUntil && (
        <span className="font-mono text-[11px] text-[#0B2E1E] whitespace-nowrap">
          Válido até {validUntil}
        </span>
      )}
    </div>
  );
};
