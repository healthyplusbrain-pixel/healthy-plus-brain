import React, { useMemo, useState } from 'react';
import {
  Lock,
  Shield,
  Coins,
  Check,
  Crown,
  Landmark,
  Bitcoin,
  CreditCard,
  X,
} from 'lucide-react';
import { SafeImage } from './SafeImage';

/**
 * MembershipPaywallModal — monetización oficial (prompt §3, §4 + AGENTS.md)
 * ------------------------------------------------------------------
 * Anclaje de precios REAL (prohibido $999/$9,999):
 *   • 1 consulta presencial con especialista en medicina funcional/longevidad: ~$150 USD
 *   • Pase Diario:        $1.00 USD / Día
 *   • Pase Mensual:       $19.99 USD / Mes  ($0.66 USD / día)  — MÁS POPULAR
 *   • Soberanía Anual:    $89.00 USD / Año  ($0.24 USD / día)  — ahorro 62%
 * NTK in-app:
 *   • Streak Shield: 300 NTK (canje de tokens, evita pérdida total de la racha)
 *   • Pack 1,000 NTK: $4.99 USD (Zelle / Bitcoin / Square)
 * Pasarelas ESTATUTARIAS (AGENTS.md): SOLO Zelle, Bitcoin y Square.
 * Sin Stripe, sin PayPal.
 */

export interface Plan {
  id: string;
  name: string;
  price: string;
  per: string;
  daily: string;
  tag?: string;
  save?: string;
}

const PLANS: Plan[] = [
  {
    id: 'daily',
    name: 'Pase Diario',
    price: '$1.00',
    per: '/ día',
    daily: '$1.00 USD',
  },
  {
    id: 'monthly',
    name: 'Pase Mensual',
    price: '$19.99',
    per: '/ mes',
    daily: '$0.66 USD / día',
    tag: 'MÁS POPULAR',
  },
  {
    id: 'annual',
    name: 'Soberanía Anual',
    price: '$89.00',
    per: '/ año',
    daily: '$0.24 USD / día',
    save: 'AHORRO 62%',
  },
];

// 2026-12-23: SOLO Bitcoin + Bre-B (Bancolombia) mientras se configuran
// las cuentas de cobro con el nuevo correo. Zelle/Square se reactivan luego.
type Gateway = 'breve' | 'bitcoin';

const GATEWAYS: { id: Gateway; label: string; icon: typeof Landmark }[] = [
  { id: 'breve', label: 'Bre-B (Bancolombia)', icon: CreditCard },
  { id: 'bitcoin', label: 'Bitcoin', icon: Bitcoin },
];

export interface MembershipPaywallModalProps {
  isOpen: boolean;
  /** true = bloqueo por fin de prueba (NO cancelable) */
  locked?: boolean;
  onClose: () => void;
  tokens: number;
  onAddTokens: (amount: number, reason: string) => void;
  onSpendTokens: (amount: number, reason: string) => boolean;
  onPurchasePremium: (planName: string, gateway: string) => void;
  hasStreakShield?: boolean;
}

