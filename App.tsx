import React, { useState, useRef, useEffect } from 'react';
import {
  Home,
  Bot,
  Camera,
  Compass,
  Trophy,
  ShoppingBag,
  Sparkles,
  Send,
  User,
  Activity,
  BookOpen,
  Moon,
  Sun,
  Smartphone,
  Clock,
  BrainCircuit,
  Globe2,
  Megaphone,
  Crown,
} from 'lucide-react';
import { ChatMessage } from './components/ChatMessage';
import { generateHealthResponse } from './services/geminiService';
import { Message, BioMetrics } from './types';
import { v4 as uuidv4 } from 'uuid';

// Tab sub-components
import { LobbyTab } from './components/LobbyTab';
import { NutritionTab } from './components/NutritionTab';
import { BreathingTab } from './components/BreathingTab';
import { BioTwinTab } from './components/BioTwinTab';
import { CommunityTab } from './components/CommunityTab';
import { ShopTab } from './components/ShopTab';
import { NotebookLMTab } from './components/NotebookLMTab';
import { LaunchHubTab } from './components/LaunchHubTab';
import { HawkinsTab } from './components/HawkinsTab';
import { NeuroVitalTab } from './components/NeuroVitalTab';
import { WorldMonitorTab } from './components/WorldMonitorTab';
import { MarketingGrowthTab } from './components/MarketingGrowthTab';
import { MembershipPaywallModal } from './components/MembershipPaywallModal';
import { RegistrationModal } from './components/RegistrationModal';
import { AuthModal } from './components/AuthModal';
import { auth, logoutUser, onAuthChange, getUserData, saveUserData, pickUpGoogleRedirect, recordConsent } from './services/firebase';

type TabId =
  | 'lobby'
  | 'coach'
  | 'hawkins'
  | 'nutrition'
  | 'breathing'
  | 'twin'
  | 'community'
  | 'world'
  | 'growth'
  | 'notebook'
  | 'launch'
  | 'shop';

const INITIAL_SUGGESTIONS = [
  'Como conectar MyFitnessPal con Google Health Connect?',
  'How to sync Samsung Health with Google Fit?',
  'Mis pasos no se sincronizan en Health Connect',
];

