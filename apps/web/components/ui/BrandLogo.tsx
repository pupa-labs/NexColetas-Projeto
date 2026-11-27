import React, { useState } from 'react';
import { NEX_BRAND_ASSETS, NEX_BRAND_IDENTITY } from '../../design-system/tokens.ts';

export type BrandLogoVariant =
  | 'dark'
  | 'light'
  | 'monochrome'
  | 'symbol'
  | 'compact'
  // Compatibilidade retroativa com referências da Etapa A/B
  | 'onDark'
  | 'onLight';

interface BrandLogoProps {
  variant?: BrandLogoVariant;
  size?: 'sm' | 'md' | 'lg';
  /** Exibe a assinatura institucional ("Sua coleta. Nossa conexão." ou "Logística de Coletas Urbanas") abaixo da marca quando aplicável */
  showTagline?: boolean;
  /** Na variante 'symbol', exibe o ícone de aplicativo com borda arredondada (true) ou o símbolo vetorial isolado sem moldura (false) */
  framed?: boolean;
  /** Na variante 'compact', controla se o texto deve contrastar sobre fundo escuro (true) ou claro (false) */
  onDarkSurface?: boolean;
  className?: string;
}

const HORIZONTAL_HEIGHT_CLASS: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-8 sm:h-9',
  md: 'h-9 sm:h-10',
  lg: 'h-12 sm:h-14',
};

const SYMBOL_HEIGHT_CLASS: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-8 w-8',
  md: 'h-10 w-10',
  lg: 'h-14 w-14',
};

/**
 * Componente Oficial de Marca NexColetas
 * Utiliza os ativos oficiais extraídos diretamente da prancha de identidade visual:
 * - dark: logo horizontal completo para fundos escuros (#0B2E1E)
 * - light: logo horizontal completo para fundos claros (#FFFFFF / #F1FDF4)
 * - monochrome: logo horizontal monocromático branco
 * - symbol: ícone de aplicativo ou símbolo isolado
 * - compact: símbolo oficial + wordmark Montserrat limpo para cabeçalhos mobile estreitos
 */
export const BrandLogo: React.FC<BrandLogoProps> = ({
  variant = 'dark',
  size = 'md',
  showTagline = false,
  framed = true,
  onDarkSurface = true,
  className = '',
}) => {
  const [imageFailed, setImageFailed] = useState(false);

  // Normalização retroativa
  const normalizedVariant: 'dark' | 'light' | 'monochrome' | 'symbol' | 'compact' =
    variant === 'onDark' ? 'dark' : variant === 'onLight' ? 'light' : variant;

  const altText = `${NEX_BRAND_IDENTITY.name} — ${NEX_BRAND_IDENTITY.visualSignature}`;

  if (normalizedVariant === 'symbol') {
    const src = framed ? NEX_BRAND_ASSETS.appIcon : NEX_BRAND_ASSETS.symbol;
    return (
      <span className={`inline-flex items-center justify-center select-none shrink-0 ${className}`}>
        {!imageFailed ? (
          <img
            src={src}
            alt={altText}
            onError={() => setImageFailed(true)}
            className={`${
              framed ? `${SYMBOL_HEIGHT_CLASS[size]} rounded-xl` : `${HORIZONTAL_HEIGHT_CLASS[size]} w-auto`
            } object-contain block`}
            decoding="async"
          />
        ) : (
          <span
            className={`${SYMBOL_HEIGHT_CLASS[size]} rounded-xl bg-[#166534] text-white font-display font-extrabold text-sm inline-flex items-center justify-center`}
          >
            N
          </span>
        )}
      </span>
    );
  }

  if (normalizedVariant === 'compact') {
    const symHeight = size === 'sm' ? 'h-7' : size === 'lg' ? 'h-10' : 'h-8';
    const textSize = size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg';

    return (
      <span className={`inline-flex items-center gap-2 select-none shrink-0 ${className}`}>
        {!imageFailed ? (
          <img
            src={NEX_BRAND_ASSETS.symbol}
            alt=""
            aria-hidden="true"
            onError={() => setImageFailed(true)}
            className={`${symHeight} w-auto object-contain block shrink-0`}
            decoding="async"
          />
        ) : (
          <span className="h-7 w-7 rounded-lg bg-[#166534] text-white font-display font-extrabold text-xs inline-flex items-center justify-center shrink-0">
            N
          </span>
        )}
        <span className="flex flex-col leading-none">
          <span className={`font-display font-extrabold italic tracking-tight whitespace-nowrap ${textSize}`}>
            <span className={onDarkSurface ? 'text-white' : 'text-[#0B2E1E]'}>Nex</span>
            <span className={onDarkSurface ? 'text-[#22C55E]' : 'text-[#166534]'}>Coletas</span>
          </span>
          {showTagline && (
            <span
              className={`text-[9.5px] font-medium uppercase tracking-[0.09em] mt-0.5 whitespace-nowrap ${
                onDarkSurface ? 'text-white/75' : 'text-[#111827]/70'
              }`}
            >
              {NEX_BRAND_IDENTITY.visualSignature}
            </span>
          )}
        </span>
      </span>
    );
  }

  const assetSrc =
    normalizedVariant === 'light'
      ? NEX_BRAND_ASSETS.logoLight
      : normalizedVariant === 'monochrome'
        ? NEX_BRAND_ASSETS.logoMonochrome
        : NEX_BRAND_ASSETS.logoDark;

  const isDarkTextSurface = normalizedVariant === 'light';

  return (
    <span className={`inline-flex flex-col items-start select-none shrink-0 ${className}`}>
      {!imageFailed ? (
        <img
          src={assetSrc}
          alt={altText}
          onError={() => setImageFailed(true)}
          className={`${HORIZONTAL_HEIGHT_CLASS[size]} w-auto max-w-full object-contain block`}
          decoding="async"
        />
      ) : (
        <span className="font-display font-extrabold italic tracking-tight text-lg whitespace-nowrap">
          <span className={isDarkTextSurface ? 'text-[#0B2E1E]' : 'text-white'}>Nex</span>
          <span className={isDarkTextSurface ? 'text-[#166534]' : 'text-[#22C55E]'}>Coletas</span>
        </span>
      )}
      {showTagline && (
        <span
          className={`mt-1 text-[11px] font-medium tracking-wide whitespace-nowrap ${
            isDarkTextSurface ? 'text-[#111827]/70' : 'text-white/75'
          }`}
        >
          {NEX_BRAND_IDENTITY.slogan}
        </span>
      )}
    </span>
  );
};
