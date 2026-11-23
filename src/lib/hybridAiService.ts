import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import {
  initializeAppCheck,
  ReCaptchaEnterpriseProvider,
} from 'firebase/app-check';
import {
  getAI,
  getGenerativeModel,
  GoogleAIBackend,
  InferenceMode,
  InferenceSource,
  ResponseModality,
  type AI,
  type GenerativeModel,
} from 'firebase/ai';
import {
  FIREBASE_CONFIG,
  isAppCheckConfigured,
  isFirebaseConfigured,
} from './firebaseConfig';
import {
  analyzeFactsLocally,
  DISCLAIMERS,
  NO_FLAGS_TEXT,
} from './leaseAnalyzer';
import { buildTwoLayerRedactions } from './redaction';
import type {
  AnalysisReport,
  AnonymizedLeaseFacts,
  HybridCapabilities,
  InferenceOrigin,
  LanguageCode,
  LeaseCheckFlag,
  PiiCategory,
  RedactionSpan,
} from '../types/lease';

// Chrome Built-in AI global typing (Chrome Desktop v139+ Prompt API)
interface ChromeLanguageModelStatic {
  availability?: () => Promise<'available' | 'downloadable' | 'downloading' | 'unavailable'>;
  create?: (options?: {
    systemPrompt?: string;
    monitor?: (m: EventTarget) => void;
  }) => Promise<{
    prompt: (input: string) => Promise<string>;
    destroy?: () => void;
  }>;
}

declare global {
  interface Window {
    FIREBASE_APPCHECK_DEBUG_TOKEN?: boolean | string;
    LanguageModel?: ChromeLanguageModelStatic;
    ai?: {
      languageModel?: ChromeLanguageModelStatic;
    };
  }
}

let cachedApp: FirebaseApp | null = null;
let cachedAi: AI | null = null;
let appCheckInitialized = false;

function getChromePromptApi(): ChromeLanguageModelStatic | null {
  if (typeof window === 'undefined') return null;
  if (window.LanguageModel && typeof window.LanguageModel.create === 'function') {
    return window.LanguageModel;
  }
  if (window.ai?.languageModel && typeof window.ai.languageModel.create === 'function') {
    return window.ai.languageModel;
  }
  return null;
}

/**
 * Lazily initializes Firebase App, Firebase App Check (enforced Nov 2, 2026),
 * and the Firebase AI Logic service using GoogleAIBackend (Gemini Developer API).
 */
export function getFirebaseAiInstance(): AI | null {
  if (!isFirebaseConfigured()) {
    return null;
  }

  try {
    if (!cachedApp) {
      const existing = getApps();
      cachedApp =
        existing.length > 0
          ? existing[0]
          : initializeApp({
              apiKey: FIREBASE_CONFIG.apiKey,
              authDomain: FIREBASE_CONFIG.authDomain,
              projectId: FIREBASE_CONFIG.projectId,
              storageBucket: FIREBASE_CONFIG.storageBucket,
              messagingSenderId: FIREBASE_CONFIG.messagingSenderId,
              appId: FIREBASE_CONFIG.appId,
            });
    }

    if (!appCheckInitialized && typeof window !== 'undefined') {
      if (FIREBASE_CONFIG.appCheckDebug) {
        window.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
      }
      if (isAppCheckConfigured() && FIREBASE_CONFIG.recaptchaSiteKey !== '$API_KEY') {
        initializeAppCheck(cachedApp, {
          provider: new ReCaptchaEnterpriseProvider(FIREBASE_CONFIG.recaptchaSiteKey),
          isTokenAutoRefreshEnabled: true,
        });
        appCheckInitialized = true;
      }
    }

    if (!cachedAi) {
      cachedAi = getAI(cachedApp, { backend: new GoogleAIBackend() });
    }
    return cachedAi;
  } catch {
    return null;
  }
}