export default function App() {
  const [activeTab, setActiveTab] = useState<TabId>('lobby');

  // Google Stitch Dynamic Adaptive mode
  const [stitchMode, setStitchMode] = useState<'day' | 'night'>('day');

  // Bio-Economy State (NTK tokens)
  const [tokens, setTokens] = useState<number>(() => {
    const s = localStorage.getItem('hb_tokens');
    return s ? parseInt(s, 10) : 1250;
  });
  const [isPremium, setIsPremium] = useState<boolean>(
    () => localStorage.getItem('hb_premium') === 'true',
  );
  const [latestNotification, setLatestNotification] = useState<string | null>(null);

  // Biometrics State
  const [metrics, setMetrics] = useState<BioMetrics>({
    bioScore: 85,
    hrv: 60,
    steps: 5432,
    sleepHours: 7.5,
    glucose: 110,
    glucoseStable: false,
    sunSync: false,
    hydrationMl: 500,
  });

  // Registration / APK / payment states
  const [isRegisterOpen, setIsRegisterOpen] = useState<boolean>(false);
  const [userEmail, setUserEmail] = useState<string>(
    () => localStorage.getItem('hb_user_email') || '',
  );
  const [userLang, setUserLang] = useState<'ES' | 'EN' | 'PT'>(
    () => (localStorage.getItem('hb_user_lang') as 'ES' | 'EN' | 'PT') || 'ES',
  );
  const [isPaymentApproved, setIsPaymentApproved] = useState<boolean>(
    () => localStorage.getItem('hb_payment_approved') === 'true',
  );

  // Trial system (prompt §3 + §4: invite=soberano da 15 días; default 7)
  const [trialDaysLeft, setTrialDaysLeft] = useState<number>(() => {
    const saved = localStorage.getItem('hb_trial_days');
    return saved !== null ? parseInt(saved, 10) : 7;
  });

  // FIX 2026-12-30 (test multi-día): el trial avanza con DÍOS REALES.
  // Antes solo disminuía por un botón de debug (ya eliminado): un invitado
  // podía tener "7 DÍAS RESTANTES" para siempre y el paywall nunca llegaba.
  useEffect(() => {
    const KEY = 'hb_trial_last_day';
    const now = Date.now();
    const last = parseInt(localStorage.getItem(KEY) || '0', 10);
    if (!last) {
      localStorage.setItem(KEY, String(now)); // primer vistazo = inicio de trial
      return;
    }
    const elapsed = Math.floor((now - last) / 86400000);
    if (elapsed <= 0) return; // mismo día
    setTrialDaysLeft((prev) => {
      if (prev <= 0) return prev; // ya expirado: paywall estable
      const next = Math.max(0, prev - elapsed);
      if (next === 0) {
        setLatestNotification('⚠️ Prueba finalizada — desbloquea PRO para seguir sin límites');
        setTimeout(() => setLatestNotification((p) => (p ? null : p)), 8000);
      } else {
        setLatestNotification(`Día ${elapsed} de prueba — te quedan ${next} día(s)`);
        setTimeout(() => setLatestNotification((p) => (p ? null : p)), 6000);
      }
      return next;
    });
    localStorage.setItem(KEY, String(now));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [hasStreakShield, setHasStreakShield] = useState<boolean>(
    () => localStorage.getItem('hb_streak_shield') === 'true',
  );

  // Firebase Authentication & Sync states
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [isAuthModalOpen, setIsAuthModalOpen] = useState<boolean>(false);

  // Persist light-weight trial/economy state
  useEffect(() => {
    localStorage.setItem('hb_tokens', String(tokens));
  }, [tokens]);
  useEffect(() => {
    localStorage.setItem('hb_premium', isPremium ? 'true' : 'false');
  }, [isPremium]);
  useEffect(() => {
    localStorage.setItem('hb_trial_days', String(trialDaysLeft));
  }, [trialDaysLeft]);

  // --------------------------------------------------------------
  // ?invite=soberano (prompt §4): +100 NTK (una vez), 15 días VIP,
  // y apertura del modal de registro.
  // --------------------------------------------------------------
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('invite') === 'soberano') {
      if (!localStorage.getItem('hb_invite_soberano_redeemed')) {
        localStorage.setItem('hb_invite_soberano_redeemed', 'true');
        localStorage.setItem('hb_registration_timestamp', new Date().toISOString());
        localStorage.setItem('hb_trial_days', '15');
        setTrialDaysLeft(15);
        setTokens((t) => t + 100);
        setLatestNotification('+100 NTK: Invitación ?invite=soberano aceptada 🎉');
        setTimeout(
          () => setLatestNotification((p) => (p ? null : p)),
          5000,
        );
        setIsRegisterOpen(true);
      }
    }
  }, []);

  // Recoge la sesión si el usuario volvió de un Google Sign-In por redirección
  // (móvil/iframe usan signInWithRedirect; el estado llega por onAuthChange).
  useEffect(() => {
    pickUpGoogleRedirect();
  }, []);

  // Listen to Firebase Auth state
  useEffect(() => {
    const unsubscribe = onAuthChange(async (user) => {
      setCurrentUser(user);
      if (user) {
        try {
          const dbData = await getUserData(user.uid);
          if (dbData) {
            if (dbData.tokens !== undefined) setTokens(dbData.tokens);
            if (dbData.isPremium !== undefined) setIsPremium(dbData.isPremium);
            if (dbData.metrics !== undefined) setMetrics(dbData.metrics);
            if (dbData.isPaymentApproved !== undefined) setIsPaymentApproved(dbData.isPaymentApproved);
            if (dbData.userLang !== undefined) setUserLang(dbData.userLang);
            if (dbData.email !== undefined) setUserEmail(dbData.email);
          } else {
            // P0 audit 2026-12-23: isPremium / isPaymentApproved NUNCA se
            // escriben desde el cliente (las gestiona el admin en Firestore).
            // FIX 2026-12-30: NO escribir `tokens` aquí (cierre obsoleto del
            // estado inicial podía pisar el saldo real). El efecto debounce
            // de abajo persiste el valor vigente al segundo.
            await saveUserData(user.uid, {
              email: user.email || '',
              userLang,
            });
          }
        } catch (err) {
          console.error('Failed to load user data from Firestore on login:', err);
        }
      }
    });
    return () => unsubscribe();
  }, []);

  // Sync to Firestore (debounced)
  // P0 audit 2026-12-23: el cliente NO sube isPremium / isPaymentApproved —
  // solo el admin puede activar el pase (Firestore rules lo bloquean). El
  // estado local puede existir mientras tanto, pero la fuente de verdad es
  // el documento del usuario escrito por admin.
  useEffect(() => {
    if (currentUser) {
      const dataToSave = {
        tokens,
        metrics,
        userLang,
        email: userEmail || currentUser.email || '',
      };
      const timer = setTimeout(() => {
        saveUserData(currentUser.uid, dataToSave).catch((err) => {
          console.error('Failed to sync state to Firestore:', err);
        });
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [tokens, metrics, userLang, userEmail, currentUser]);

  // Chat State
  const [messages, setMessages] = useState<Message[]>([
    {
      id: 'welcome',
      role: 'assistant',
      content:
        '¡Hola! Soy tu Bio-Coach de HEALTHY + BRAIN: sincronización de salud + longevidad. Puedo ayudarte a optimizar hábitos, interpretar tu Bio-Score y sincronizar MyFitnessPal, Google Fit, Health Connect y Samsung Health.\n\nHello! How can I help you optimize today?',
      timestamp: new Date(),
    },
  ]);
  const [input, setInput] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    if (activeTab === 'coach') scrollToBottom();
  }, [messages, activeTab]);

  const handleSendMessage = async (text: string) => {
    if (!text.trim()) return;
    const userMessage: Message = {
      id: uuidv4(),
      role: 'user',
      content: text,
      timestamp: new Date(),
    };
    setMessages((prev) => [...prev, userMessage]);
    setInput('');
    setIsTyping(true);

    const loadingId = uuidv4();
    setMessages((prev) => [
      ...prev,
      {
        id: loadingId,
        role: 'assistant',
        content: '',
        timestamp: new Date(),
        isLoading: true,
      },
    ]);

    try {
      const { text: responseText, groundingMetadata } = await generateHealthResponse(text, {
        bioScore: metrics.bioScore,
        hrv: metrics.hrv,
        steps: metrics.steps,
        sleepHours: metrics.sleepHours,
        glucose: metrics.glucose,
        glucoseStable: metrics.glucoseStable,
        hydrationMl: metrics.hydrationMl,
      });
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === loadingId
            ? { ...msg, content: responseText, isLoading: false, groundingMetadata }
            : msg,
        ),
      );
      handleAddTokens(10, 'Sesión de Coaching IA (Bio-Coach activo)');
    } catch (error) {
      setMessages((prev) =>
        prev.map((msg) =>
          msg.id === loadingId
            ? {
                ...msg,
                content:
                  'Lo siento, hubo un error al conectar con el servicio. Intenta de nuevo o revisa tu conexión.',
                isLoading: false,
              }
            : msg,
        ),
      );
    } finally {
      setIsTyping(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage(input);
    }
  };

  const handleAddTokens = (amount: number, reason: string) => {
    if (amount === 0) return;
    setTokens((prev) => prev + amount);
    setLatestNotification(`${amount >= 0 ? '+' : '−'}${Math.abs(amount)} NTK: ${reason}`);
    setTimeout(() => {
      setLatestNotification((prev) => (prev?.includes(reason) ? null : prev));
    }, 4000);
  };

  /** Gasta tokens (Streak Shield, canjes). Devuelve true si el saldo alcanzó. */
  const handleSpendTokens = (amount: number, reason: string): boolean => {
    if (tokens < amount) {
      setLatestNotification(`NTK insuficientes — se necesitan ${amount}`);
      setTimeout(() => setLatestNotification((p) => p ?? null), 4000);
      return false;
    }
    setTokens((prev) => prev - amount);
    setLatestNotification(`−${amount} NTK: ${reason}`);
    setTimeout(() => setLatestNotification((p) => (p?.includes(reason) ? null : p)), 4000);
    return true;
  };

  const handleUpdateMetrics = (updated: Partial<BioMetrics>) => {
    setMetrics((prev) => ({ ...prev, ...updated }));
  };

  const activateShield = () => {
    localStorage.setItem('hb_streak_shield', 'true');
    setHasStreakShield(true);
  };

  // ------- AVERSión A LA PÉRDIDA (prompt §4) -------
  const isLocked = trialDaysLeft <= 0 && !isPaymentApproved && !isPremium;
  const isPaywallVisible = isLocked;

  const navBtn = (
    id: TabId,
    Icon: React.ElementType,
    label: string,
    accent?: string,
  ) => (
    <button
      onClick={() => setActiveTab(id)}
      className={`flex flex-col items-center gap-0.5 px-2.5 py-1 rounded-xl shrink-0 transition-all ${
        activeTab === id
          ? `${accent ?? 'text-neuro-blue'} scale-105 ${
              accent === 'text-bio-green'
                ? 'bg-bio-green/10'
                : accent === 'text-bio-orange'
                  ? 'bg-bio-orange/10'
                  : 'bg-neuro-blue/10'
            }`
          : 'text-gray-400 hover:text-white'
      }`}
    >
      <Icon className="w-4 h-4 stroke-[2.5]" />
      <span className="text-[7.5px] font-black uppercase tracking-wider">{label}</span>
    </button>
  );

  return (
    <div
      className={`flex flex-col min-h-screen ${
        stitchMode === 'night' ? 'bg-[#030305]' : 'bg-[#08090a]'
      } text-white relative transition-colors duration-700`}
    >
      {/* Toast */}
      {latestNotification && (
        <div className="fixed top-20 left-1/2 -translate-x-1/2 z-50 bg-[#121212]/95 border border-bio-green/30 text-bio-green px-6 py-3 rounded-full text-xs font-black shadow-[0_0_30px_rgba(19,236,91,0.25)] flex items-center gap-2 backdrop-blur-md animate-fade-in whitespace-nowrap">
          <span className="w-2 h-2 rounded-full bg-bio-green animate-ping"></span>
          {latestNotification.toUpperCase()}
        </div>
      )}

      {/* Header */}
      <header className="bg-[#121212]/80 border-b border-white/5 px-4 py-3 flex flex-col md:flex-row gap-3 items-center justify-between backdrop-blur-xl sticky top-0 z-40">
        <div className="flex items-center justify-between w-full md:w-auto gap-2">
          <div className="flex items-center gap-3 min-w-0">
            <div
              className={`p-2.5 rounded-2xl text-dark shadow-2xl animate-pulse flex-shrink-0 ${
                stitchMode === 'night'
                  ? 'bg-gradient-to-br from-indigo-500 to-neuro-blue'
                  : 'bg-gradient-to-br from-bio-orange to-neuro-blue'
              }`}
            >
              <Activity className="w-5 h-5 text-black stroke-[3]" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="font-extrabold text-white text-lg tracking-tight">HEALTHY + BRAIN</h1>
                {isPremium || isPaymentApproved ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-bio-green/15 border border-bio-green/35 text-bio-green text-[9px] font-black uppercase tracking-wider">
                    <Crown className="w-3 h-3" /> Suscripción PRO
                  </span>
                ) : (
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider border animate-pulse ${
                      trialDaysLeft <= 2
                        ? 'bg-red-500/10 border-red-400/40 text-red-300'
                        : 'bg-bio-orange/15 border-bio-orange/40 text-bio-orange'
                    }`}
                  >
                    <Clock className="w-3 h-3" />
                    <span>
                      {trialDaysLeft <= 0 ? 'Prueba finalizada' : `${trialDaysLeft} Días Restantes`}
                    </span>
                  </span>
                )}
              </div>
              <p className="text-[10px] text-gray-500 font-bold uppercase tracking-widest flex items-center gap-1">
                Soberanía Biológica <Sparkles className="w-3 h-3 text-bio-orange filled" />
              </p>
            </div>
          </div>

          {/* Theme toggler (mobile) */}
          <div className="flex md:hidden items-center gap-2 flex-shrink-0">
            <button
              onClick={() => {
                const next = stitchMode === 'day' ? 'night' : 'day';
                setStitchMode(next);
                handleAddTokens(30, `Stitch: Ciclo ${next === 'day' ? 'Diurno' : 'Nocturno'}`);
              }}
              className="p-2.5 rounded-xl bg-white/5 border border-white/10 text-gray-300"
              title="Toggle Stitch Circadian Mode"
            >
              {stitchMode === 'day' ? (
                <Sun className="w-4 h-4 text-bio-orange" />
              ) : (
                <Moon className="w-4 h-4 text-indigo-400" />
              )}
            </button>
          </div>
        </div>

        {/* Right cluster */}
        <div className="flex items-center gap-2 flex-wrap justify-end w-full md:w-auto">
          <div className="hidden md:flex items-center gap-2">
            <button
              onClick={() => {
                const next = stitchMode === 'day' ? 'night' : 'day';
                setStitchMode(next);
                handleAddTokens(30, `Stitch: Ciclo ${next === 'day' ? 'Diurno' : 'Nocturno'}`);
              }}
              className="flex items-center gap-2 px-3 py-2 rounded-xl bg-white/5 border border-white/10 text-xs font-bold text-gray-300 hover:bg-white/10 transition-all"
              title="Toggle Stitch Circadian Mode"
            >
              {stitchMode === 'day' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-bio-orange" />
                  <span className="text-[10px] uppercase font-black">Ciclo: Día</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-indigo-400" />
                  <span className="text-[10px] uppercase font-black text-indigo-300">Ciclo: Noche</span>
                </>
              )}
            </button>

            <button
              onClick={() => setActiveTab('notebook')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black border transition-all ${
                activeTab === 'notebook'
                  ? 'bg-neuro-blue/15 border-neuro-blue text-neuro-blue shadow-[0_0_15px_rgba(0,209,255,0.15)]'
                  : 'bg-white/5 border-white/10 text-gray-300 hover:bg-white/10'
              }`}
            >
              <BookOpen className="w-3.5 h-3.5 text-neuro-blue" />
              <span className="text-[10px] uppercase font-black">NotebookLM</span>
            </button>

            <button
              onClick={() => setActiveTab('launch')}
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-black border transition-all ${
                activeTab === 'launch'
                  ? 'bg-bio-orange/15 border-bio-orange text-bio-orange shadow-[0_0_15px_rgba(255,138,0,0.15)]'
                  : 'bg-white/5 border-white/10 text-gray-300 hover:bg-white/10'
              }`}
            >
              <Smartphone className="w-3.5 h-3.5 text-bio-orange" />
              <span className="text-[10px] uppercase font-black">Launch Hub</span>
            </button>
          </div>

          {currentUser ? (
            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/5 border border-white/10">
              <div className="w-2 h-2 rounded-full bg-bio-green animate-pulse"></div>
              <div className="flex flex-col text-left">
                <span className="text-[8px] font-black text-gray-500 uppercase tracking-widest">
                  {userLang === 'ES' ? 'Sincronizado' : userLang === 'PT' ? 'Sincronizado' : 'Synced'}
                </span>
                <span className="text-[10px] font-bold text-white max-w-[110px] truncate" title={currentUser.email || ''}>
                  {currentUser.email || 'Usuario'}
                </span>
              </div>
              <button
                onClick={async () => {
                  const confirmMsg =
                    userLang === 'ES'
                      ? '¿Estás seguro de que quieres cerrar sesión?'
                      : userLang === 'PT'
                        ? 'Você tem certeza de que deseja sair?'
                        : 'Are you sure you want to sign out?';
                  if (window.confirm(confirmMsg)) {
                    await logoutUser();
                    setTokens(1250);
                    setIsPremium(false);
                    setIsPaymentApproved(false);
                  }
                }}
                className="ml-1 px-2 py-1 bg-white/5 hover:bg-red-500/10 hover:text-red-400 rounded-lg text-[9px] font-black uppercase tracking-wider transition-colors border border-white/5"
              >
                {userLang === 'ES' ? 'Salir' : userLang === 'PT' ? 'Sair' : 'Exit'}
              </button>
            </div>
          ) : (
            <button
              onClick={() => setIsAuthModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 bg-neuro-blue/10 hover:bg-neuro-blue/20 text-neuro-blue border border-neuro-blue/25 rounded-xl text-xs font-black transition-all"
            >
              <User className="w-3.5 h-3.5 stroke-[2.5]" />
              <span className="text-[10px] uppercase font-black">
                {userLang === 'ES' ? 'Iniciar Sesión' : userLang === 'PT' ? 'Entrar' : 'Sign In'}
              </span>
            </button>
          )}

          {/* Language */}
          <div className="flex items-center bg-black/40 border border-white/5 p-0.5 rounded-xl">
            {(['ES', 'EN', 'PT'] as const).map((l) => (
              <button
                key={l}
                onClick={() => {
                  setUserLang(l);
                  localStorage.setItem('hb_user_lang', l);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-[9px] font-black transition-all ${
                  userLang === l ? 'bg-white/10 text-white' : 'text-gray-500 hover:text-white'
                }`}
              >
                {l}
              </button>
            ))}
          </div>

          <div className="flex flex-col text-right">
            <span className="text-[9px] font-black text-gray-500 uppercase tracking-widest">Bio-ID</span>
            <span className="text-sm font-black text-bio-orange tracking-tight">{tokens.toLocaleString()} NTK</span>
          </div>

          <button
            onClick={() => setActiveTab('shop')}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-black border transition-all ${
              isPremium
                ? 'bg-bio-green/10 border-bio-green/30 text-bio-green'
                : 'bg-white/5 border-white/10 text-gray-300 hover:bg-white/10'
            }`}
          >
            {isPremium ? 'PRO ACTIVADO' : 'OBTENER PRO'}
          </button>

          <button
            onClick={() => setIsRegisterOpen(true)}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-black border transition-all ${
              isPaymentApproved
                ? 'bg-bio-green/10 border-bio-green/30 text-bio-green'
                : 'bg-neuro-blue/10 border-neuro-blue/30 text-neuro-blue hover:bg-neuro-blue/20 animate-pulse'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            {isPaymentApproved ? 'BIO-ID ACTIVO' : 'DESCARGAR APK'}
          </button>
        </div>
      </header>

      {/* Main viewport */}
      <main className="flex-1 max-w-4xl w-full mx-auto p-4 sm:p-6 pb-28">
        {isLocked ? (
          <NeuroVitalTab locked metrics={metrics} onAddTokens={handleAddTokens} />
        ) : (
          <>
            {activeTab === 'lobby' && (
              <LobbyTab
                metrics={metrics}
                onUpdateMetrics={handleUpdateMetrics}
                onAddTokens={handleAddTokens}
                tokens={tokens}
                stitchMode={stitchMode}
              />
            )}

            {activeTab === 'hawkins' && (
              <HawkinsTab
                metrics={metrics}
                onUpdateMetrics={handleUpdateMetrics}
                onAddTokens={handleAddTokens}
              />
            )}

            {activeTab === 'nutrition' && (
              <NutritionTab
                onAddTokens={handleAddTokens}
                onUpdateGlucose={(val, stable) =>
                  handleUpdateMetrics({ glucose: val, glucoseStable: stable })
                }
              />
            )}

            {activeTab === 'breathing' && (
              <BreathingTab
                onAddTokens={handleAddTokens}
                onUpdateBioScore={(amt) =>
                  handleUpdateMetrics({ bioScore: Math.min(100, metrics.bioScore + amt) })
                }
              />
            )}

            {activeTab === 'twin' && (
              <BioTwinTab
                onAddTokens={handleAddTokens}
                onUpdateBioScore={(amt) =>
                  handleUpdateMetrics({ bioScore: Math.min(100, metrics.bioScore + amt) })
                }
              />
            )}

            {activeTab === 'community' && (
              <CommunityTab tokens={tokens} onAddTokens={handleAddTokens} />
            )}

            {activeTab === 'world' && (
              <WorldMonitorTab metrics={metrics} onAddTokens={handleAddTokens} />
            )}

            {activeTab === 'growth' && (
              <MarketingGrowthTab onAddTokens={handleAddTokens} />
            )}

            {activeTab === 'shop' && (
              <ShopTab
                tokens={tokens}
                onAddTokens={handleAddTokens}
                onSpendTokens={handleSpendTokens}
                onPurchasePremium={(planName, gateway) => {
                  setIsPremium(true);
                  setIsPaymentApproved(true);
                  localStorage.setItem('hb_payment_approved', 'true');
                  handleAddTokens(0, `Línea de facturación: ${planName} (${gateway})`);
                }}
                isPremium={isPremium}
                hasStreakShield={hasStreakShield}
                onShieldActivated={activateShield}
              />
            )}

            {activeTab === 'coach' && (
              <div className="flex flex-col h-[calc(100vh-14rem)] bg-glass-noir border border-white/10 rounded-3xl overflow-hidden shadow-2xl relative">
                <div className="absolute top-0 right-0 w-36 h-36 bg-bio-orange/5 rounded-full blur-3xl pointer-events-none"></div>
                <div className="p-4 border-b border-white/5 bg-black/40 flex justify-between items-center relative z-10">
                  <div>
                    <h3 className="text-sm font-black uppercase text-white">Bio-Coach Inteligencia Artificial</h3>
                    <p className="text-[10px] text-gray-500 font-bold uppercase tracking-wider mt-0.5">
                      Gemini 2.5 Flash + Search Grounding o Motor Local Científico
                    </p>
                  </div>
                  <span className="w-2.5 h-2.5 rounded-full bg-bio-green animate-pulse"></span>
                </div>
                <div className="flex-1 overflow-y-auto p-4 scrollbar-hide space-y-4">
                  {messages.map((msg) => (
                    <ChatMessage key={msg.id} message={msg} />
                  ))}
                  <div ref={messagesEndRef} />
                  {messages.length === 1 && (
                    <div className="mt-8 grid grid-cols-1 md:grid-cols-2 gap-3">
                      {INITIAL_SUGGESTIONS.map((suggestion, idx) => (
                        <button
                          key={idx}
                          onClick={() => handleSendMessage(suggestion)}
                          className="text-left p-4 rounded-2xl bg-white/5 border border-white/10 hover:border-neuro-blue/30 hover:bg-white/10 transition-all group"
                        >
                          <p className="text-xs font-bold text-gray-300 group-hover:text-neuro-blue transition-colors">
                            {suggestion}
                          </p>
                        </button>
                      ))}
                    </div>
                  )}
                </div>
                <div className="p-4 bg-black/40 border-t border-white/5">
                  <div className="relative flex items-center bg-white/5 p-1.5 rounded-2xl border border-white/10 focus-within:border-neuro-blue/50 focus-within:ring-2 focus-within:ring-neuro-blue/15 transition-all">
                    <input
                      type="text"
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={handleKeyPress}
                      placeholder="Pregúntale a tu Bio-Coach..."
                      className="w-full bg-transparent border-none focus:outline-none focus:ring-0 py-3 px-4 text-sm text-white placeholder-gray-500"
                      disabled={isTyping}
                    />
                    <button
                      onClick={() => handleSendMessage(input)}
                      disabled={!input.trim() || isTyping}
                      className={`p-3 rounded-xl flex-shrink-0 transition-all ${
                        input.trim() && !isTyping
                          ? 'bg-neuro-blue text-dark shadow-lg shadow-neuro-blue/20 hover:scale-105 active:scale-95'
                          : 'bg-white/5 text-gray-600 cursor-not-allowed'
                      }`}
                    >
                      <Send className="w-4 h-4 text-black stroke-[3]" />
                    </button>
                  </div>
                </div>
              </div>
            )}

            {activeTab === 'notebook' && (
              <NotebookLMTab
                onAddTokens={handleAddTokens}
                onUpdateMetrics={handleUpdateMetrics}
                tokens={tokens}
                stitchMode={stitchMode}
              />
            )}

            {activeTab === 'launch' && (
              <LaunchHubTab onAddTokens={handleAddTokens} stitchMode={stitchMode} />
            )}
          </>
        )}
      </main>

      {/* Floating nav */}
      <nav className="fixed bottom-4 left-1/2 -translate-x-1/2 w-[95%] max-w-3xl bg-[#121212]/95 border border-white/10 rounded-3xl py-2.5 px-2 shadow-[0_15px_50px_rgba(0,0,0,0.8)] backdrop-blur-2xl z-40 flex items-center justify-between overflow-x-auto scrollbar-hide gap-1">
        {navBtn('lobby', Home, 'Lobby')}
        {navBtn('coach', Bot, 'Coach')}
        {navBtn('hawkins', BrainCircuit, 'Hawkins')}
        {navBtn('nutrition', Camera, 'Lens IA')}
        {navBtn('breathing', Compass, 'Prana')}
        {navBtn('twin', User, 'Gemelo')}
        {navBtn('community', Trophy, 'Squads')}
        {navBtn('world', Globe2, 'World')}
        {navBtn('growth', Megaphone, 'Growth')}
        {navBtn('notebook', BookOpen, 'Notebook')}
        {navBtn('launch', Smartphone, 'Launch 🚀', 'text-bio-orange')}
        {navBtn('shop', ShoppingBag, 'Tienda', 'text-bio-green')}
      </nav>

      {/* Registration & Download Modal */}
      <RegistrationModal
        isOpen={isRegisterOpen}
        onClose={() => setIsRegisterOpen(false)}
        onSuccess={(email, lang, approved) => {
          localStorage.setItem('hb_user_email', email);
          localStorage.setItem('hb_user_lang', lang);
          localStorage.setItem('hb_payment_approved', 'true');
          setUserEmail(email);
          setUserLang(lang);
          setIsPaymentApproved(approved);
          handleAddTokens(200, 'Sincronización de Bio-ID & Licencia Móvil (APK)');
        }}
        initialLang={userLang}
        initialEmail={userEmail}
        initialApproved={isPaymentApproved}
      />

      {/* Auth Modal */}
      <AuthModal
        isOpen={isAuthModalOpen}
        onClose={() => setIsAuthModalOpen(false)}
        onAuthSuccess={(email) => {
          setUserEmail(email);
          handleAddTokens(100, 'Sincronización de Wearables y Autenticación');
          // Firma de consentimiento registrada (fecha/hora + versión de cláusulas)
          recordConsent(email, userLang);
        }}
      />

      {/* Membership Paywall (aversion to loss - prompt §4) */}
      {isPaywallVisible && (
        <MembershipPaywallModal
          isOpen={isPaywallVisible}
          locked
          onClose={() => undefined}
          tokens={tokens}
          onAddTokens={handleAddTokens}
          onSpendTokens={handleSpendTokens}
          onPurchasePremium={(planName, gateway) => {
            setIsPremium(true);
            setIsPaymentApproved(true);
            localStorage.setItem('hb_payment_approved', 'true');
            handleAddTokens(1000, `Bono Pro: ${planName} (${gateway})`);
          }}
          hasStreakShield={hasStreakShield}
        />
      )}

    </div>
  );
}
