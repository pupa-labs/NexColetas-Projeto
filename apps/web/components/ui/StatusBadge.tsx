import React from 'react';
import { CheckCircle2, Clock, AlertTriangle, XCircle } from 'lucide-react';
import {
  DriverStatus,
  PaymentStatus,
  ServiceStatus,
  VerificationStatus,
} from '../../../../shared/types/index.ts';
import {
  DRIVER_STATUS_META,
  PAYMENT_STATUS_META,
  SERVICE_STATUS_META,
  VERIFICATION_STATUS_META,
} from '../../design-system/tokens.ts';

interface StatusBadgeProps {
  domain: 'service' | 'driver' | 'verification' | 'payment';
  status: ServiceStatus | DriverStatus | VerificationStatus | PaymentStatus;
}

/**
 * Componente Semântico de Status (Zero Hue-Only Signaling):
 * Combina ícone explícito + texto em português + contraste acessível WCAG AA.
 */
export const StatusBadge: React.FC<StatusBadgeProps> = ({ domain, status }) => {
  let meta: { label: string; tone: 'green' | 'amber' | 'neutral' | 'red' } = {
    label: String(status),
    tone: 'neutral',
  };

  if (domain === 'service' && status in SERVICE_STATUS_META) {
    meta = SERVICE_STATUS_META[status as ServiceStatus];
  } else if (domain === 'driver' && status in DRIVER_STATUS_META) {
    meta = DRIVER_STATUS_META[status as DriverStatus];
  } else if (domain === 'verification' && status in VERIFICATION_STATUS_META) {
    meta = VERIFICATION_STATUS_META[status as VerificationStatus];
  } else if (domain === 'payment' && status in PAYMENT_STATUS_META) {
    meta = PAYMENT_STATUS_META[status as PaymentStatus];
  }

  const toneConfig = {
    green: {
      text: 'text-[#0B2E1E]',
      icon: <CheckCircle2 className="w-3.5 h-3.5 text-[#166534] shrink-0" />,
    },
    amber: {
      text: 'text-amber-800',
      icon: <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />,
    },
    red: {
      text: 'text-red-700',
      icon: <XCircle className="w-3.5 h-3.5 text-red-600 shrink-0" />,
    },
    neutral: {
      text: 'text-neutral-700',
      icon: <AlertTriangle className="w-3.5 h-3.5 text-neutral-500 shrink-0" />,
    },
  }[meta.tone];

  return (
    <span
      className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${toneConfig.text}`}
    >
      {toneConfig.icon}
      <span>{meta.label}</span>
    </span>
  );
};
