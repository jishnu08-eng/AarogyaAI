import 'dotenv/config';
import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { createServer as createViteServer } from 'vite';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

// Shared Gemini SDK client (server-side only)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'MY_GEMINI_API_KEY');
}

// Lightweight in-memory rate limiter for AI endpoints
const rateBucket = new Map<string, { count: number; resetAt: number }>();
function rateLimit(maxRequests = 40, windowMs = 60_000): express.RequestHandler {
  return (req, res, next) => {
    const ip = req.ip || 'local';
    const now = Date.now();
    const entry = rateBucket.get(ip);
    if (!entry || now > entry.resetAt) {
      rateBucket.set(ip, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (entry.count >= maxRequests) {
      return res.status(429).json({ error: 'RATE_LIMITED', message: 'Too many requests. Please wait a moment and try again.' });
    }
    entry.count += 1;
    return next();
  };
}

async function extractPdfText(base64Data: string): Promise<string> {
  try {
    const buffer = Buffer.from(base64Data, 'base64');
    // Import internal parser to avoid pdf-parse index.js test file side effect
    const pdfModule = await import('pdf-parse/lib/pdf-parse.js');
    const pdfParse = (pdfModule.default ?? pdfModule) as (buf: Buffer) => Promise<{ text?: string }>;
    const parsed = await pdfParse(buffer);
    return (parsed.text || '').trim();
  } catch {
    return '';
  }
}

function handleGeminiError(res: express.Response, err: unknown) {
  const msg = err instanceof Error ? err.message : 'AI service request failed.';
  if (msg.includes('API_KEY_INVALID') || msg.includes('PERMISSION_DENIED') || msg.includes('403')) {
    return res.status(403).json({
      error: 'GEMINI_AUTH_ERROR',
      message: 'The configured Gemini API key was rejected. Please verify GEMINI_API_KEY in Settings > Secrets.',
    });
  }
  if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
    return res.status(429).json({
      error: 'GEMINI_QUOTA',
      message: 'Gemini API quota reached. Please retry shortly or check your API tier.',
    });
  }
  return res.status(502).json({
    error: 'GEMINI_UPSTREAM_ERROR',
    message: 'Unable to complete AI analysis right now. Please try again.',
  });
}

const EMERGENCY_PATTERNS = [
  /chest\s*pain/i,
  /pressure\s*(in|on)\s*chest/i,
  /shortness\s*of\s*breath/i,
  /difficulty\s*breathing/i,
  /can'?t\s*breathe/i,
  /severe\s*bleeding/i,
  /unconscious/i,
  /fainting|passed\s*out/i,
  /slurred\s*speech/i,
  /face\s*drooping/i,
  /one[\s-]*sided\s*weakness/i,
  /anaphylaxis|swelling\s*of\s*(throat|tongue|lips)/i,
  /suicid|self[\s-]*harm/i,
  /seizure/i,
];

function detectEmergencySymptoms(text: string): boolean {
  return EMERGENCY_PATTERNS.some((re) => re.test(text));
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '16mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, geminiConfigured: isGeminiConfigured() });
  });

  // 1. Medical Report Analysis (PDF / JPG / JPEG / PNG)
  app.post('/api/ai/analyze-report', rateLimit(25, 60_000), async (req, res) => {
    const { fileName, mimeType, base64Data, reportCategoryHint } = req.body ?? {};
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png'];
    if (
      typeof fileName !== 'string' ||
      typeof mimeType !== 'string' ||
      typeof base64Data !== 'string' ||
      !allowedTypes.includes(mimeType.toLowerCase()) ||
      base64Data.length === 0 ||
      base64Data.length > 15_000_000
    ) {
      return res.status(400).json({
        error: 'INVALID_INPUT',
        message: 'Please upload a valid PDF, JPG, JPEG, or PNG file under 10 MB.',
      });
    }

    let extractedPdfText = '';
    if (mimeType.toLowerCase() === 'application/pdf') {
      extractedPdfText = await extractPdfText(base64Data);
    }

    if (!isGeminiConfigured()) {
      return res.status(503).json({
        error: 'GEMINI_NOT_CONFIGURED',
        message: 'GEMINI_API_KEY is not configured in Settings > Secrets. Live AI report analysis is unavailable; use Judge Demo reports or configure GEMINI_API_KEY.',
        extractedTextPreview: extractedPdfText ? extractedPdfText.slice(0, 1200) : undefined,
      });
    }

    try {
      const promptText = [
        `Analyze this medical report (${fileName}). Category hint: ${reportCategoryHint || 'Auto-detect'}.`,
        extractedPdfText ? `Extracted document text:\n${extractedPdfText.slice(0, 18000)}` : 'Extract information directly from the attached document/image.',
        'Strict rules:',
        '1. Use ONLY reference ranges explicitly printed in the uploaded report. If a range is missing, set referenceRange to "Not provided in report" and status to "not_specified". NEVER invent reference ranges.',
        '2. Never interpret an abnormal result as a confirmed diagnosis. Explain possibilities gently in plain language.',
        '3. Provide practical questions the user can ask their doctor.',
      ].join('\n\n');

      const inputBlocks: Array<Record<string, unknown>> = [];
      if (mimeType.toLowerCase() === 'application/pdf') {
        inputBlocks.push({
          type: 'document',
          mime_type: 'application/pdf',
          data: base64Data,
        });
      } else {
        inputBlocks.push({
          type: 'image',
          mime_type: mimeType === 'image/jpg' ? 'image/jpeg' : mimeType,
          data: base64Data,
        });
      }
      inputBlocks.push({ type: 'text', text: promptText });

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction:
          'You are a careful healthcare literacy assistant. Extract lab biomarkers accurately without fabricating missing ranges or diagnosing diseases. Always remind the user that this output is informational only.',
        input: inputBlocks as never,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              reportName: { type: 'string' },
              reportType: { type: 'string' },
              reportDate: { type: 'string' },
              aiSummary: { type: 'string' },
              importantFindings: { type: 'string' },
              terminologyNotes: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    term: { type: 'string' },
                    plainExplanation: { type: 'string' },
                  },
                  required: ['term', 'plainExplanation'],
                },
              },
              biomarkers: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    testName: { type: 'string' },
                    measuredValue: { type: 'string' },
                    numericValue: { type: 'number' },
                    unit: { type: 'string' },
                    referenceRange: { type: 'string' },
                    status: { type: 'string', enum: ['below', 'within', 'above', 'not_specified'] },
                    simpleExplanation: { type: 'string' },
                    possibleSignificance: { type: 'string' },
                    doctorQuestions: { type: 'array', items: { type: 'string' } },
                  },
                  required: [
                    'testName',
                    'measuredValue',
                    'unit',
                    'referenceRange',
                    'status',
                    'simpleExplanation',
                    'possibleSignificance',
                    'doctorQuestions',
                  ],
                },
              },
            },
            required: ['reportName', 'reportType', 'reportDate', 'aiSummary', 'importantFindings', 'biomarkers'],
          },
        },
      });

      const parsed = JSON.parse(interaction.output_text || '{}');
      return res.json({
        ...parsed,
        extractedTextPreview: extractedPdfText ? extractedPdfText.slice(0, 600) : undefined,
      });
    } catch (err) {
      return handleGeminiError(res, err);
    }
  });

  // 2. Experimental X-Ray Image Analysis
  app.post('/api/ai/analyze-xray', rateLimit(20, 60_000), async (req, res) => {
    const { mimeType, base64Data, selectedRegionHint, selectedSideHint, roiNote, userNotes } = req.body ?? {};
    if (
      typeof mimeType !== 'string' ||
      typeof base64Data !== 'string' ||
      !['image/jpeg', 'image/jpg', 'image/png'].includes(mimeType.toLowerCase()) ||
      base64Data.length === 0 ||
      base64Data.length > 15_000_000
    ) {
      return res.status(400).json({
        error: 'INVALID_INPUT',
        message: 'Please provide a valid JPG or PNG radiograph image.',
      });
    }

    if (!isGeminiConfigured()) {
      return res.status(503).json({
        error: 'GEMINI_NOT_CONFIGURED',
        message: 'GEMINI_API_KEY is not configured. Switch to Demo Mode to explore sample X-rays, or configure GEMINI_API_KEY in Settings > Secrets for Experimental AI Mode.',
      });
    }

    const safeNotes = typeof userNotes === 'string' ? userNotes.trim().slice(0, 400) : '';

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction:
          'You provide experimental, non-diagnostic image observations in simple, calm, everyday language for patient education. You are NOT a validated radiology diagnostic tool. Never invent abnormalities, never claim an image is definitively normal if it cannot be reliably assessed, and never invent injury percentages, fracture probabilities, or severity scores. Always explain uncertainty clearly and recommend review by a qualified radiologist or doctor. Only provide non-zero highlightBox coordinates when a specific area on the image is clearly visible and relevant to discuss; otherwise return width=0 and height=0.',
        input: [
          {
            type: 'image',
            mime_type: mimeType === 'image/jpg' ? 'image/jpeg' : mimeType,
            data: base64Data,
          },
          {
            type: 'text',
            text: `Examine this uploaded X-ray image. User hint: region="${selectedRegionHint || 'Unknown'}", side="${selectedSideHint || 'Unknown'}", ROI note="${roiNote || 'Full image'}", user notes="${safeNotes || 'None'}". Identify: likely body region, visible anatomical structures, image quality and limitations, possible visible observations in plain language, a simple plain-language explanation of what this means for a non-medical reader, approximate location to review, optional highlightBox (x, y, width, height as 0-100 percentages; use width=0 and height=0 if localization is uncertain), and uncertainty. For severity, output: "Severity cannot be reliably determined from this image. Please consult a qualified radiologist or doctor."`,
          },
        ],
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              likelyBodyRegion: { type: 'string' },
              suggestedRegionId: { type: 'string' },
              suggestedSide: { type: 'string', enum: ['left', 'right', 'center', 'bilateral'] },
              visibleStructures: { type: 'array', items: { type: 'string' } },
              imageQualityAndLimitations: { type: 'string' },
              potentialObservations: { type: 'string' },
              plainExplanation: { type: 'string' },
              approximateLocation: { type: 'string' },
              highlightBox: {
                type: 'object',
                properties: {
                  x: { type: 'number' },
                  y: { type: 'number' },
                  width: { type: 'number' },
                  height: { type: 'number' },
                },
                required: ['x', 'y', 'width', 'height'],
              },
              uncertaintyExplanation: { type: 'string' },
              severityStatement: { type: 'string' },
              radiologistRecommendation: { type: 'string' },
            },
            required: [
              'likelyBodyRegion',
              'suggestedRegionId',
              'suggestedSide',
              'visibleStructures',
              'imageQualityAndLimitations',
              'potentialObservations',
              'plainExplanation',
              'approximateLocation',
              'uncertaintyExplanation',
              'severityStatement',
              'radiologistRecommendation',
            ],
          },
        },
      });

      const parsed = JSON.parse(interaction.output_text || '{}');
      const box = parsed.highlightBox;
      const validBox =
        box &&
        typeof box.x === 'number' &&
        typeof box.y === 'number' &&
        typeof box.width === 'number' &&
        typeof box.height === 'number' &&
        box.width >= 4 &&
        box.height >= 4 &&
        box.x >= 0 &&
        box.y >= 0 &&
        box.x + box.width <= 100 &&
        box.y + box.height <= 100
          ? { x: Math.round(box.x), y: Math.round(box.y), width: Math.round(box.width), height: Math.round(box.height) }
          : null;

      return res.json({
        ...parsed,
        highlightBox: validBox,
        severityStatement:
          'Severity cannot be reliably determined from this image. Please consult a qualified radiologist or doctor.',
        experimentalLabel: 'EXPERIMENTAL & UNVALIDATED AI OBSERVATION — NOT A RADIOLOGICAL DIAGNOSIS',
      });
    } catch (err) {
      return handleGeminiError(res, err);
    }
  });

  // 3. Interactive Symptom Checker (7-step + 112 Emergency Triage)
  app.post('/api/ai/symptom-check', rateLimit(30, 60_000), async (req, res) => {
    const {
      symptoms,
      bodyRegion,
      duration,
      severity,
      frequency,
      additionalSymptoms,
      modifiers,
    } = req.body ?? {};

    if (typeof symptoms !== 'string' || symptoms.trim().length < 2) {
      return res.status(400).json({ error: 'INVALID_INPUT', message: 'Please describe the symptoms you are experiencing.' });
    }

    const combinedText = `${symptoms} ${additionalSymptoms || ''}`;
    const isEmergency = detectEmergencySymptoms(combinedText);

    if (isEmergency) {
      return res.json({
        emergencyFlagged: true,
        emergencyNumber: '112',
        symptomSummary: `Reported high-priority symptoms involving ${bodyRegion || 'unspecified region'}: ${symptoms.trim()}`,
        possibleExplanations: [
          'Some reported symptoms can occasionally reflect urgent medical conditions that require immediate in-person clinical evaluation.',
        ],
        warningSigns: [
          'Chest pain, pressure, or tightness',
          'Difficulty breathing or shortness of breath',
          'Sudden weakness, numbness, slurred speech, or fainting',
          'Severe uncontrolled bleeding or throat/tongue swelling',
        ],
        recommendedNextSteps: [
          'Seek immediate emergency medical care or go to the nearest hospital emergency department right away.',
          'In India, call 112 immediately for emergency medical assistance (or your local emergency number).',
          'Do not wait for automated AI guidance before contacting emergency services.',
        ],
        professionalEvaluationAdvisable: 'Immediate emergency medical evaluation is strongly recommended.',
        doctorQuestions: [
          'What urgent tests (such as ECG, blood work, or imaging) are needed right now?',
        ],
      });
    }

    if (!isGeminiConfigured()) {
      return res.status(503).json({
        error: 'GEMINI_NOT_CONFIGURED',
        message: 'GEMINI_API_KEY is not configured in Settings > Secrets. Emergency red-flag screening remains active, and full AI symptom guidance will unlock once GEMINI_API_KEY is set.',
      });
    }

    try {
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction:
          'You are a careful health information assistant. Provide structured, non-diagnostic informational guidance for symptoms. Never give a definitive diagnosis or prescribe medication. Always highlight relevant warning signs and recommend professional medical care when appropriate.',
        input: JSON.stringify({
          symptoms,
          bodyRegion,
          duration,
          severity,
          frequency,
          additionalSymptoms,
          modifiers,
        }),
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              emergencyFlagged: { type: 'boolean' },
              symptomSummary: { type: 'string' },
              possibleExplanations: { type: 'array', items: { type: 'string' } },
              warningSigns: { type: 'array', items: { type: 'string' } },
              recommendedNextSteps: { type: 'array', items: { type: 'string' } },
              professionalEvaluationAdvisable: { type: 'string' },
              doctorQuestions: { type: 'array', items: { type: 'string' } },
            },
            required: [
              'emergencyFlagged',
              'symptomSummary',
              'possibleExplanations',
              'warningSigns',
              'recommendedNextSteps',
              'professionalEvaluationAdvisable',
              'doctorQuestions',
            ],
          },
        },
      });

      const parsed = JSON.parse(interaction.output_text || '{}');
      return res.json({
        ...parsed,
        emergencyNumber: '112',
      });
    } catch (err) {
      return handleGeminiError(res, err);
    }
  });

  // 4. Conversational AI Health Assistant with Gemini Google Search Grounding
  app.post('/api/ai/assistant', rateLimit(35, 60_000), async (req, res) => {
    const { message, history, includePersonalContext, deidentifiedContext, enableWebResearch } = req.body ?? {};
    if (typeof message !== 'string' || message.trim().length === 0 || message.length > 4000) {
      return res.status(400).json({ error: 'INVALID_INPUT', message: 'Please enter a valid question.' });
    }

    if (detectEmergencySymptoms(message)) {
      return res.json({
        reply:
          '**Immediate Safety Notice:** Your message mentions symptoms that may require urgent medical attention. Please call **112** (India emergency number) or your local emergency services, or visit the nearest emergency department immediately rather than waiting for an automated response.',
        citations: [],
        usedPersonalContext: false,
        groundedSearchUsed: false,
        emergencyFlagged: true,
      });
    }

    if (!isGeminiConfigured()) {
      return res.status(503).json({
        error: 'GEMINI_NOT_CONFIGURED',
        message: 'GEMINI_API_KEY is not configured in Settings > Secrets. Please configure GEMINI_API_KEY to chat with the live AI assistant.',
      });
    }

    try {
      const priorHistory = Array.isArray(history)
        ? history.slice(-8).map((m: { role?: string; message?: string }) => `${m.role === 'assistant' ? 'Assistant' : 'User'}: ${String(m.message || '').slice(0, 1000)}`).join('\n')
        : '';

      const contextBlock =
        includePersonalContext && deidentifiedContext
          ? `\n\n[Consented Personal Health Summary — De-identified]:\n${JSON.stringify(deidentifiedContext).slice(0, 3000)}`
          : '';

      const fullPrompt = [
        priorHistory ? `Recent conversation:\n${priorHistory}` : '',
        contextBlock,
        `Current user question: ${message.trim()}`,
      ]
        .filter(Boolean)
        .join('\n\n');

      const useSearch = enableWebResearch !== false;
      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction:
          'You are AarogyaAI, an educational healthcare literacy assistant. Clearly distinguish general medical information from observations related to the user\'s consented personal records. Never provide definitive diagnoses, prescribe medications, or advise stopping prescribed treatment. When web search is used, prioritize credible institutions (WHO, NHS, CDC, MedlinePlus, PubMed, government health departments), explain uncertainty where evidence varies, and never transmit personal identifiers in search queries.',
        input: fullPrompt,
        tools: useSearch ? [{ type: 'google_search' }] : undefined,
        store: false,
      });

      const citationsMap = new Map<string, { url: string; title: string }>();
      for (const step of interaction.steps ?? []) {
        if (step.type === 'model_output') {
          for (const block of step.content ?? []) {
            if (block.type === 'text') {
              for (const ann of block.annotations ?? []) {
                if (ann.type === 'url_citation' && ann.url && !citationsMap.has(ann.url)) {
                  citationsMap.set(ann.url, {
                    url: ann.url,
                    title: ann.title || ann.url,
                  });
                }
              }
            }
          }
        }
      }

      return res.json({
        reply: interaction.output_text || 'I could not generate a response for that question.',
        citations: Array.from(citationsMap.values()),
        usedPersonalContext: Boolean(includePersonalContext && deidentifiedContext),
        groundedSearchUsed: useSearch,
        emergencyFlagged: false,
      });
    } catch (err) {
      return handleGeminiError(res, err);
    }
  });

  // 5. Medicine Scanner & Prescription Reader (Advanced Modules)
  app.post('/api/ai/medicine-scan', rateLimit(25, 60_000), async (req, res) => {
    const { mode, medicineName, mimeType, base64Data } = req.body ?? {};
    if (!['medicine', 'prescription'].includes(mode)) {
      return res.status(400).json({ error: 'INVALID_INPUT', message: 'Invalid scan mode.' });
    }
    if (!isGeminiConfigured()) {
      return res.status(503).json({
        error: 'GEMINI_NOT_CONFIGURED',
        message: 'GEMINI_API_KEY is not configured in Settings > Secrets.',
      });
    }

    try {
      const blocks: Array<Record<string, unknown>> = [];
      if (mimeType && base64Data && typeof base64Data === 'string') {
        if (mimeType === 'application/pdf') {
          blocks.push({ type: 'document', mime_type: 'application/pdf', data: base64Data });
        } else {
          blocks.push({
            type: 'image',
            mime_type: mimeType === 'image/jpg' ? 'image/jpeg' : mimeType,
            data: base64Data,
          });
        }
      }

      if (mode === 'medicine') {
        blocks.push({
          type: 'text',
          text: `Provide general educational medicine information for: "${medicineName || 'medicine shown in attached image'}". Do NOT prescribe or recommend dosage changes.`,
        });
        const interaction = await ai.interactions.create({
          model: 'gemini-4-hydrogen',
          system_instruction:
            'Provide neutral, educational medicine information. Never prescribe medication, never recommend starting/stopping medication, and never suggest dosage changes.',
          input: blocks as never,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                medicineName: { type: 'string' },
                commonUses: { type: 'string' },
                formulationInfo: { type: 'string' },
                commonWarnings: { type: 'array', items: { type: 'string' } },
                generalPrecautions: { type: 'array', items: { type: 'string' } },
              },
              required: ['medicineName', 'commonUses', 'formulationInfo', 'commonWarnings', 'generalPrecautions'],
            },
          },
        });
        return res.json(JSON.parse(interaction.output_text || '{}'));
      } else {
        blocks.push({
          type: 'text',
          text: 'Extract only clearly readable text from this prescription image/document. If any medicine name, strength, or schedule is blurry or handwritten unclearly, explicitly mark it as uncertain and NEVER guess illegible medicine names or dosages.',
        });
        const interaction = await ai.interactions.create({
          model: 'gemini-4-hydrogen',
          system_instruction:
            'You perform cautious OCR transcription on prescriptions. Never guess illegible handwriting. Flag every unclear item for pharmacist/doctor verification.',
          input: blocks as never,
          store: false,
          response_format: {
            type: 'text',
            mime_type: 'application/json',
            schema: {
              type: 'object',
              properties: {
                readableItems: {
                  type: 'array',
                  items: {
                    type: 'object',
                    properties: {
                      itemText: { type: 'string' },
                      confidence: { type: 'string', enum: ['clear', 'uncertain'] },
                      note: { type: 'string' },
                    },
                    required: ['itemText', 'confidence', 'note'],
                  },
                },
                generalNotes: { type: 'string' },
                uncertainFlagPresent: { type: 'boolean' },
              },
              required: ['readableItems', 'generalNotes', 'uncertainFlagPresent'],
            },
          },
        });
        return res.json(JSON.parse(interaction.output_text || '{}'));
      }
    } catch (err) {
      return handleGeminiError(res, err);
    }
  });

  // 6. Personalized Functional Medicine Roadmap Generator (Gemini Interactions API)
  app.post('/api/ai/functional-roadmap', rateLimit(15, 60_000), async (req, res) => {
    const {
      assessment,
      profileSummary,
      reportsSummary,
      symptomsSummary,
      observationsSummary,
      previousRoadmapSummary,
      changeReason,
    } = req.body ?? {};

    if (!assessment || typeof assessment !== 'object') {
      return res.status(400).json({
        error: 'INVALID_INPUT',
        message: 'Please complete the personalized health assessment before generating a roadmap.',
      });
    }

    if (!assessment.consentGiven) {
      return res.status(400).json({
        error: 'CONSENT_REQUIRED',
        message: 'Please confirm informed consent before generating a personalized functional health roadmap.',
      });
    }

    // Check if there is genuinely enough real user data to personalize
    const populatedSignals = [
      Boolean(String(assessment.healthGoals || '').trim()),
      Boolean(String(assessment.dietaryHabits || assessment.dietPreference || '').trim()),
      Boolean(String(assessment.sleepDuration || assessment.sleepQuality || '').trim()),
      Boolean(String(assessment.dailyActivity || assessment.exerciseRoutine || '').trim()),
      Boolean(String(assessment.stressLevel || '').trim()),
      Boolean(String(assessment.energyLevel || assessment.digestiveHealth || assessment.generalFatigue || assessment.otherSymptoms || '').trim()),
      Boolean(String(assessment.existingConditions || profileSummary?.existingConditions || '').trim()),
      Boolean(Array.isArray(reportsSummary) && reportsSummary.length > 0),
      Boolean(Array.isArray(symptomsSummary) && symptomsSummary.length > 0),
      Boolean(Array.isArray(observationsSummary) && observationsSummary.length > 0),
    ].filter(Boolean).length;

    if (populatedSignals < 3) {
      return res.status(422).json({
        error: 'INSUFFICIENT_DATA',
        message:
          'There is not enough personal health information yet to create a truly individualized roadmap. Please share at least your health goals along with lifestyle habits, sleep, activity, or symptoms.',
        missingFields: [
          !assessment.healthGoals && 'Health goals',
          !(assessment.dietaryHabits || assessment.dietPreference) && 'Dietary habits or preference',
          !(assessment.sleepDuration || assessment.sleepQuality) && 'Sleep duration and quality',
          !(assessment.dailyActivity || assessment.exerciseRoutine) && 'Physical activity / exercise routine',
          !assessment.stressLevel && 'Stress level',
          !(assessment.energyLevel || assessment.digestiveHealth || assessment.generalFatigue) && 'Energy or digestive concerns',
        ].filter(Boolean),
      });
    }

    if (!isGeminiConfigured()) {
      return res.status(503).json({
        error: 'GEMINI_NOT_CONFIGURED',
        message:
          'GEMINI_API_KEY is not configured in Settings > Secrets. Please configure GEMINI_API_KEY to generate a live personalized functional medicine roadmap.',
      });
    }

    try {
      const userContextPayload = {
        profileSummary: profileSummary || {},
        assessment,
        medicalReports: Array.isArray(reportsSummary) ? reportsSummary.slice(0, 8) : [],
        recentSymptoms: Array.isArray(symptomsSummary) ? symptomsSummary.slice(0, 10) : [],
        bodyObservations: Array.isArray(observationsSummary) ? observationsSummary.slice(0, 10) : [],
        previousRoadmapSummary: previousRoadmapSummary ? String(previousRoadmapSummary).slice(0, 1200) : undefined,
        updateReason: changeReason ? String(changeReason).slice(0, 500) : undefined,
      };

      const interaction = await ai.interactions.create({
        model: 'gemini-4-hydrogen',
        system_instruction: [
          'You are a careful, evidence-informed functional health literacy guide inside AarogyaAI.',
          'Generate an individualized 5-stage Functional Health Roadmap using ONLY the actual user data provided.',
          'STRICT SAFETY & ACCURACY RULES:',
          '1. NEVER invent medical history, family history, lab results, or symptoms that are not present in the provided JSON.',
          '2. Clearly distinguish DOCUMENTED FINDINGS (explicitly present in reports/history) from USER-REPORTED CONCERNS and POSSIBLE CONTRIBUTING FACTORS (educational possibilities, non-diagnostic).',
          '3. NEVER diagnose underlying diseases or claim that functional medicine recommendations are proven cures or treatments.',
          '4. NEVER prescribe supplements, medications, restrictive diets, or dosage changes, and NEVER advise stopping prescribed medicines.',
          '5. For domains where the user gave NO supporting data, set focusStatus to "insufficient_data" and state clearly that more information is needed rather than assuming a problem.',
          '6. Do NOT automatically recommend extensive lab testing. Only suggest discussing targeted evaluation with a qualified clinician when relevant to actual reported symptoms or documented report findings.',
          '7. Every stage title must match the 5-stage structure: Stage 1: Understand Your Health, Stage 2: Identify Areas of Focus, Stage 3: Personalized Lifestyle Roadmap, Stage 4: Professional Evaluation, Stage 5: Monitor and Track Progress.',
          '8. Include practical, realistic daily and weekly action plan tasks tailored to the user’s preferences, goals, and medical context.',
        ].join('\n'),
        input: `Create a personalized Functional Health Roadmap from this authenticated user context:\n${JSON.stringify(userContextPayload).slice(0, 20000)}`,
        store: false,
        response_format: {
          type: 'text',
          mime_type: 'application/json',
          schema: {
            type: 'object',
            properties: {
              roadmapTitle: { type: 'string' },
              roadmapSummary: { type: 'string' },
              changeSummary: { type: 'string' },
              disclaimer: { type: 'string' },
              focusDomains: { type: 'array', items: { type: 'string' } },
              stages: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    stageNumber: { type: 'integer' },
                    title: { type: 'string' },
                    explanation: { type: 'string' },
                    status: { type: 'string', enum: ['not_started', 'in_progress', 'completed', 'needs_review'] },
                    progressPercent: { type: 'integer' },
                    healthDomain: { type: 'string' },
                    keyActions: { type: 'array', items: { type: 'string' } },
                    supportingInfo: { type: 'string' },
                    documentedFindings: { type: 'array', items: { type: 'string' } },
                    possibleFactors: { type: 'array', items: { type: 'string' } },
                    missingInfo: { type: 'array', items: { type: 'string' } },
                    professionalQuestions: { type: 'array', items: { type: 'string' } },
                  },
                  required: [
                    'stageNumber',
                    'title',
                    'explanation',
                    'status',
                    'progressPercent',
                    'healthDomain',
                    'keyActions',
                    'supportingInfo',
                    'documentedFindings',
                    'possibleFactors',
                    'missingInfo',
                    'professionalQuestions',
                  ],
                },
              },
              lifestylePlan: {
                type: 'object',
                properties: {
                  nutrition: { type: 'array', items: { type: 'string' } },
                  physicalActivity: { type: 'array', items: { type: 'string' } },
                  sleep: { type: 'array', items: { type: 'string' } },
                  stressManagement: { type: 'array', items: { type: 'string' } },
                  dailyHabits: { type: 'array', items: { type: 'string' } },
                  hydration: { type: 'array', items: { type: 'string' } },
                  preventiveCare: { type: 'array', items: { type: 'string' } },
                },
                required: [
                  'nutrition',
                  'physicalActivity',
                  'sleep',
                  'stressManagement',
                  'dailyHabits',
                  'hydration',
                  'preventiveCare',
                ],
              },
              professionalEvalNotes: { type: 'array', items: { type: 'string' } },
              progressPlan: { type: 'array', items: { type: 'string' } },
              tasks: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    taskTitle: { type: 'string' },
                    taskDescription: { type: 'string' },
                    healthDomain: { type: 'string' },
                    schedule: { type: 'string', enum: ['daily', 'weekly'] },
                  },
                  required: ['taskTitle', 'taskDescription', 'healthDomain', 'schedule'],
                },
              },
              domains: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    domainName: {
                      type: 'string',
                      enum: [
                        'Gut and Digestive Health',
                        'Metabolic Health',
                        'Hormonal Health',
                        'Cardiovascular Health',
                        'Immune Health',
                        'Nutritional Health',
                        'Sleep and Recovery',
                        'Stress and Mental Well-being',
                        'Physical Activity and Musculoskeletal Health',
                        'Environmental and Lifestyle Factors',
                      ],
                    },
                    observations: { type: 'string' },
                    reportedConcerns: { type: 'array', items: { type: 'string' } },
                    reportFindings: { type: 'array', items: { type: 'string' } },
                    lifestyleFactors: { type: 'array', items: { type: 'string' } },
                    educationalOverview: { type: 'string' },
                    evidenceInformedConsiderations: { type: 'array', items: { type: 'string' } },
                    areasForAssessment: { type: 'array', items: { type: 'string' } },
                    doctorQuestions: { type: 'array', items: { type: 'string' } },
                    focusStatus: { type: 'string', enum: ['on_track', 'focus', 'needs_review', 'insufficient_data'] },
                  },
                  required: [
                    'domainName',
                    'observations',
                    'reportedConcerns',
                    'reportFindings',
                    'lifestyleFactors',
                    'educationalOverview',
                    'evidenceInformedConsiderations',
                    'areasForAssessment',
                    'doctorQuestions',
                    'focusStatus',
                  ],
                },
              },
            },
            required: [
              'roadmapTitle',
              'roadmapSummary',
              'disclaimer',
              'focusDomains',
              'stages',
              'lifestylePlan',
              'professionalEvalNotes',
              'progressPlan',
              'tasks',
              'domains',
            ],
          },
        },
      });

      const parsed = JSON.parse(interaction.output_text || '{}');
      return res.json(parsed);
    } catch (err) {
      return handleGeminiError(res, err);
    }
  });

  const httpServer = http.createServer(app);

  if (!isProd) {
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: !disableHmr,
        ws: disableHmr ? false : { server: httpServer },
      },
      appType: 'spa',
    });

    // In Vite 8, /@vite/client is still injected and connects to port 24678 even when
    // server.hmr and server.ws are false. Keep all exported client helpers (updateStyle,
    // removeStyle, createHotContext, etc.) intact, but skip the dead WebSocket connect.
    if (disableHmr) {
      app.get('/@vite/client', async (req, res, next) => {
        try {
          const transformed = await vite.transformRequest(req.originalUrl);
          if (!transformed) return next();
          const patchedCode = transformed.code.replace(
            'transport.connect(createHMRHandler(handleMessage));',
            '/* Vite WebSocket connection disabled when DISABLE_HMR=true */',
          );
          res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
          res.setHeader('Cache-Control', 'no-cache');
          return res.send(patchedCode);
        } catch (err) {
          return next(err);
        }
      });
    }

    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`AarogyaAI server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