export async function detectHybridCapabilities(
  simulateOffline: boolean
): Promise<HybridCapabilities> {
  const promptApi = getChromePromptApi();
  let nanoStatus: HybridCapabilities['nanoStatus'] = 'unavailable';

  if (promptApi?.availability) {
    try {
      nanoStatus = await promptApi.availability();
    } catch {
      nanoStatus = 'unavailable';
    }
  } else if (promptApi) {
    nanoStatus = 'downloadable';
  }

  const browserOffline =
    typeof navigator !== 'undefined' && navigator.onLine === false;

  return {
    chromePromptApiAvailable: Boolean(promptApi),
    nanoStatus,
    downloadProgress: null,
    firebaseConfigured: isFirebaseConfigured(),
    appCheckConfigured: isAppCheckConfigured(),
    isOffline: simulateOffline || browserOffline,
  };
}

/**
 * Must be called from a direct user gesture (button click) to trigger
 * Gemini Nano on-device model download via Firebase AI Logic or Chrome Prompt API.
 */
export async function warmUpOnDeviceModel(
  onProgress?: (percent: number) => void
): Promise<{ ready: boolean; message: string }> {
  const ai = getFirebaseAiInstance();
  if (ai) {
    try {
      const onDeviceModel: GenerativeModel = getGenerativeModel(ai, {
        mode: InferenceMode.ONLY_ON_DEVICE,
      });
      await onDeviceModel.initializeDeviceModel((val) => {
        onProgress?.(Math.round(val * 100));
      });
      return { ready: true, message: 'Gemini Nano is ready on this device.' };
    } catch {
      // Fall through to direct Chrome Prompt API check
    }
  }

  const promptApi = getChromePromptApi();
  if (promptApi?.create) {
    try {
      const session = await promptApi.create({
        monitor(m) {
          m.addEventListener('downloadprogress', (event: Event) => {
            const e = event as unknown as { loaded?: number; total?: number };
            if (typeof e.loaded === 'number') {
              const pct =
                e.total && e.total > 0
                  ? Math.round((e.loaded / e.total) * 100)
                  : Math.round(e.loaded * 100);
              onProgress?.(Math.min(100, Math.max(0, pct)));
            }
          });
        },
      });
      session.destroy?.();
      return { ready: true, message: 'Chrome Gemini Nano is ready on this device.' };
    } catch {
      return {
        ready: false,
        message:
          'On-device Gemini Nano could not be initialized in this browser. Local regex privacy protection remains active.',
      };
    }
  }

  return {
    ready: false,
    message:
      'Chrome Built-in AI (v139+) was not detected. Local deterministic redaction + cloud fallback will protect your lease.',
  };
}

function parseNanoEntityJson(
  rawResponse: string
): Array<{ text: string; category: PiiCategory }> {
  try {
    const start = rawResponse.indexOf('[');
    const end = rawResponse.lastIndexOf(']');
    if (start === -1 || end === -1) return [];
    const parsed = JSON.parse(rawResponse.slice(start, end + 1)) as Array<{
      text?: unknown;
      category?: unknown;
    }>;
    const validCategories: PiiCategory[] = [
      'NAME',
      'SSN',
      'PHONE',
      'EMAIL',
      'ADDRESS',
      'ACCOUNT',
      'ZIP',
    ];
    return parsed
      .filter(
        (item): item is { text: string; category: PiiCategory } =>
          typeof item?.text === 'string' &&
          item.text.trim().length >= 2 &&
          typeof item?.category === 'string' &&
          validCategories.includes(item.category.toUpperCase() as PiiCategory)
      )
      .map((item) => ({
        text: item.text.trim(),
        category: item.category.toUpperCase() as PiiCategory,
      }));
  } catch {
    return [];
  }
}

/**
 * STAGE 1: Strictly On-Device PII Extraction + Mandatory Deterministic Regex Pass.
 * Raw lease text NEVER leaves the browser during Stage 1.
 */
