import React, { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Compass,
  Loader2,
  MapPin,
  Radar,
  XCircle,
} from 'lucide-react';
import { OPERATIONAL_BASE_MANHUACU } from '../../../../shared/constants/index.ts';

interface CoverageEvaluationResponse {
  withinRadius: boolean;
  municipalityEnabled: boolean;
  isCovered: boolean;
  distanceFromBaseKm: number;
  maxRadiusKm: number;
  reason: string;
}

interface PresetCityOption {
  name: string;
  state: string;
  latitude: number;
  longitude: number;
  note: string;
  mapX: number;
  mapY: number;
  labelDy: number;
  enabledInBase: boolean;
}

const PRESET_CITIES: PresetCityOption[] = [
  {
    name: 'Manhuaçu',
    state: 'MG',
    latitude: -20.2572,
    longitude: -42.0336,
    note: 'Base Operacional Central',
    mapX: 180,
    mapY: 165,
    labelDy: 19,
    enabledInBase: true,
  },
  {
    name: 'Reduto',
    state: 'MG',
    latitude: -20.2336,
    longitude: -41.9881,
    note: 'Município habilitado',
    mapX: 222,
    mapY: 146,
    labelDy: -10,
    enabledInBase: true,
  },
  {
    name: 'Manhumirim',
    state: 'MG',
    latitude: -20.3622,
    longitude: -41.9581,
    note: 'Município habilitado',
    mapX: 235,
    mapY: 204,
    labelDy: 17,
    enabledInBase: true,
  },
  {
    name: 'Simonésia',
    state: 'MG',
    latitude: -20.1233,
    longitude: -42.0022,
    note: 'Município habilitado',
    mapX: 185,
    mapY: 112,
    labelDy: -10,
    enabledInBase: true,
  },
  {
    name: 'Matipó',
    state: 'MG',
    latitude: -20.2856,
    longitude: -42.3408,
    note: 'Município habilitado',
    mapX: 118,
    mapY: 158,
    labelDy: -10,
    enabledInBase: true,
  },
  {
    name: 'Abre Campo',
    state: 'MG',
    latitude: -20.2994,
    longitude: -42.4769,
    note: 'Município habilitado',
    mapX: 74,
    mapY: 192,
    labelDy: 17,
    enabledInBase: true,
  },
  {
    name: 'Caratinga',
    state: 'MG',
    latitude: -19.7897,
    longitude: -42.1392,
    note: 'No raio (aguardando habilitação)',
    mapX: 155,
    mapY: 66,
    labelDy: -10,
    enabledInBase: false,
  },
  {
    name: 'Carangola',
    state: 'MG',
    latitude: -20.7317,
    longitude: -42.0294,
    note: 'No raio (aguardando habilitação)',
    mapX: 180,
    mapY: 266,
    labelDy: 17,
    enabledInBase: false,
  },
  {
    name: 'Belo Horizonte',
    state: 'MG',
    latitude: -19.9167,
    longitude: -43.9345,
    note: 'Fora do raio de 100 km',
    mapX: 26,
    mapY: 105,
    labelDy: -10,
    enabledInBase: false,
  },
];

