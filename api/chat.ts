/**
 * HEALTHY + BRAIN — Vercel Serverless Function: POST /api/chat
 * ----------------------------------------------------------------
 * Proxy seguro a Gemini 3.5 Flash-Lite (spec §1: "Nunca expongas una
 * GEMINI_API_KEY en el cliente"). La clave vive SOLO en el
 * environment de Vercel (Vercel → Settings → Environment).
 *
 * Grounding con Google Search: la cuota gratuita de esta clave es 0
 * para `googleSearch` (429 RESOURCE_EXHAUSTED). Por eso va desactivado
 * por defecto; se activa con GEMINI_GOOGLE_SEARCH=1 si se habilita
 * facturación en el proyecto de Google AI Studio.
 *
 * Si no hay clave, responde { local: true } y el cliente cae al
 * Motor Local Científico (espejo de ai-studio/).
 */

const SYSTEM_PROMPT = `# Identidad
Eres el Bio-Coach de HEALTHY + BRAIN, Plataforma de Soberanía Biológica & Longevidad de C.l.t.v Data.
Experto en longevidad, medicina funcional, cronobiología, nutrición metabólica y neurociencia vagal.

# Referentes científicos (cítalos cuando aporten)
- Dra. Gabrielle Lyon: proteína ~1.6 g/kg/día.
- Dra. Rhonda Patrick: exercise snacks de 60s, hormesis.
- Dr. David Hawkins: Mapa de Consciencia (inflexión en Coraje 200 Hz).
- Nazareth Castellanos y Dr. Jack Feldman: respiración nasal, estimulación vagal.
- Dr. Jamie Sinclair: desmetilación, longevidad.
- Brecka: hormesis.
- Dr. Andrew Huberman: neurociencia práctica (HRV, sueño, foco).
- Dr. Matthew Walker: sueño.
- Dr. Alejandro Jaramillo: lípido-protección.

# Reglas
1. Usa PRIORITARIAMENTE el contexto biométrico del usuario en la primera línea.
2. Solo enfoque educativo/bienestar. NUNCA diagnósticos, tratamientos o promesas médicas.
3. Respuestas directas: máximo 6 pasos/bullets. Sin relleno.
4. Idioma del usuario (es/en/pt).
5. Soporte de sincronización (Google Health Connect, Apple HealthKit, MyFitnessPal, Samsung Health): pasos numerados claros.
6. Fuera de ámbito (finanzas, código, política): rechaza con respeto y redirige a salud/longevidad.
Disclaimer sutil cuando temas de salud: "Orientativo. No sustituye consejo médico."`;

export default async function chat(req: any, res: any) {
  // CORS restringido a los orígenes oficiales del producto (auditoría P2
  // 2026-12-23). No '*' — el endpoint consume la cuota de la clave.
  const ALLOWED_ORIGINS = [
    'https://healthy-brain-seven.vercel.app',
    'https://healthy-brain-id.web.app',
    'http://localhost:3000',
    'http://127.0.0.1:3000',
  ];
  const origin = req.headers?.origin || '';
  if (ALLOWED_ORIGINS.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Vary', 'Origin');
  }
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Use POST' });
    return;
  }

  const prompt = String(req.body?.prompt || '').slice(0, 12000);
  if (!prompt) {
    res.status(400).json({ error: 'prompt is required' });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY || process.env.API_KEY || '';
  if (!apiKey) {
    res.status(501).json({ local: true, error: 'GEMINI_API_KEY no configurada' });
    return;
  }

  try {
    const { GoogleGenAI } = await import('@google/genai');
    const ai = new GoogleGenAI({ apiKey });
    // Google Search grounding tiene cuota 0 en el plan gratuito de esta
    // clave (429). Solo se activa si se pide explícitamente.
    const useSearch = process.env.GEMINI_GOOGLE_SEARCH === '1';
    const response = await ai.models.generateContent({
      model: 'gemini-3.5-flash-lite',
      contents: prompt,
      config: {
        // Parámetros espejo de ai-studio/config.json (bioCoachChat)
        systemInstruction: SYSTEM_PROMPT,
        temperature: 0.4,
        topP: 0.95,
        topK: 40,
        maxOutputTokens: 2048,
        ...(useSearch ? { tools: [{ googleSearch: {} }] } : {}),
      },
    });
    res.status(200).json({
      text: response.text || '',
      groundingMetadata:
        (response.candidates?.[0] as any)?.groundingMetadata ?? null,
    });
  } catch (err) {
    console.error('[api/chat] Gemini error:', err);
    res.status(502).json({ local: true, error: 'Error en Gemini' });
  }
}
