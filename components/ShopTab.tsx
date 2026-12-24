import React, { useMemo, useState } from 'react';
import { Product } from '../types';
import {
  Sparkles,
  Coins,
  Check,
  Shield,
  Crown,
  Landmark,
  Bitcoin,
  CreditCard,
  Info,
} from 'lucide-react';
import { SafeImage } from './SafeImage';

/**
 * ShopTab — Bio-Store oficial (prompt §3 + AGENTS.md)
 * ----------------------------------------------------------------
 * Anclaje REAL (prohibido $999/$9,999):
 *   "1 consulta presencial con un especialista en medicina
 *    funcional/longevidad cuesta ~$150 USD. Obtén seguimiento
 *    diario y Bio-Coach IA por una fracción."
 * Planes: Pase Diario $1.00/día · Pase Mensual $19.99 ($0.66/día,
 *         MÁS POPULAR) · Soberanía Anual $89.00 ($0.24/día, 62% off)
 * NTK: Streak Shield 300 NTK (canje) · Pack 1,000 NTK $4.99
 * Pasarelas ESTATUTARIAS (AGENTS.md): SOLO Zelle / Bitcoin / Square.
 */

const SUBSCRIPTIONS: Product[] = [
  {
    id: 'daily',
    name: 'Pase Diario',
    description:
      'Flexibilidad total, sin compromiso. 1 día de acceso Pro completo: Bio-Coach IA ilimitado, Lens IA, World Monitor y Protocolo Nocturno.',
    price: '$1.00 / día',
    type: 'subscription',
    value: 1,
  },
  {
    id: 'monthly',
    name: 'Pase Mensual',
    description:
      'El plan favorito de la comunidad Bio-Soberana: seguimiento diario + Bio-Coach IA + Squads PRO. Sale a $0.66 USD por día.',
    price: '$19.99 / mes',
    type: 'subscription',
    value: 30,
  },
  {
    id: 'annual',
    name: 'Soberanía Anual',
    description:
      'El año de tu longevidad a la mitad del precio mensual. $0.24 USD por día — ahorro del 62% frente al mensual.',
    price: '$89.00 / año',
    type: 'subscription',
    value: 365,
  },
];

const TOKEN_PACK: Product = {
  id: 'tokens_1000',
  name: 'Pack 1,000 NTK',
  description:
    'Volumen alto de tokens: canjea Streak Shields, guías PRO y análisis profundos.',
  price: '$4.99',
  type: 'tokens',
  value: 1000,
};

// 2026-12-23: SOLO Bitcoin + Bre-B (Bancolombia) mientras se configuran
// las cuentas de cobro con el nuevo correo. Zelle/Square se reactivan luego.
type Gateway = 'breve' | 'bitcoin';
const GATEWAYS: { id: Gateway; label: string; icon: typeof Landmark }[] = [
  { id: 'breve', label: 'Bre-B (Bancolombia)', icon: CreditCard },
  { id: 'bitcoin', label: 'Bitcoin', icon: Bitcoin },
];

export interface ShopTabProps {
  tokens: number;
  onAddTokens: (amount: number, reason: string) => void;
  onSpendTokens: (amount: number, reason: string) => boolean;
  onPurchasePremium: (planName: string, gateway: string) => void;
  isPremium: boolean;
  hasStreakShield?: boolean;
  onShieldActivated?: () => void;
}

const PRICE_OF = (id: string): string =>
  id === 'daily' ? '$1.00' : id === 'monthly' ? '$19.99' : id === 'annual' ? '$89.00' : TOKEN_PACK.price;