export const MembershipPaywallModal: React.FC<MembershipPaywallModalProps> = ({
  isOpen,
  locked = false,
  onClose,
  tokens,
  onAddTokens,
  onSpendTokens,
  onPurchasePremium,
  hasStreakShield = false,
}) => {
  const [gateway, setGateway] = useState<Gateway>('breve');
  const [selected, setSelected] = useState<Plan | null>(null);
  const [ackLegal, setAckLegal] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [shieldBusy, setShieldBusy] = useState(false);

  const canAffordShield = tokens >= 300;

  const qrUrl = useMemo(() => {
    // QRs de cobro reales (2026-12-23)
    if (gateway === 'breve') return `/qr-pay-breb.png`;
    return `/qr-pay-bitcoin.png`;
  }, [gateway]);

  if (!isOpen) return null;

  const close = () => {
    if (locked) return; // bloqueo de trial: no se puede cerrar
    setSuccess(null);
    setSelected(null);
    setAckLegal(false);
    onClose();
  };

  const handleBuy = () => {
    if (!selected || !ackLegal) return;
    // Flujo de aprobación de licencia (mismo contrato que RegistrationModal).
    onPurchasePremium(selected.name, gateway);
    setSuccess(selected.name);
  };

  const handleShield = () => {
    setShieldBusy(true);
    const ok = onSpendTokens(
      300,
      'Streak Shield: protección de racha semanal',
    );
    setTimeout(() => {
      setShieldBusy(false);
      if (ok) {
        setSuccess('Streak Shield activado');
      } else {
        // saldo insuficiente → señal al usuario sin romper el flujo
        onAddTokens(0, '');
      }
    }, 400);
  };

  return (
    <div className="fixed inset-0 bg-black/90 backdrop-blur-lg z-[60] overflow-y-auto">
      <div className="min-h-full flex items-start justify-center p-4 pt-10 pb-24">
        <div className="bg-[#0B0E14] border border-bio-orange/25 rounded-3xl max-w-lg w-full p-6 space-y-6 shadow-2xl relative">
          {!locked && (
            <button
              onClick={close}
              className="absolute top-4 right-4 p-2 rounded-xl bg-white/5 text-gray-500 hover:text-white text-xs font-black transition-colors"
              aria-label="Cerrar"
            >
              <X className="w-4 h-4" />
            </button>
          )}

          {/* Header */}
          <div className="text-center space-y-3 pt-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest border ${
                locked
                  ? 'bg-red-500/10 border-red-500/30 text-red-300 animate-pulse'
                  : 'bg-bio-orange/10 border-bio-orange/30 text-bio-orange'
              }`}
            >
              <Lock className="w-3 h-3" />
              {locked ? 'MEMBRESÍA EXPIRADA' : 'SOBERANÍA BIOLÓGICA PRO'}
            </span>
            <h2 className="text-2xl font-black uppercase italic tracking-tight text-white">
              {locked ? 'Tu récord biométrico está en pausa' : 'Tu evolución no se detiene'}
            </h2>
            <p className="text-[11px] text-gray-400 leading-relaxed max-w-md mx-auto">
              {locked
                ? 'La prueba free terminó. Tu racha, tu historial HRV y tu gemelo digital siguen a salvo: renueva para recuperar el acceso al récord histórico y continuar el progreso biométrico.'
                : '1 consulta presencial con un especialista en medicina funcional/longevidad cuesta ~$150 USD. Obtén seguimiento diario y Bio-Coach IA por una fracción.'}
            </p>
          </div>

          {/* Success state */}
          {success && (
            <div className="p-4 rounded-2xl bg-bio-green/5 border border-bio-green/25 space-y-3">
              <div className="flex items-center gap-2 text-bio-green">
                <Check className="w-4 h-4 stroke-[3]" />
                <p className="text-xs font-black uppercase tracking-wider">
                  {success} — aprobado vía pasarela autorizada
                </p>
              </div>
              <button
                onClick={close}
                className="w-full py-3 rounded-xl bg-bio-green text-dark font-black text-[10px] uppercase tracking-widest active:scale-[0.98] transition-all"
              >
                Continuar
              </button>
              {/* hide the rest once approved */}
              {null}
            </div>
          )}

          {!success && (
            <>
              {/* Plans */}
              <div className="grid grid-cols-1 gap-3">
                {PLANS.map((p) => (
                  <button
                    key={p.id}
                    onClick={() => setSelected(p)}
                    className={`text-left p-4 rounded-2xl border transition-all relative flex items-center justify-between gap-3 ${
                      selected?.id === p.id
                        ? 'bg-bio-orange/10 border-bio-orange/60 shadow-lg shadow-bio-orange/10'
                        : 'bg-white/[0.03] border-white/10 hover:border-bio-orange/30'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`w-10 h-10 rounded-xl flex items-center justify-center flex-shrink-0 ${
                          selected?.id === p.id
                            ? 'bg-bio-orange/20 text-bio-orange'
                            : 'bg-white/5 text-gray-400'
                        }`}
                      >
                        {p.id === 'annual' ? (
                          <Crown className="w-5 h-5" />
                        ) : (
                          <Shield className="w-5 h-5" />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="text-xs font-black text-white uppercase tracking-wide flex items-center gap-2">
                          {p.name}
                          {p.tag && (
                            <span className="px-1.5 py-0.5 rounded bg-bio-green/10 text-bio-green text-[7px] border border-bio-green/25">
                              {p.tag}
                            </span>
                          )}
                          {p.save && (
                            <span className="px-1.5 py-0.5 rounded bg-bio-orange/10 text-bio-orange text-[7px] border border-bio-orange/25">
                              {p.save}
                            </span>
                          )}
                        </p>
                        <p className="text-[10px] text-gray-500 font-bold">{p.daily}</p>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-lg font-black text-white">{p.price}</p>
                      <p className="text-[9px] text-gray-500 font-black uppercase">
                        {p.per} USD
                      </p>
                    </div>
                  </button>
                ))}
              </div>

              {/* NTK economy */}
              <div className="grid grid-cols-2 gap-3">
                <div
                  className={`p-4 rounded-2xl border space-y-2 ${
                    hasStreakShield
                      ? 'bg-bio-green/5 border-bio-green/30'
                      : 'bg-white/[0.03] border-white/10'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black text-white uppercase">
                      Streak Shield
                    </span>
                    <Shield className="w-4 h-4 text-bio-orange" />
                  </div>
                  <p className="text-[9px] text-gray-500 leading-snug">
                    Evita la pérdida total de la racha por un solo día fallado.
                  </p>
                  {hasStreakShield ? (
                    <p className="text-[10px] font-black text-bio-green flex items-center gap-1">
                      <Check className="w-3 h-3 stroke-[3]" /> ACTIVO
                    </p>
                  ) : (
                    <div className="space-y-2 pt-1">
                      <p className="text-[10px] font-black text-bio-orange">
                        300 NTK {canAffordShield ? '' : `(tienes ${tokens})`}
                      </p>
                      <button
                        onClick={handleShield}
                        disabled={!canAffordShield || shieldBusy}
                        className={`w-full py-2 rounded-xl text-[9px] font-black uppercase tracking-widest transition-all ${
                          canAffordShield
                            ? 'bg-bio-orange text-dark active:scale-[0.98]'
                            : 'bg-white/5 text-gray-600 cursor-not-allowed'
                        }`}
                      >
                        {shieldBusy ? 'Canjeando...' : 'Canjear tokens'}
                      </button>
                    </div>
                  )}
                </div>

                <div className="p-4 rounded-2xl border bg-white/[0.03] border-white/10 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[10px] font-black text-white uppercase">
                      Pack 1,000 NTK
                    </span>
                    <Coins className="w-4 h-4 text-bio-orange" />
                  </div>
                  <p className="text-[9px] text-gray-500 leading-snug">
                    Volumen alto de tokens para canjear más shields y guías PRO.
                  </p>
                  <p className="text-[10px] font-black text-bio-orange">
                    $4.99 USD
                  </p>
                  <p className="text-[8px] text-gray-600">
                    Vía Zelle / Bitcoin / Square (misma pasarela de abajo)
                  </p>
                </div>
              </div>

              {/* Gateways (ESTRICTAS: AGENTS.md) */}
              {selected && (
                <div className="space-y-3">
                  <p className="text-[9px] font-black uppercase tracking-[0.2em] text-gray-500">
                    Pasarela autorizada — {selected.name}
                  </p>
                  <div className="grid grid-cols-3 gap-2">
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
                        <span className="text-[9px] font-black uppercase tracking-wider">
                          {g.label}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="flex items-center gap-3 p-4 rounded-2xl bg-black/40 border border-white/5">
                    <SafeImage
                      src={qrUrl}
                      fallbackSrc={['/assets/qrs.png', '/qr-pay-breb.png']}
                      className="w-14 h-14 rounded-lg object-cover bg-black"
                      alt={`Código QR ${gateway}`}
                    />
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] font-black text-white uppercase">
                        {gateway === 'breve' && 'Bre-B → @german8142 (Bancolombia)'}
                        {gateway === 'bitcoin' && 'Bitcoin → BTC (se muestra en QR)'}
                      </p>
                      <p className="text-[9px] text-gray-500 leading-snug mt-1">
                        Escanea, paga, y tu licencia se habilita al confirmar el
                        equipo el cobro (menos de 24h). Sin Stripe, sin PayPal —
                        pasarelas soberanas.
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* Legal disclaimers (obligatorios prompt §4) */}
              <label className="flex items-start gap-3 p-4 rounded-2xl bg-white/[0.03] border border-white/10 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={ackLegal}
                  onChange={(e) => setAckLegal(e.target.checked)}
                  className="mt-0.5 w-4 h-4 accent-[#ff8a00]"
                />
                <span className="text-[9px] text-gray-400 leading-relaxed">
                  Acepto: (1) confidencialidad y soberanía de mis datos
                  biométricos, con uso estadístico y de estudio propio;
                  (2) la IA es orientativa y puede cometer errores — sin
                  responsabilidad médica; (3) la retención del récord
                  histórico está condicionada a membresía activa.
                </span>
              </label>

              {/* Purchase CTA */}
              <button
                onClick={handleBuy}
                disabled={!selected || !ackLegal}
                className={`w-full py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all ${
                  selected && ackLegal
                    ? 'bg-gradient-to-r from-bio-orange to-[#ff6a00] text-dark shadow-lg shadow-bio-orange/25 hover:scale-[1.01] active:scale-[0.99]'
                    : 'bg-white/5 text-gray-600 cursor-not-allowed'
                }`}
              >
                {!selected
                  ? 'Elige un pase para continuar'
                  : ackLegal
                    ? `Activar ${selected.name} — ${selected.price} USD`
                    : 'Acepta el acuerdo legal para continuar'}
              </button>

              <p className="text-[8px] text-gray-600 text-center leading-relaxed">
                Solo enfoque educativo/bienestar. No es un servicio médico.
                Precios dinámicos por región (EE.UU., Reino Unido, Canadá,
                Australia, España, México, Brasil) aplicados en facturación.
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
};

export default MembershipPaywallModal;