export const CoveragePage: React.FC = () => {
  const [municipalityName, setMunicipalityName] = useState<string>('Manhuaçu');
  const [latitude, setLatitude] = useState<string>('-20.2572');
  const [longitude, setLongitude] = useState<string>('-42.0336');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [result, setResult] = useState<CoverageEvaluationResponse | null>(null);

  const runCoverageEvaluation = async (
    targetMunicipality: string,
    targetLat: number,
    targetLng: number
  ) => {
    setIsLoading(true);
    setErrorMessage(null);

    try {
      const response = await fetch('/api/coverage/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          municipalityName: targetMunicipality.trim(),
          latitude: targetLat,
          longitude: targetLng,
        }),
      });

      const payload = await response.json();
      if (!response.ok) {
        setResult(null);
        setErrorMessage(
          payload?.error || 'Não foi possível validar os dados de cobertura informados.'
        );
        return;
      }

      setResult(payload as CoverageEvaluationResponse);
    } catch {
      setResult(null);
      setErrorMessage(
        'Erro de comunicação ao consultar o endpoint /api/coverage/evaluate. Tente novamente.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handlePresetClick = (city: PresetCityOption) => {
    setMunicipalityName(city.name);
    setLatitude(String(city.latitude));
    setLongitude(String(city.longitude));
    void runCoverageEvaluation(city.name, city.latitude, city.longitude);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedLat = Number(latitude);
    const parsedLng = Number(longitude);

    if (!municipalityName.trim() || municipalityName.trim().length < 2) {
      setErrorMessage('Informe o nome do município com pelo menos 2 caracteres.');
      return;
    }
    if (!Number.isFinite(parsedLat) || parsedLat < -90 || parsedLat > 90) {
      setErrorMessage('Informe uma latitude numérica válida entre -90 e 90.');
      return;
    }
    if (!Number.isFinite(parsedLng) || parsedLng < -180 || parsedLng > 180) {
      setErrorMessage('Informe uma longitude numérica válida entre -180 e 180.');
      return;
    }

    void runCoverageEvaluation(municipalityName, parsedLat, parsedLng);
  };

  return (
    <div className="space-y-10">
      {/* Cabeçalho */}
      <section className="bg-white border border-neutral-200 rounded-2xl p-6 sm:p-10 space-y-3">
        <div className="flex items-center gap-2 text-xs font-semibold text-[#166534]">
          <Radar className="w-4 h-4" />
          <span>Cobertura Regional — Consulta Real via Backend</span>
        </div>
        <h1
          className="text-3xl sm:text-4xl font-bold text-[#0B2E1E] tracking-tight max-w-3xl"
          style={{ textWrap: 'balance' }}
        >
          Base em Manhuaçu/MG com raio operacional configurável de até 100 km
        </h1>
        <p className="text-base text-neutral-600 leading-relaxed max-w-3xl">
          Na NexColetas 2.0, <strong>estar dentro do raio de 100 km não significa atendimento automático</strong>. A disponibilidade exige validação da distância geodésica em relação à Base Operacional Central e habilitação explícita do município.
        </p>
      </section>

      {/* Simulador Real + Mapa Esquemático */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Coluna Esquerda: Consulta real POST /api/coverage/evaluate */}
        <div className="lg:col-span-7 bg-white border border-neutral-200 rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="space-y-1">
            <h2 className="text-xl font-bold text-[#0B2E1E]">
              Validar município e coordenadas agora
            </h2>
            <p className="text-sm text-neutral-600">
              Selecione uma cidade de referência abaixo ou informe coordenadas manuais para consultar diretamente o motor real da API (<code className="text-xs font-mono text-[#0B2E1E]">POST /api/coverage/evaluate</code>).
            </p>
          </div>

          {/* Cidades rápidas */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-neutral-500">
              Cidades de referência (clique para consultar em tempo real)
            </p>
            <div className="flex flex-wrap gap-2">
              {PRESET_CITIES.map((city) => {
                const isSelected =
                  municipalityName.trim().toLowerCase() === city.name.toLowerCase();
                return (
                  <button
                    key={city.name}
                    type="button"
                    onClick={() => handlePresetClick(city)}
                    className={`px-3 py-1.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                      isSelected
                        ? 'bg-[#0B2E1E] text-white border-[#0B2E1E]'
                        : 'bg-[#F8FAF9] text-[#111827] border-neutral-200 hover:border-[#166534]'
                    }`}
                  >
                    {city.name}/{city.state}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Formulário manual */}
          <form onSubmit={handleSubmit} className="space-y-4 pt-2 border-t border-neutral-100">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="sm:col-span-1">
                <label
                  htmlFor="coverage-city"
                  className="block text-xs font-semibold text-[#111827] mb-1.5"
                >
                  Município
                </label>
                <input
                  id="coverage-city"
                  type="text"
                  value={municipalityName}
                  onChange={(e) => setMunicipalityName(e.target.value)}
                  placeholder="Ex: Manhuaçu"
                  className="w-full px-3.5 py-2.5 text-sm bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#166534]"
                />
              </div>

              <div>
                <label
                  htmlFor="coverage-lat"
                  className="block text-xs font-semibold text-[#111827] mb-1.5"
                >
                  Latitude
                </label>
                <input
                  id="coverage-lat"
                  type="text"
                  inputMode="decimal"
                  value={latitude}
                  onChange={(e) => setLatitude(e.target.value)}
                  placeholder="-20.2572"
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#166534]"
                />
              </div>

              <div>
                <label
                  htmlFor="coverage-lng"
                  className="block text-xs font-semibold text-[#111827] mb-1.5"
                >
                  Longitude
                </label>
                <input
                  id="coverage-lng"
                  type="text"
                  inputMode="decimal"
                  value={longitude}
                  onChange={(e) => setLongitude(e.target.value)}
                  placeholder="-42.0336"
                  className="w-full px-3.5 py-2.5 text-sm font-mono tabular-nums bg-white border border-neutral-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-[#166534]"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-semibold text-white bg-[#0B2E1E] hover:bg-[#166534] rounded-lg transition-colors cursor-pointer disabled:opacity-60"
            >
              {isLoading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Consultando API de cobertura...</span>
                </>
              ) : (
                <>
                  <Compass className="w-4 h-4" />
                  <span>Consultar Cobertura Real</span>
                </>
              )}
            </button>
          </form>

          {/* Erro */}
          {errorMessage && (
            <div
              role="alert"
              className="p-4 rounded-xl bg-red-50 border border-red-200 flex items-start gap-3 text-sm text-red-800"
            >
              <AlertCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Resposta Real da API */}
          {result && (
            <div
              className={`p-5 rounded-xl border space-y-3 ${
                result.isCovered
                  ? 'bg-[#F1FDF4] border-[#22C55E]'
                  : result.withinRadius
                  ? 'bg-amber-50 border-amber-200'
                  : 'bg-red-50 border-red-200'
              }`}
            >
              <div className="flex items-start gap-3">
                {result.isCovered ? (
                  <CheckCircle2 className="w-5 h-5 text-[#0B2E1E] shrink-0 mt-0.5" />
                ) : result.withinRadius ? (
                  <AlertCircle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                )}
                <div className="space-y-1">
                  <h3 className="text-sm font-bold text-[#111827]">
                    {result.isCovered
                      ? 'Município habilitado na base inicial de cobertura'
                      : result.withinRadius
                      ? 'Dentro do raio de 100 km, aguardando habilitação explícita'
                      : 'Localidade fora do raio operacional atual'}
                  </h3>
                  <p className="text-sm text-neutral-700">{result.reason}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-2 border-t border-black/10 text-xs">
                <div>
                  <span className="text-neutral-500 block">Distância da base</span>
                  <span className="font-mono font-bold text-[#111827] tabular-nums">
                    {result.distanceFromBaseKm} km (máx. {result.maxRadiusKm} km)
                  </span>
                </div>
                <div>
                  <span className="text-neutral-500 block">Dentro do raio</span>
                  <span className="font-semibold text-[#111827]">
                    {result.withinRadius ? 'Sim' : 'Não'}
                  </span>
                </div>
                <div>
                  <span className="text-neutral-500 block">Município habilitado</span>
                  <span className="font-semibold text-[#111827]">
                    {result.municipalityEnabled ? 'Sim (Ativo)' : 'Não habilitado'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Coluna Direita: Diagrama Regional de Raio 100 km + Tabela */}
        <div className="lg:col-span-5 space-y-6">
          <div className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-[#0B2E1E] flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#166534]" />
                <span>Raio Operacional — Manhuaçu/MG</span>
              </h2>
              <span className="font-mono text-xs text-neutral-500 tabular-nums">
                Até {OPERATIONAL_BASE_MANHUACU.maxOperationalRadiusKm} km
              </span>
            </div>

            {/* Mapa Vetorial Esquemático da Região */}
            <div className="bg-[#F8FAF9] border border-neutral-200 rounded-xl p-3">
              <svg
                viewBox="0 0 360 310"
                className="w-full h-auto"
                role="img"
                aria-label="Diagrama esquemático do raio operacional de 100 km centrado em Manhuaçu/MG"
              >
                {/* Círculo externo 100 km */}
                <circle
                  cx="180"
                  cy="165"
                  r="128"
                  fill="#F1FDF4"
                  stroke="#22C55E"
                  strokeWidth="1.5"
                  strokeDasharray="5 4"
                />
                {/* Círculo intermediário 50 km */}
                <circle
                  cx="180"
                  cy="165"
                  r="64"
                  fill="#D6ECDB"
                  fillOpacity="0.6"
                  stroke="#166534"
                  strokeWidth="1"
                  strokeOpacity="0.4"
                />
                <text x="180" y="30" textAnchor="middle" fill="#0B2E1E" fontSize="10" fontWeight="600">
                  Raio operacional configurável (100 km)
                </text>

                {PRESET_CITIES.filter((c) => c.name !== 'Belo Horizonte').map((city) => {
                  const isBase = city.name === 'Manhuaçu';
                  return (
                    <g
                      key={city.name}
                      onClick={() => handlePresetClick(city)}
                      className="cursor-pointer"
                    >
                      <circle
                        cx={city.mapX}
                        cy={city.mapY}
                        r={isBase ? 7 : 5}
                        fill={
                          isBase
                            ? '#0B2E1E'
                            : city.enabledInBase
                            ? '#166534'
                            : '#9CA3AF'
                        }
                        stroke="#FFFFFF"
                        strokeWidth="2"
                      />
                      <text
                        x={city.mapX}
                        y={city.mapY + city.labelDy}
                        textAnchor="middle"
                        fill={city.enabledInBase ? '#0B2E1E' : '#525252'}
                        fontSize={isBase ? '11' : '10'}
                        fontWeight={isBase ? '700' : '600'}
                      >
                        {city.name}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="flex flex-wrap items-center gap-4 text-xs text-neutral-600">
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#0B2E1E]" />
                Base Central (Manhuaçu)
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#166534]" />
                Município Habilitado
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-neutral-400" />
                Aguardando Habilitação
              </span>
            </div>
          </div>

          <div className="bg-white border border-neutral-200 rounded-2xl p-6 space-y-3">
            <h3 className="text-sm font-bold text-[#0B2E1E]">
              Base configurada ({OPERATIONAL_BASE_MANHUACU.code})
            </h3>
            <dl className="space-y-2 text-xs text-neutral-600">
              <div className="flex justify-between gap-2 border-b border-neutral-100 pb-1.5">
                <dt>Região</dt>
                <dd className="font-medium text-[#111827] text-right">
                  {OPERATIONAL_BASE_MANHUACU.region}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-b border-neutral-100 pb-1.5">
                <dt>Coordenadas centrais</dt>
                <dd className="font-mono text-[#111827] tabular-nums">
                  {OPERATIONAL_BASE_MANHUACU.latitude}, {OPERATIONAL_BASE_MANHUACU.longitude}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt>Municípios ativos inicialmente</dt>
                <dd className="font-mono font-semibold text-[#0B2E1E] tabular-nums">
                  {
                    OPERATIONAL_BASE_MANHUACU.initialEnabledMunicipalities.filter((m) => m.enabled)
                      .length
                  }{' '}
                  de {OPERATIONAL_BASE_MANHUACU.initialEnabledMunicipalities.length} mapeados
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </section>
    </div>
  );
};