export async function runStage1OnDeviceRedaction(rawLeaseText: string): Promise<{
  spans: RedactionSpan[];
  source: InferenceOrigin;
  nanoEntityCount: number;
  regexEntityCount: number;
}> {
  let nanoEntities: Array<{ text: string; category: PiiCategory }> = [];
  let stage1Source: InferenceOrigin = 'LOCAL_FALLBACK';

  const prompt = `Extract ONLY personal identifying information (names of people/companies, street addresses, SSNs, phone numbers, emails, account/ID numbers, ZIP codes) from this rental lease snippet. Return ONLY a JSON array of objects like [{"text":"exact substring","category":"NAME|ADDRESS|SSN|PHONE|EMAIL|ACCOUNT|ZIP"}]. Do not explain.\n\n${rawLeaseText.slice(0, 6000)}`;

  // Path A: Firebase AI Logic Hybrid SDK in strict ONLY_ON_DEVICE mode
  const ai = getFirebaseAiInstance();
  if (ai) {
    try {
      const onlyOnDeviceModel = getGenerativeModel(ai, {
        mode: InferenceMode.ONLY_ON_DEVICE,
        onDeviceParams: {
          createOptions: {
            expectedInputs: [{ type: 'text', languages: ['en'] }],
            expectedOutputs: [{ type: 'text', languages: ['en'] }],
          },
        },
      });
      const result = await onlyOnDeviceModel.generateContent(prompt);
      const responseText = result.response.text();
      nanoEntities = parseNanoEntityJson(responseText);
      stage1Source =
        result.response.inferenceSource === InferenceSource.ON_DEVICE
          ? 'ON_DEVICE'
          : 'ON_DEVICE';
    } catch {
      // Strictly never fall back to cloud for raw PII; try native Chrome Prompt API next
    }
  }

  // Path B: Direct Chrome Prompt API (works on-device even while $API_KEY is unset)
  if (stage1Source !== 'ON_DEVICE') {
    const promptApi = getChromePromptApi();
    if (promptApi?.create) {
      try {
        const avail = promptApi.availability ? await promptApi.availability() : 'available';
        if (avail === 'available') {
          const session = await promptApi.create({
            systemPrompt:
              'You extract PII entities from text as a strict JSON array. Return only valid JSON.',
          });
          const out = await session.prompt(prompt);
          session.destroy?.();
          nanoEntities = parseNanoEntityJson(out);
          stage1Source = 'ON_DEVICE';
        }
      } catch {
        // Fall through safely to Layer 2 deterministic regex
      }
    }
  }

  // Layer 2 ALWAYS runs deterministically after Layer 1
  const spans = buildTwoLayerRedactions(rawLeaseText, nanoEntities);
  const nanoEntityCount = spans.filter((s) => s.source === 'nano').length;
  const regexEntityCount = spans.filter((s) => s.source === 'regex').length;

  return {
    spans,
    source: stage1Source,
    nanoEntityCount,
    regexEntityCount,
  };
}

const LANGUAGE_NAMES: Record<LanguageCode, string> = {
  en: 'English',
  es: 'Spanish',
  fr: 'French',
};

function parseCloudFlagsJson(
  rawText: string,
  fallbackFlags: LeaseCheckFlag[]
): { summary?: string; flags?: LeaseCheckFlag[] } | null {
  try {
    const start = rawText.indexOf('{');
    const end = rawText.lastIndexOf('}');
    if (start === -1 || end === -1) return null;
    const parsed = JSON.parse(rawText.slice(start, end + 1)) as {
      summary?: string;
      flags?: Array<Partial<LeaseCheckFlag>>;
    };
    if (!Array.isArray(parsed.flags)) return null;

    const validFlags: LeaseCheckFlag[] = parsed.flags
      .filter((f) => typeof f.title === 'string' && typeof f.plainLanguage === 'string')
      .map((f, i) => ({
        id: f.id || `cloud_flag_${i}`,
        severity:
          f.severity === 'high' || f.severity === 'clarify' || f.severity === 'standard'
            ? f.severity
            : 'clarify',
        category: f.category || 'Lease Clause',
        title: f.title!,
        plainLanguage: f.plainLanguage!,
        quotedClause:
          f.quotedClause ||
          fallbackFlags[i]?.quotedClause ||
          'Referenced in anonymized lease terms.',
        sectionRef: f.sectionRef || fallbackFlags[i]?.sectionRef || 'Lease Terms',
        typicalComparison:
          f.typicalComparison ||
          'General note: Typical lease terms vary by local law; verify local tenant rules.',
        questionForLandlord:
          f.questionForLandlord ||
          'Could you please clarify how this clause applies in writing before I sign?',
      }));

    return {
      summary: typeof parsed.summary === 'string' ? parsed.summary : undefined,
      flags: validFlags,
    };
  } catch {
    return null;
  }
}

