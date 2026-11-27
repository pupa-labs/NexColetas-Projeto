import React from 'react';
import { Smartphone, Monitor, CheckCircle2, X } from 'lucide-react';
import { BrandLogo } from './BrandLogo.tsx';

interface PwaInstallGuideModalProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Guia Visual de Instalação PWA (Android, iOS/Safari e Desktop)
 * Exibe o ícone oficial do aplicativo NexColetas e instruções reais por plataforma.
 */
export const PwaInstallGuideModal: React.FC<PwaInstallGuideModalProps> = ({
  isOpen,
  onClose,
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pwa-modal-title"
    >
      <div className="bg-white border border-neutral-200 rounded-2xl max-w-2xl w-full p-6 shadow-lg">
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-neutral-200">
          <div className="flex items-start gap-3.5">
            <BrandLogo variant="symbol" size="lg" framed className="shrink-0" />
            <div>
              <div className="text-xs font-semibold text-[#166534]">
                Aplicativo Web Instalável (PWA) · Android, iOS e Computador
              </div>
              <h2 id="pwa-modal-title" className="text-lg font-bold text-[#0B2E1E] mt-0.5">
                Instale o App NexColetas no seu Dispositivo
              </h2>
              <p className="text-xs text-neutral-600 mt-1">
                Acesso rápido direto da tela inicial, leve, seguro e atualizado automaticamente sem precisar de loja.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar guia de instalação PWA"
            className="p-1.5 rounded-lg text-neutral-500 hover:bg-neutral-100 hover:text-[#111827] transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-5">
          {/* Android */}
          <div className="p-4 rounded-xl bg-[#F8FAF9] border border-neutral-200">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0B2E1E]">
              <Smartphone className="w-4 h-4 text-[#166534]" />
              <span>Android (Chrome)</span>
            </div>
            <ol className="mt-3 space-y-2 text-xs text-neutral-700">
              <li>1. Abra a NexColetas no Google Chrome.</li>
              <li>2. Toque no menu superior ou no banner <strong>&ldquo;Instalar App&rdquo;</strong>.</li>
              <li>3. Confirme em <strong>&ldquo;Adicionar à Tela Inicial&rdquo;</strong>.</li>
            </ol>
          </div>

          {/* iOS / iPadOS */}
          <div className="p-4 rounded-xl bg-[#F8FAF9] border border-neutral-200">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0B2E1E]">
              <Smartphone className="w-4 h-4 text-[#166534]" />
              <span>iPhone & iPad (Safari)</span>
            </div>
            <ol className="mt-3 space-y-2 text-xs text-neutral-700">
              <li>1. Acesse pelo navegador <strong>Safari</strong> no iOS.</li>
              <li>2. Toque no ícone <strong>Compartilhar</strong> na barra inferior.</li>
              <li>3. Selecione <strong>&ldquo;Adicionar à Tela de Início&rdquo;</strong>.</li>
            </ol>
          </div>

          {/* Desktop */}
          <div className="p-4 rounded-xl bg-[#F8FAF9] border border-neutral-200">
            <div className="flex items-center gap-2 text-xs font-bold text-[#0B2E1E]">
              <Monitor className="w-4 h-4 text-[#166534]" />
              <span>Computador (Chrome / Edge)</span>
            </div>
            <ol className="mt-3 space-y-2 text-xs text-neutral-700">
              <li>1. Clique no ícone de instalação na barra de endereço.</li>
              <li>2. Confirme em <strong>&ldquo;Instalar NexColetas&rdquo;</strong>.</li>
              <li>3. O aplicativo abrirá em janela dedicada.</li>
            </ol>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-neutral-200 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div className="flex items-center gap-2 text-xs text-neutral-600">
            <CheckCircle2 className="w-4 h-4 text-[#166534] shrink-0" />
            <span>
              Nota de segurança: Operações financeiras e confirmações NexPay exigem conexão online ativa com o backend.
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-white bg-[#0B2E1E] hover:bg-[#166534] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Entendi
          </button>
        </div>
      </div>
    </div>
  );
};