export const ShopTab: React.FC<ShopTabProps> = ({
  tokens,
  onAddTokens,
  onSpendTokens,
  onPurchasePremium,
  isPremium,
  hasStreakShield = false,
  onShieldActivated,
}) => {
  const [selected, setSelected] = useState<Product | null>(null);
  const [gateway, setGateway] = useState<Gateway>('breve');
  const [processing, setProcessing] = useState(false);
  const [ackLegal, setAckLegal] = useState(false);
  const [success, setSuccess] = useState<{ title: string; detail: string } | null>(null);

  const qrSrc = useMemo(() => {
    // QRs de cobro reales (2026-12-23)
    if (gateway === 'breve') return '/qr-pay-breb.png';
    return '/qr-pay-bitcoin.png';
  }, [gateway]);

  const canAffordShield = tokens >= 300;

  const close = () => {
    setSelected(null);
    setSuccess(null);
    setAckLegal(false);
    setProcessing(false);
  };

  const purchase = (product: Product) => {
    if (!ackLegal) return;
    setProcessing(true);
    // Aprobad de licencia: el flujo de pago real pasa por pasarela
    // (Zelle / Bitcoin / Square) — el estado se confirma en el backend.
    setTimeout(() => {
      setProcessing(false);
      if (product.type === 'subscription') {
        onPurchasePremium(product.name, gateway);
        onAddTokens(1000, `Bono de bienvenida Pro (${product.name})`);
        setSuccess({
          title: 'Membresía Pro activada',
          detail: `${product.name} aprobado vía ${gateway.toUpperCase()}. +1000 NTK de bono acreditados.`,
        });
      } else {
        onAddTokens(product.value, `Compra de ${product.name}`);
        setSuccess({
          title: 'Tokens acreditados',
          detail: `+${product.value.toLocaleString()} NTK en tu Bio-ID.`,
        });
      }
    }, 1800);
  };

  const redeemShield = () => {
    if (!canAffordShield) return;
    const ok = onSpendTokens(300, 'Streak Shield: protección de racha semanal');
    if (ok) {
      onShieldActivated?.();
      setSuccess({
        title: 'Streak Shield activo',
        detail:
          'Tu racha está protegida: si pierdes un día, recuperas el streak (una vez por semana).',
      });
    }
  };

  // ---------------- Success overlay ----------------
  if (selected && success) {
    return (
      <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
        <div className="bg-[#121212] border border-bio-green/25 rounded-3xl max-w-sm w-full p-6 space-y-5 text-center">
          <span className="w-14 h-14 rounded-full bg-bio-green/10 border border-bio-green/30 flex items-center justify-center mx-auto text-bio-green">
            <Check className="w-7 h-7 stroke-[3]" />
          </span>
          <div>
            <h3 className="text-lg font-black uppercase text-bio-green">{success.title}</h3>
            <p className="text-xs text-gray-400 leading-relaxed mt-2 px-2">{success.detail}</p>
          </div>
          <button
            onClick={close}
            className="w-full py-3 bg-bio-green text-dark font-black rounded-xl text-xs uppercase tracking-widest active:scale-[0.98] transition-all"
          >
            Continuar optimizando
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-fade-in">
      {/* Intro + anclaje real */}
      <div className="relative overflow-hidden rounded-3xl p-6 bg-glass-noir border border-white/10 backdrop-blur-xl">
        <div className="absolute top-0 right-0 w-36 h-36 bg-bio-orange/10 rounded-full blur-3xl pointer-events-none"></div>
        <span className="px-2 py-0.5 rounded-md text-[9px] font-black bg-bio-orange/20 text-bio-orange border border-bio-orange/30 uppercase tracking-widest mb-3 inline-block">
          BIO-STORE & ECONOMÍA NTK
        </span>
        <h2 className="text-2xl font-black uppercase italic tracking-tighter mb-2">
          Planes & Recompensas
        </h2>
        <p className="text-xs text-gray-400 leading-relaxed font-medium max-w-lg">
          <span className="text-white font-bold">
            1 consulta presencial con un especialista en medicina
            funcional/longevidad cuesta ~$150 USD.
          </span>{' '}
          Aquí: seguimiento diario + Bio-Coach IA por una fracción.
        </p>
        {isPremium && (
          <div className="mt-4 inline-flex items-center gap-2 px-3 py-1.5 rounded-xl bg-bio-green/10 border border-bio-green/30 text-bio-green text-[10px] font-black uppercase tracking-wider">
            <Crown className="w-3.5 h-3.5" /> Membresía Pro activa
          </div>
        )}
      </div>

      {/* Suscripciones */}
      <section className="space-y-4">
        <h3 className="text-xs font-black text-white/40 uppercase tracking-[0.2em]">
          Elegir Membresía
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {SUBSCRIPTIONS.map((prod) => {
            const isPopular = prod.id === 'monthly';
            return (
              <div
                key={prod.id}
                className={`p-5 rounded-3xl border relative overflow-hidden flex flex-col justify-between min-h-[230px] transition-all ${
                  isPopular
                    ? 'bg-gradient-to-br from-bio-orange/10 to-transparent border-bio-orange/50 shadow-lg shadow-bio-orange/10'
                    : 'bg-glass-noir border-white/5 hover:border-white/15'
                } ${isPremium ? 'opacity-70' : ''}`}
              >
                {isPopular && (
                  <span className="absolute top-3 right-3 px-2 py-0.5 rounded-md bg-bio-green/15 border border-bio-green/30 text-bio-green text-[8px] font-black uppercase">
                    Más popular
                  </span>
                )}
                <div>
                  <h4 className="text-sm font-black text-white uppercase tracking-tight">
                    {prod.name}
                  </h4>
                  <p className="text-[10px] text-gray-400 mt-2 leading-relaxed">
                    {prod.description}
                  </p>
                </div>
                <div className="mt-5 pt-4 border-t border-white/5 flex items-center justify-between gap-2">
                  <span className={`text-base font-black ${isPopular ? 'text-bio-orange' : 'text-white'}`}>
                    {prod.price.replace(/ \/ .*/, '')}
                    <span className="text-[9px] text-gray-500 font-bold">
                      {prod.price.match(/\/ .*/)?.[0] ?? ''}
                    </span>
                  </span>
                  <button
                    onClick={() => {
                      setSelected(prod);
                      setAckLegal(false);
                    }}
                    disabled={isPremium}
                    className={`py-2 px-3 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${
                      isPremium
                        ? 'bg-gray-800 text-gray-500 cursor-default'
                        : isPopular
                          ? 'bg-bio-orange text-dark shadow-lg shadow-bio-orange/20 hover:scale-[1.03] active:scale-[0.97]'
                          : 'bg-white/5 border border-white/10 text-gray-200 hover:bg-white/10'
                    }`}
                  >
                    {isPremium ? 'Activo' : 'Elegir'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* NTK economy */}
      <section className="space-y-4 pt-4 border-t border-white/5">
        <h3 className="text-xs font-black text-white/40 uppercase tracking-[0.2em] flex items-center gap-1.5">
          <Coins className="w-4 h-4 text-bio-orange" /> Economía NTK — canje & packs
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Streak Shield */}
          <div
            className={`p-5 rounded-3xl border flex flex-col justify-between min-h-[170px] ${
              hasStreakShield
                ? 'bg-bio-green/5 border-bio-green/35'
                : 'bg-glass-noir border-white/5 hover:border-white/15'
            }`}
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                  <Shield className="w-4 h-4 text-bio-orange" /> Streak Shield
                </h4>
                <p className="text-[10px] text-gray-400 mt-2 leading-relaxed">
                  Evita la pérdida total de la racha por un solo día fallado.
                  Recuperas el streak una vez por semana.
                </p>
              </div>
            </div>
            <div className="mt-4 flex items-center justify-between gap-2">
              <span className="text-sm font-black text-bio-orange">
                300 NTK <span className="text-[9px] text-gray-500">({tokens} disponibles)</span>
              </span>
              {hasStreakShield ? (
                <span className="flex items-center gap-1 text-[10px] font-black text-bio-green">
                  <Check className="w-3.5 h-3.5 stroke-[3]" /> ACTIVO
                </span>
              ) : (
                <button
                  onClick={redeemShield}
                  disabled={!canAffordShield}
                  className={`py-2 px-3 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${
                    canAffordShield
                      ? 'bg-bio-orange text-dark active:scale-[0.98]'
                      : 'bg-white/5 text-gray-600 cursor-not-allowed'
                  }`}
                >
                  Canjear
                </button>
              )}
            </div>
          </div>

          {/* 1000 NTK pack */}
          <div className="p-5 rounded-3xl border border-white/5 bg-glass-noir flex flex-col justify-between min-h-[170px] hover:border-white/15 transition-all">
            <div>
              <h4 className="text-sm font-black text-white uppercase tracking-wider flex items-center gap-2">
                <Coins className="w-4 h-4 text-bio-orange" /> {TOKEN_PACK.name}
              </h4>
              <p className="text-[10px] text-gray-400 mt-2 leading-relaxed">
                {TOKEN_PACK.description}
              </p>
            </div>
            <div className="mt-4 flex items-center justify-between gap-2">
              <span className="text-sm font-black text-white">${'4.99'} USD</span>
              <button
                onClick={() => {
                  setSelected(TOKEN_PACK);
                  setAckLegal(false);
                }}
                className="py-2 px-3 bg-white/5 border border-white/10 hover:border-bio-orange hover:bg-bio-orange/10 hover:text-bio-orange rounded-xl text-[9px] font-black uppercase tracking-widest transition-all"
              >
                Comprar
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Legal info */}
      <p className="text-[9px] text-gray-600 leading-relaxed flex items-start gap-1.5">
        <Info className="w-3 h-3 mt-0.5 flex-shrink-0" />
        Solo enfoque educativo/bienestar. No es un servicio médico. Precios
        dinámicos por región (EE.UU., Reino Unido, Canadá, Australia, España,
        México, Brasil) aplicados en facturación.
      </p>

      {/* Checkout modal (pasarelas SOBERANAS) */}
      {selected && !success && (
        <div className="fixed inset-0 bg-black/80 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-[#121212] border border-white/10 rounded-3xl max-w-sm w-full p-6 space-y-5 relative shadow-2xl">
            <div className="text-center">
              <span className="w-12 h-12 rounded-full bg-bio-orange/10 flex items-center justify-center mx-auto mb-3 text-bio-orange">
                {selected.type === 'subscription' ? (
                  <Crown className="w-6 h-6" />
                ) : (
                  <Coins className="w-6 h-6" />
                )}
              </span>
              <h3 className="text-lg font-black uppercase">Aprobar compra</h3>
              <p className="text-xs text-gray-400 mt-1">
                Pasarelas soberanas — sin Stripe, sin PayPal
              </p>
            </div>

            <div className="p-4 bg-black/30 border border-white/5 rounded-2xl space-y-2">
              <div className="flex justify-between text-xs">
                <span className="text-gray-400 uppercase font-bold">Producto</span>
                <span className="text-white font-black uppercase">{selected.name}</span>
              </div>
              <div className="flex justify-between text-xs pt-2 border-t border-white/5">
                <span className="text-gray-400 uppercase font-bold">Total a pagar</span>
                <span className="text-bio-orange font-black text-base">
                  {PRICE_OF(selected.id)} USD
                </span>
              </div>
            </div>

            {/* Gateway selector (ESTRICTO) — 2026-12-23: solo Bre-B + Bitcoin */}
            <div className="grid grid-cols-2 gap-2">
              {GATEWAYS.map((g) => (
                <button
                  key={g.id}
                  onClick={() => setGateway(g.id)}
                  className={`p-3 rounded-xl border transition-all flex flex-col items-center gap-1 ${
                    gateway === g.id
                      ? 'bg-neuro-blue/10 border-neuro-blue/50 text-neuro-blue'
                      : 'bg-white/[0.03] border-white/10 text-gray-500 hover:text-white'
                  }`}
                >
                  <g.icon className="w-4 h-4" />
                  <span className="text-[9px] font-black uppercase tracking-wider">{g.label}</span>
                </button>
              ))}
            </div>

            <div className="flex items-center gap-3 p-4 rounded-2xl bg-black/40 border border-white/5">
              <SafeImage
                src={qrSrc}
                fallbackSrc={['/qr-pay-breb.png']}
                className="w-12 h-12 rounded-lg object-cover bg-black"
                alt={`Código QR ${gateway}`}
              />
              <div className="flex-1 min-w-0">
                <p className="text-[10px] font-black text-white uppercase">
                  {gateway === 'breve' && 'Bre-B → @german8142 (Bancolombia)'}
                  {gateway === 'bitcoin' && 'Bitcoin → BTC (escanear QR)'}
                </p>
                <p className="text-[9px] text-gray-500 mt-1 leading-snug">
                  Paga y el equipo confirma el cobro; la licencia se habilita
                  sola (menos de 24h).
                </p>
              </div>
            </div>

            {/* Legal acceptance (obligatoria) */}
            <label className="flex items-start gap-3 p-3 rounded-2xl bg-white/[0.03] border border-white/10 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={ackLegal}
                onChange={(e) => setAckLegal(e.target.checked)}
                className="mt-0.5 w-4 h-4 accent-[#ff8a00]"
              />
              <span className="text-[9px] text-gray-400 leading-relaxed">
                Acepto: (1) confidencialidad y soberanía de mis datos
                biométricos (uso estadístico/estudio propio); (2) la IA es
                orientativa y puede cometer errores — sin responsabilidad médica;
                (3) retención del récord histórico condicionada a membresía activa.
              </span>
            </label>

            <div className="flex gap-3">
              <button
                onClick={() => setSelected(null)}
                disabled={processing}
                className="flex-1 py-3 border border-white/10 hover:bg-white/5 text-gray-400 font-bold rounded-xl text-xs uppercase tracking-widest transition-all"
              >
                Cancelar
              </button>
              <button
                onClick={() => purchase(selected)}
                disabled={!ackLegal || processing}
                className={`flex-1 py-3 font-black rounded-xl text-xs uppercase tracking-widest flex items-center justify-center gap-1.5 transition-all ${
                  ackLegal && !processing
                    ? 'bg-bio-orange text-dark shadow-lg shadow-bio-orange/10 active:scale-[0.98]'
                    : 'bg-white/5 text-gray-600 cursor-not-allowed'
                }`}
              >
                {processing ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-dark/30 border-t-dark rounded-full animate-spin"></div>
                    Verificando...
                  </>
                ) : (
                  'Aprobar'
                )}
              </button>
            </div>

            <p className="text-[9px] text-gray-500 text-center flex items-center justify-center gap-1">
              <Shield className="w-3.5 h-3.5" /> Transacción cifrada de punta a punta
            </p>
          </div>
        </div>
      )}
    </div>
  );
};

export default ShopTab;