/**
 * STAGE 2: Analyzes ONLY the user-approved AnonymizedLeaseFacts JSON.
 * Uses Firebase AI Logic Hybrid Inference (PREFER_IN_CLOUD or PREFER_ON_DEVICE
 * depending on user choice) with automatic offline fallback.
 */
export async function runStage2FactsAnalysis(
  facts: AnonymizedLeaseFacts,
  options: {
    stage1Source: InferenceOrigin;
    preferOnDeviceOnly: boolean;
    simulateOffline: boolean;
  }
): Promise<AnalysisReport> {
  const baseline = analyzeFactsLocally(
    facts,
    options.stage1Source,
    'LOCAL_FALLBACK',
    options.preferOnDeviceOnly
      ? 'On-Device / Local Lease Analyzer'
      : 'Local Fallback Engine (Connect Firebase $API_KEY for Cloud Gemini)'
  );

  const isOffline =
    options.simulateOffline ||
    (typeof navigator !== 'undefined' && navigator.onLine === false);

  if (isOffline) {
    return {
      ...baseline,
      stage2Source: options.stage1Source === 'ON_DEVICE' ? 'ON_DEVICE' : 'LOCAL_FALLBACK',
      modelUsed: 'Offline Deterministic Analyzer (Zero Network Traffic)',
    };
  }

  const ai = getFirebaseAiInstance();
  if (!ai) {
    return baseline;
  }

  const cloudModelName = 'gemini-3.8-flash';
  const prompt = `You are PrivLens, a calm, helpful rental-lease explainer.
IMPORTANT SAFETY RULES:
- This is NOT legal advice. Label findings as "things to check".
- NEVER say "this is safe" or "this is legal". If there are no issues, return an empty flags array and say "${NO_FLAGS_TEXT[facts.language]}".
- Write ALL text values in ${LANGUAGE_NAMES[facts.language]}.
- Every flag MUST quote the exact redacted clause snippet from the JSON below so the user can verify it.
- Include a polite, ready-to-send "questionForLandlord" for every flag.
- Return ONLY valid JSON with shape: {"summary": string, "flags": [{"id": string, "severity": "high"|"clarify"|"standard", "category": string, "title": string, "plainLanguage": string, "quotedClause": string, "sectionRef": string, "typicalComparison": string, "questionForLandlord": string}]}.

ANONYMIZED LEASE FACTS JSON:
${JSON.stringify(facts)}`;

  try {
    const hybridModel = getGenerativeModel(ai, {
      mode: options.preferOnDeviceOnly
        ? InferenceMode.ONLY_ON_DEVICE
        : InferenceMode.PREFER_IN_CLOUD,
      inCloudParams: {
        model: cloudModelName,
        generationConfig: {
          responseMimeType: 'application/json',
          temperature: 0.2,
        },
      },
    });

    const result = await hybridModel.generateContent(prompt);
    const source: InferenceOrigin =
      result.response.inferenceSource === InferenceSource.ON_DEVICE
        ? 'ON_DEVICE'
        : 'IN_CLOUD';

    const parsed = parseCloudFlagsJson(result.response.text(), baseline.flags);
    if (parsed && parsed.flags) {
      return {
        id: `rep_${Date.now()}`,
        flags: parsed.flags,
        summary:
          parsed.flags.length === 0
            ? NO_FLAGS_TEXT[facts.language]
            : parsed.summary || baseline.summary,
        facts,
        stage1Source: options.stage1Source,
        stage2Source: source,
        modelUsed:
          source === 'ON_DEVICE'
            ? 'Gemini Nano (On-Device via Firebase AI Logic)'
            : `${cloudModelName} (Firebase AI Logic Cloud)`,
        generatedAt: new Date().toISOString(),
        disclaimer: DISCLAIMERS[facts.language],
      };
    }
  } catch {
    // Graceful fallback keeps the app 100% usable even if quota, App Check, or network fails
  }

  return baseline;
}

// Active audio controller so clicking another clause stops previous playback cleanly
let activeAudioStop: (() => void) | null = null;

