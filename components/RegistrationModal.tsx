import React, { useState, useEffect } from 'react';
import { 
  Shield, 
  Globe, 
  Mail, 
  CreditCard, 
  Coins, 
  Landmark, 
  Download, 
  QrCode, 
  Check, 
  AlertTriangle, 
  X,
  Copy,
  ChevronRight,
  ExternalLink,
  Smartphone,
  Lock,
  Clock
} from 'lucide-react';

interface RegistrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (email: string, lang: 'ES' | 'EN' | 'PT', approved: boolean) => void;
  initialLang?: 'ES' | 'EN' | 'PT';
  initialEmail?: string;
  initialApproved?: boolean;
}

export const RegistrationModal: React.FC<RegistrationModalProps> = ({ 
  isOpen, 
  onClose, 
  onSuccess,
  initialLang = 'ES',
  initialEmail = '',
  initialApproved = false
}) => {
  const [lang, setLang] = useState<'ES' | 'EN' | 'PT'>(initialLang);
  const [email, setEmail] = useState<string>(initialEmail);
  const [acceptedDisclaimer, setAcceptedDisclaimer] = useState<boolean>(false);
  const [paymentMethod, setPaymentMethod] = useState<'bitcoin' | 'breb' | null>(null);

  // Payment Details States — 2026-12-23: SOLO Bitcoin + Bre-B (Bancolombia)
  const btcAddress = 'bc1qf90fnmk5mg6agmxww80esd9r8yjenv73ar3fqj';
  const BREB_LLAVE = '@german8142';
  const [btcCopied, setBtcCopied] = useState<boolean>(false);
  const [brebCopied, setBrebCopied] = useState<boolean>(false);

  // Progress states
  const [isApproved, setIsApproved] = useState<boolean>(initialApproved);
  const [paymentPending, setPaymentPending] = useState<boolean>(false);
  const [paymentError, setPaymentError] = useState<string | null>(null);
  const [registrationSuccess, setRegistrationSuccess] = useState<boolean>(false);

  useEffect(() => {
    setLang(initialLang);
    setEmail(initialEmail);
    setIsApproved(initialApproved);
  }, [initialLang, initialEmail, initialApproved]);

  if (!isOpen) return null;

  const handleCopyBtc = () => {
    navigator.clipboard.writeText(btcAddress);
    setBtcCopied(true);
    setTimeout(() => setBtcCopied(false), 2000);
  };

  const handleCopyBreb = () => {
    navigator.clipboard.writeText(BREB_LLAVE);
    setBrebCopied(true);
    setTimeout(() => setBrebCopied(false), 2000);
  };

  const handleMarkPaid = (methodName: 'bitcoin' | 'breb') => {
    if (!email || !email.includes('@')) {
      const errorMsg = lang === 'ES' 
        ? 'Por favor introduce un correo válido.' 
        : lang === 'PT' 
          ? 'Por favor insira um e-mail válido.' 
          : 'Please enter a valid email.';
      setPaymentError(errorMsg);
      return;
    }
    if (!acceptedDisclaimer) {
      const errorMsg = lang === 'ES' 
        ? 'Debes aceptar el descargo de responsabilidad.' 
        : lang === 'PT' 
          ? 'Você deve aceitar a isenção de responsabilidade.' 
          : 'You must accept the disclaimer.';
      setPaymentError(errorMsg);
      return;
    }

    // Auditoría P0 2026-12-23: NUNCA más auto-approve. El pago queda
    // "pendiente" y SE HABILITA SOLO cuando el admin confirma en Firestore
    // (isPaymentApproved=true). El listener de App.tsx lo detecta en vivo.
    try {
      localStorage.setItem('hb_payment_pending', JSON.stringify({
        method: methodName,
        email: email,
        at: Date.now(),
      }));
    } catch {}
    setPaymentPending(true);
  };

  // Dynamic Translations helper to avoid nesting and add Português (PT)
  const getTranslation = (key: string): string => {
    const translations: Record<string, Record<'ES' | 'EN' | 'PT', string>> = {
      title: {
        ES: 'Sincronización de Bio-ID & Descarga de APK',
        EN: 'Bio-ID Sync & APK Download Hub',
        PT: 'Sincronização de Bio-ID & Central de Download APK'
      },
      subtitle: {
        ES: 'Registra tu correo, aprueba el pago de tu licencia y obtén el enlace directo de descarga para tu celular.',
        EN: 'Register your email, approve your license payment, and get your direct download link for your cell phone.',
        PT: 'Registre seu e-mail, aprove o pagamento de sua licença e obtenha o link de download direto para o seu celular.'
      },
      langLabel: {
        ES: 'Idioma de Aplicación:',
        EN: 'App Language:',
        PT: 'Idioma do Aplicativo:'
      },
      disclaimerTitle: {
        ES: 'Descargo de Responsabilidad Médica y Privacidad (Soberanía de Datos)',
        EN: 'Medical Disclaimer & Privacy Policy (Data Sovereignty)',
        PT: 'Isenção de Responsabilidade Médica e Privacidade (Soberania de Dados)'
      },
      disclaimerBody: {
        ES: 'INFORMACIÓN IMPORTANTE DE SALUD / CUMPLIMIENTO CON DIRECTRICES DE BIENESTAR: La plataforma Healthy + Brain procesa todos los datos biométricos de forma local y privada bajo tu estricta soberanía. Al registrarte, confirmas y aceptas que esta aplicación es una herramienta de bio-optimización, autogestión y educación en estilo de vida, y NO constituye de ninguna manera el asesoramiento, diagnóstico, prescripción médica o tratamiento de condiciones patológicas. El Bio-Coach y el análisis de wearables funcionan exclusivamente como un acompañamiento educativo de hábitos saludables. Bajo ninguna circunstancia se realizan diagnósticos clínicos ni reclamos terapéuticos.',
        EN: 'IMPORTANT HEALTH INFORMATION / WELLNESS GUIDELINE COMPLIANCE: The Healthy + Brain platform processes all biometric data locally and privately under your strict sovereignty. By registering, you confirm and agree that this application is a bio-optimization, self-management, and lifestyle education tool, and DOES NOT in any way constitute professional medical advice, diagnosis, prescription, or treatment of pathological conditions. The Bio-Coach and wearable analysis function exclusively as educational guidance for healthy habits. Under no circumstances are clinical diagnoses or therapeutic claims provided.',
        PT: 'INFORMAÇÃO IMPORTANTE DE SAÚDE / CONFORMIDADE COM DIRETRIZES DE BEM-ESTAR: A plataforma Healthy + Brain processa todos os dados biométricos de forma local e privada sob sua estrita soberania. Ao se registrar, você confirma e concorda que este aplicativo é uma ferramenta de bio-otimização, autogestão e educação em estilo de vida, e NÃO constitui de forma alguma aconselhamento, diagnóstico, prescrição médica ou tratamento de condições patológicas. O Bio-Coach e a análise de wearables funcionam exclusivamente como orientação educacional de hábitos saudáveis. Sob nenhuma circunstância são fornecidos diagnósticos clínicos ou alegações terapêuticas.'
      },
      acceptDisclaimer: {
        ES: 'Acepto el Descargo de Responsabilidad y Términos de Soberanía Biológica',
        EN: 'I accept the Medical Disclaimer and Biological Sovereignty Terms',
        PT: 'Aceito a Isenção de Responsabilidade e os Termos de Soberania Biológica'
      },
      emailLabel: {
        ES: 'Correo Electrónico para Descarga:',
        EN: 'Email Address for Download Link:',
        PT: 'E-mail para Link de Download:'
      },
      emailPlaceholder: {
        ES: 'tu-correo@dominio.com',
        EN: 'your-email@domain.com',
        PT: 'seu-email@dominio.com'
      },
      paymentTitle: {
        ES: 'Aprobación de Pago de Licencia (Pro)',
        EN: 'License Payment Approval (Pro)',
        PT: 'Aprovação de Pagamento de Licença (Pro)'
      },
      paymentSubtitle: {
        ES: 'Paga por Bitcoin o Bre-B (Bancolombia) para habilitar tu licencia Pro:',
        EN: 'Pay via Bitcoin or Bre-B (Bancolombia) to unlock your Pro license:',
        PT: 'Pague via Bitcoin ou Bre-B (Bancolombia) para liberar sua licença Pro:'
      },
      cardNum: {
        ES: 'Número de Tarjeta',
        EN: 'Card Number',
        PT: 'Número do Cartão'
      },
      cardExp: {
        ES: 'Vencimiento',
        EN: 'Expiry',
        PT: 'Validade'
      },
      cardCvc: {
        ES: 'CVV',
        EN: 'CVC',
        PT: 'CVV'
      },
      cardName: {
        ES: 'Nombre en Tarjeta',
        EN: 'Name on Card',
        PT: 'Nome no Cartão'
      },
      btnPay: {
        ES: 'Procesar Pago',
        EN: 'Process Payment',
        PT: 'Processar Pagamento'
      },
      btnPaying: {
        ES: 'Procesando Transacción...',
        EN: 'Processing Transaction...',
        PT: 'Processando Transação...'
      },
      btnVerify: {
        ES: 'Verificar Transacción',
        EN: 'Verify Transaction',
        PT: 'Verificar Transação'
      },
      approvedTitle: {
        ES: '¡Suscripción & Pago Aprobado!',
        EN: 'Subscription & Payment Approved!',
        PT: 'Assinatura & Pagamento Aprovado!'
      },
      approvedBody: {
        ES: 'Tu Bio-ID ha sido verificado con éxito. Hemos enviado una copia del enlace a tu correo. Ya puedes instalar la app móvil en tu celular.',
        EN: 'Your Bio-ID has been successfully verified. We have sent a copy of the link to your email. You can now install the mobile app on your cell phone.',
        PT: 'Seu Bio-ID foi verificado com sucesso. Enviamos uma cópia do link para o seu e-mail. Você já pode instalar o aplicativo móvel em seu celular.'
      },
      apkTitle: {
        ES: 'Descarga la APK Directamente',
        EN: 'Download APK Directly',
        PT: 'Baixe o APK Diretamente'
      },
      apkLinkText: {
        ES: 'Descargar APK Móvil (v1.0.0)',
        EN: 'Download Mobile APK (v1.0.0)',
        PT: 'Baixar APK Móvel (v1.0.0)'
      },
      qrTitle: {
        ES: 'Escanea para Descargar en tu Celular',
        EN: 'Scan to Download on Your Phone',
        PT: 'Escaneie para Baixar no seu Celular'
      },
      qrTip: {
        ES: 'Abre la cámara de tu celular para escanear este código y descargar directamente.',
        EN: 'Open your phone camera to scan this code and download directly.',
        PT: 'Abra a câmera do seu celular para escanear este código e baixar diretamente.'
      },
      closeBtn: {
        ES: 'Volver al Dashboard',
        EN: 'Back to Dashboard',
        PT: 'Voltar ao Dashboard'
      },
      btcInstructions: {
        ES: 'Envía el monto de tu plan (Diario $1.00 / Mensual $19.99 / Anual $89.00) a esta dirección. Escanea el QR o copia la dirección. El equipo confirma el cobro y tu acceso se habilita automáticamente:',
        EN: 'Send your plan amount (Daily $1.00 / Monthly $19.99 / Annual $89.00) to this address. Scan the QR or copy the address. Once the team confirms the payment, your access is enabled automatically:',
        PT: 'Envie o valor do seu plano (Diário $1.00 / Mensal $19.99 / Anual $89.00) para este endereço. Escaneie o QR ou copie o endereço. A equipe confirma o pagamento e seu acesso é liberado automaticamente:'
      },
      brebInstructions: {
        ES: 'Paga el monto de tu plan con la app de Bancolombia: escanea el QR o transfiere a la Llave. Al finalizar, marca «Ya pagué» para registrar tu pago:',
        EN: 'Pay your plan amount with the Bancolombia app: scan the QR or transfer to the Llave (handle). When done, tap «I have paid» to log your payment:',
        PT: 'Pague o valor do seu plano com o app do Bancolombia: escaneie o QR ou transfira para a Llave. Ao terminar, toque em «Já paguei» para registrar seu pagamento:'
      },
      btnMarkPaid: {
        ES: 'Ya pagué — registrar pago',
        EN: 'I have paid — log payment',
        PT: 'Já paguei — registrar pagamento'
      },
      pendingTitle: {
        ES: 'Pago registrado ✓',
        EN: 'Payment logged ✓',
        PT: 'Pagamento registrado ✓'
      },
      pendingBody: {
        ES: 'Tu pago está pendiente de confirmación (habitualmente menos de 24h). Tu acceso Pro se habilita SOLO automáticamente cuando el equipo confirma el cobro en tu cuenta.',
        EN: 'Your payment is pending confirmation (usually under 24h). Your Pro access is enabled AUTOMATICALLY only once the team confirms the charge on your account.',
        PT: 'Seu pagamento está pendente de confirmação (geralmente menos de 24h). Seu acesso Pro é liberado AUTOMATICAMENTE somente quando a equipe confirmar o cobrança na sua conta.'
      },
      btnProof: {
        ES: 'Enviar comprobante por correo',
        EN: 'Send proof of payment by email',
        PT: 'Enviar comprovante por e-mail'
      },
      closePending: {
        ES: 'Entendido, cerrar',
        EN: 'Got it, close',
        PT: 'Entendi, fechar'
      }
    };
    return translations[key]?.[lang] || translations[key]?.['ES'] || '';
  };

  const t = {
    title: getTranslation('title'),
    subtitle: getTranslation('subtitle'),
    langLabel: getTranslation('langLabel'),
    disclaimerTitle: getTranslation('disclaimerTitle'),
    disclaimerBody: getTranslation('disclaimerBody'),
    acceptDisclaimer: getTranslation('acceptDisclaimer'),
    emailLabel: getTranslation('emailLabel'),
    emailPlaceholder: getTranslation('emailPlaceholder'),
    paymentTitle: getTranslation('paymentTitle'),
    paymentSubtitle: getTranslation('paymentSubtitle'),
    cardNum: getTranslation('cardNum'),
    cardExp: getTranslation('cardExp'),
    cardCvc: getTranslation('cardCvc'),
    cardName: getTranslation('cardName'),
    btnPay: getTranslation('btnPay'),
    btnPaying: getTranslation('btnPaying'),
    btnVerify: getTranslation('btnVerify'),
    brebInstructions: getTranslation('brebInstructions'),
    btnMarkPaid: getTranslation('btnMarkPaid'),
    pendingTitle: getTranslation('pendingTitle'),
    pendingBody: getTranslation('pendingBody'),
    btnProof: getTranslation('btnProof'),
    closePending: getTranslation('closePending'),
    approvedTitle: getTranslation('approvedTitle'),
    approvedBody: getTranslation('approvedBody'),
    apkTitle: getTranslation('apkTitle'),
    apkLinkText: getTranslation('apkLinkText'),
    qrTitle: getTranslation('qrTitle'),
    qrTip: getTranslation('qrTip'),
    closeBtn: getTranslation('closeBtn'),
    btcInstructions: getTranslation('btcInstructions')
  };

  return (
    <div className="fixed inset-0 bg-black/85 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-[#0b0c10] border border-white/10 rounded-3xl max-w-xl w-full p-6 sm:p-8 space-y-6 animate-fade-in relative shadow-2xl my-8">
        
        {/* Close Button */}
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-gray-500 hover:text-white transition-colors"
          id="close-modal-btn"
        >
          <X className="w-5 h-5" />
        </button>

        {/* Header */}
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-full bg-neuro-blue/10 border border-neuro-blue/20 flex items-center justify-center mx-auto text-neuro-blue shadow-lg shadow-neuro-blue/10">
            <Lock className="w-5 h-5" />
          </div>
          <h2 className="text-xl font-black uppercase tracking-tight text-white">{t.title}</h2>
          <p className="text-xs text-gray-400 max-w-md mx-auto">{t.subtitle}</p>
        </div>

        {/* Step 1: Language & Registration */}
        {!isApproved && !paymentPending && (
          <div className="space-y-4">
            
            {/* Language Selection */}
            <div className="flex items-center justify-between p-3.5 bg-white/2 border border-white/5 rounded-2xl">
              <span className="text-xs font-bold text-gray-300 flex items-center gap-2">
                <Globe className="w-4 h-4 text-neuro-blue" />
                {t.langLabel}
              </span>
              <div className="flex bg-black p-0.5 rounded-xl border border-white/5 gap-1">
                <button
                  type="button"
                  onClick={() => setLang('ES')}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${
                    lang === 'ES' ? 'bg-white/15 text-white' : 'text-gray-500 hover:text-white'
                  }`}
                >
                  Español 🇪🇸
                </button>
                <button
                  type="button"
                  onClick={() => setLang('EN')}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${
                    lang === 'EN' ? 'bg-white/15 text-white' : 'text-gray-500 hover:text-white'
                  }`}
                >
                  English 🇺🇸
                </button>
                <button
                  type="button"
                  onClick={() => setLang('PT')}
                  className={`px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-wider transition-all ${
                    lang === 'PT' ? 'bg-white/15 text-white' : 'text-gray-500 hover:text-white'
                  }`}
                >
                  Português 🇵🇹
                </button>
              </div>
            </div>

            {/* Disclaimer block */}
            <div className="p-4 bg-white/2 border border-white/5 rounded-2xl space-y-2">
              <h4 className="text-[10px] font-black uppercase tracking-widest text-bio-orange flex items-center gap-1.5">
                <Shield className="w-4 h-4" /> {t.disclaimerTitle}
              </h4>
              <p className="text-[11px] text-gray-400 leading-relaxed font-medium">
                {t.disclaimerBody}
              </p>
              
              <label className="flex items-start gap-2.5 pt-2 cursor-pointer group">
                <input 
                  type="checkbox"
                  checked={acceptedDisclaimer}
                  onChange={(e) => setAcceptedDisclaimer(e.target.checked)}
                  className="mt-0.5 rounded border-white/20 bg-black/40 text-neuro-blue focus:ring-0 focus:ring-offset-0"
                />
                <span className="text-[10px] text-gray-300 font-bold uppercase tracking-wide group-hover:text-white transition-colors">
                  {t.acceptDisclaimer}
                </span>
              </label>
            </div>

            {/* Email field */}
            <div className="space-y-1.5">
              <label className="text-[10px] font-black text-gray-400 uppercase tracking-wider block">
                {t.emailLabel}
              </label>
              <div className="relative flex items-center bg-white/2 border border-white/5 rounded-2xl focus-within:border-neuro-blue/50 transition-all">
                <span className="pl-4 text-gray-500">
                  <Mail className="w-4 h-4" />
                </span>
                <input 
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder={t.emailPlaceholder}
                  className="w-full bg-transparent border-none focus:ring-0 py-3.5 px-3 text-xs text-white placeholder-gray-600 outline-none"
                  required
                />
              </div>
            </div>

            {/* Payment Method Selector */}
            <div className="space-y-3 pt-2">
              <div className="text-left">
                <h3 className="text-[11px] font-black uppercase tracking-wider text-gray-400">{t.paymentTitle}</h3>
                <p className="text-[10px] text-gray-500 mt-0.5">{t.paymentSubtitle}</p>
              </div>

              {/* Grid of payment options — 2026-12-23: SOLO Bitcoin + Bre-B */}
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'bitcoin', name: 'Bitcoin', icon: <Coins className="w-4 h-4" />, color: 'hover:border-yellow-500/40 hover:text-yellow-400' },
                  { id: 'breb', name: 'Bre-B (Bancolombia)', icon: <CreditCard className="w-4 h-4" />, color: 'hover:border-emerald-500/40 hover:text-emerald-400' }
                ].map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setPaymentMethod(p.id as any)}
                    className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 text-center transition-all ${
                      paymentMethod === p.id 
                        ? 'bg-white/10 border-neuro-blue text-neuro-blue shadow-lg shadow-neuro-blue/5'
                        : 'bg-black/50 border-white/5 text-gray-500 ' + p.color
                    }`}
                  >
                    {p.icon}
                    <span className="text-[10px] font-black uppercase tracking-wider">{p.name}</span>
                  </button>
                ))}
              </div>

              {/* Dynamic Payment Details Area */}
              {paymentMethod && (
                <div className="p-4 bg-black border border-white/5 rounded-2xl space-y-4 animate-fade-in text-xs">
                  {paymentMethod === 'breb' && (
                    <div className="space-y-3">
                      <p className="text-gray-400 leading-relaxed font-medium">{t.brebInstructions}</p>
                      <div className="flex items-center gap-3 bg-white/2 p-2.5 rounded-xl border border-white/5">
                        <span className="text-[10px] text-gray-300 font-mono select-all break-all flex-1">Llave: {BREB_LLAVE}</span>
                        <button
                          type="button"
                          onClick={handleCopyBreb}
                          className="p-2 bg-white/5 hover:bg-white/10 text-neuro-blue hover:text-white rounded-lg transition-colors"
                        >
                          {brebCopied ? <Check className="w-3.5 h-3.5 text-bio-green" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>
                      <div className="flex justify-center pt-2">
                        <div className="bg-white p-3 rounded-2xl shadow-xl">
                          <img src="/qr-pay-breb.png" alt="QR Bre-B Bancolombia" className="w-[150px] h-[150px] object-contain" />
                        </div>
                      </div>
                    </div>
                  )}

                  {paymentMethod === 'bitcoin' && (
                    <div className="space-y-3">
                      <p className="text-gray-400 leading-relaxed font-medium">{t.btcInstructions}</p>
                      
                      <div className="flex items-center gap-3 bg-white/2 p-2.5 rounded-xl border border-white/5">
                        <span className="text-[10px] text-gray-300 font-mono select-all break-all flex-1">{btcAddress}</span>
                        <button
                          type="button"
                          onClick={handleCopyBtc}
                          className="p-2 bg-white/5 hover:bg-white/10 text-neuro-blue hover:text-white rounded-lg transition-colors"
                        >
                          {btcCopied ? <Check className="w-3.5 h-3.5 text-bio-green" /> : <Copy className="w-3.5 h-3.5" />}
                        </button>
                      </div>

                      <div className="flex justify-center pt-2">
                        <div className="bg-white p-3 rounded-2xl shadow-xl">
                          <img src="/qr-pay-bitcoin.png" alt="QR Bitcoin — recibir" className="w-[150px] h-[150px] object-contain" />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Submission triggers — pendiente, nunca auto-approve (P0 audit) */}
                  <button
                    type="button"
                    onClick={() => paymentMethod && handleMarkPaid(paymentMethod)}
                    className="w-full py-3 bg-neuro-blue text-dark font-black rounded-xl text-xs uppercase tracking-widest flex items-center justify-center gap-2 transition-all active:scale-[0.98] shadow-lg shadow-neuro-blue/10"
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                    {t.btnMarkPaid}
                  </button>
                </div>
              )}
            </div>

            {/* Error alerts */}
            {paymentError && (
              <div className="p-3 bg-bio-orange/10 border border-bio-orange/20 text-bio-orange rounded-xl text-xs font-bold flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                <span>{paymentError}</span>
              </div>
            )}
          </div>
        )}

        {/* Step 1.5: Payment pending — admin confirma en Firestore (P0 audit) */}
        {paymentPending && !isApproved && (
          <div className="space-y-6 text-center py-4 animate-fade-in">
            <span className="w-14 h-14 rounded-full bg-neuro-blue/15 border border-neuro-blue/30 flex items-center justify-center mx-auto text-neuro-blue">
              <Clock className="w-7 h-7" />
            </span>

            <div className="space-y-2">
              <h3 className="text-lg font-black uppercase text-neuro-blue">{t.pendingTitle}</h3>
              <p className="text-xs text-gray-300 leading-relaxed max-w-sm mx-auto">{t.pendingBody}</p>
            </div>

            <div className="p-4 bg-white/2 border border-white/5 rounded-2xl max-w-md mx-auto space-y-2.5">
              <a
                href={`mailto:pay@healthybrain.io?subject=${encodeURIComponent('HB Premium — Pago pendiente de confirmacion — ' + (email || 'sin-correo'))}&body=${encodeURIComponent('Plan: ___ (Diario $1.00 / Mensual $19.99 / Anual $89.00)\nMetodo: ___ (Bitcoin / Bre-B)\nMonto: ___\n\n(Adjunta aqui tu comprobante / captura del pago)')}`}
                className="w-full py-3.5 bg-neuro-blue text-dark font-black rounded-xl text-xs uppercase tracking-widest flex items-center justify-center gap-2 hover:scale-[1.01] active:scale-[0.98] transition-all"
              >
                <Mail className="w-4 h-4 stroke-[3]" />
                {t.btnProof}
              </a>
            </div>

            <button
              onClick={onClose}
              className="px-6 py-2.5 bg-white/5 border border-white/10 hover:bg-white/10 text-white font-bold rounded-xl text-xs uppercase tracking-widest transition-colors"
            >
              {t.closePending}
            </button>
          </div>
        )}

        {/* Step 2: Payment approved / Display Download links */}
        {isApproved && (
          <div className="space-y-6 text-center py-4">
            <span className="w-14 h-14 rounded-full bg-bio-green/15 border border-bio-green/30 flex items-center justify-center mx-auto text-bio-green animate-bounce">
              <Check className="w-7 h-7 stroke-[3]" />
            </span>
            
            <div className="space-y-2">
              <h3 className="text-lg font-black uppercase text-bio-green">{t.approvedTitle}</h3>
              <p className="text-xs text-gray-300 leading-relaxed max-w-sm mx-auto">{t.approvedBody}</p>
            </div>

            <div className="p-4 bg-white/2 border border-white/5 rounded-2xl max-w-md mx-auto">
              <div className="flex items-center gap-2.5 text-xs text-gray-400 font-bold uppercase tracking-wider mb-3">
                <Smartphone className="w-4 h-4 text-bio-green" />
                <span>{t.apkTitle}</span>
              </div>

              {/* Official APK Direct Download Button */}
              <a 
                href="/healthy-brain.dat"
                download="healthy-brain.apk"
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-4 bg-gradient-to-r from-bio-green to-neuro-blue text-dark font-black rounded-xl text-xs uppercase tracking-widest flex items-center justify-center gap-2 hover:scale-[1.02] active:scale-[0.98] transition-all shadow-lg shadow-bio-green/10"
                id="direct-apk-download-link"
              >
                <Download className="w-4 h-4 stroke-[3]" />
                {t.apkLinkText}
              </a>

              {/* QR Code section for direct mobile download */}
              <div className="mt-6 pt-5 border-t border-white/5 space-y-3">
                <span className="text-[10px] font-black text-gray-400 uppercase tracking-widest flex items-center justify-center gap-1.5">
                  <QrCode className="w-4 h-4 text-neuro-blue" /> {t.qrTitle}
                </span>
                
                <div className="bg-white p-3.5 rounded-2xl w-fit mx-auto shadow-xl flex items-center justify-center">
                  <img 
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=${encodeURIComponent(window.location.origin + '/healthy-brain.dat')}`} 
                    alt="APK Download QR Code"
                    className="w-[120px] h-[120px]"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <p className="text-[10px] text-gray-500 leading-relaxed font-medium max-w-xs mx-auto">
                  {t.qrTip}
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="px-6 py-2.5 bg-white/5 border border-white/10 hover:bg-white/10 text-white font-bold rounded-xl text-xs uppercase tracking-widest transition-colors"
            >
              {t.closeBtn}
            </button>
          </div>
        )}

      </div>
    </div>
  );
};