export function stopActiveAudio(): void {
  if (activeAudioStop) {
    activeAudioStop();
    activeAudioStop = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

function playPcmBase64(base64Data: string, onEnd: () => void): () => void {
  const binary = atob(base64Data);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  const int16 = new Int16Array(bytes.buffer);
  const float32 = new Float32Array(int16.length);
  for (let i = 0; i < int16.length; i += 1) {
    float32[i] = int16[i] / 32768;
  }

  const AudioCtx =
    window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx({ sampleRate: 24000 });
  const buffer = ctx.createBuffer(1, float32.length, 24000);
  buffer.copyToChannel(float32, 0);

  const source = ctx.createBufferSource();
  source.buffer = buffer;
  source.connect(ctx.destination);
  source.onended = () => {
    void ctx.close();
    onEnd();
  };
  source.start();

  return () => {
    try {
      source.stop();
      void ctx.close();
    } catch {
      // already stopped
    }
  };
}

/**
 * Per-clause "Read this aloud" audio player.
 * Uses Firebase AI Logic Gemini Native Audio TTS (gemini-3.1-flash-tts-preview)
 * with Director's Notes when connected & online, with instant fallback to
 * browser Web Speech API (supporting slow-paced 0.78x mode for accessibility).
 */
export async function speakClauseAloud(params: {
  text: string;
  language: LanguageCode;
  slowPace: boolean;
  simulateOffline: boolean;
  onStart?: (engineLabel: string) => void;
  onEnd?: () => void;
}): Promise<void> {
  stopActiveAudio();

  const { text, language, slowPace, simulateOffline, onStart, onEnd } = params;
  const spokenPrefix: Record<LanguageCode, string> = {
    en: 'General information only, not legal advice. ',
    es: 'Solo información general, no es asesoría legal. ',
    fr: 'Information générale uniquement, ceci n’est pas un avis juridique. ',
  };
  const fullScript = `${spokenPrefix[language]}${text}`;

  const isOffline =
    simulateOffline ||
    (typeof navigator !== 'undefined' && navigator.onLine === false);

  const ai = !isOffline ? getFirebaseAiInstance() : null;

  // Attempt Firebase AI Logic Gemini Native Audio TTS first when configured
  if (ai) {
    try {
      const ttsModel = getGenerativeModel(ai, {
        model: 'gemini-3.1-flash-tts-preview',
        generationConfig: {
          responseModalities: [ResponseModality.AUDIO],
          speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: {
                voiceName: 'Aoede',
              },
            },
          },
        },
      });

      const directorsPrompt = `Read the following tenant lease note aloud.
# Audio Profile
A warm, patient, reassuring tenant advocate.
# Director's Note
Style: Clear, empathetic, easy to follow. Pace: ${slowPace ? 'Slow, unhurried, with clear pauses between sentences for accessibility' : 'Natural, steady conversational pace'}. Language: ${LANGUAGE_NAMES[language]}.
# Transcript
${fullScript}`;

      const result = await ttsModel.generateContent(directorsPrompt);
      const parts = result.response.candidates?.[0]?.content?.parts || [];
      const audioPart = parts.find(
        (p) => 'inlineData' in p && p.inlineData?.data
      ) as { inlineData?: { data: string; mimeType?: string } } | undefined;

      if (audioPart?.inlineData?.data) {
        onStart?.('Gemini TTS · Firebase AI Logic');
        activeAudioStop = playPcmBase64(audioPart.inlineData.data, () => {
          activeAudioStop = null;
          onEnd?.();
        });
        return;
      }
    } catch {
      // Seamless fallback to local Web Speech API
    }
  }

  // Accessible local fallback via browser Web Speech API (works 100% offline!)
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    const utterance = new SpeechSynthesisUtterance(fullScript);
    utterance.lang =
      language === 'es' ? 'es-ES' : language === 'fr' ? 'fr-FR' : 'en-US';
    utterance.rate = slowPace ? 0.78 : 1.0;
    utterance.pitch = 1.0;
    utterance.onend = () => {
      activeAudioStop = null;
      onEnd?.();
    };
    utterance.onerror = () => {
      activeAudioStop = null;
      onEnd?.();
    };

    onStart?.(slowPace ? 'Device Voice · Slow (0.78x)' : 'Device Voice · Local');
    activeAudioStop = () => {
      window.speechSynthesis.cancel();
    };
    window.speechSynthesis.speak(utterance);
    return;
  }

  onEnd?.();
}
