import { registerAs } from '@nestjs/config';

/** Groq settings for voice entry. Without GROQ_API_KEY the voice endpoint answers 503. */
export const voiceConfig = registerAs('voice', () => ({
  groqApiKey: process.env.GROQ_API_KEY ?? '',
  groqBaseUrl: process.env.GROQ_BASE_URL ?? 'https://api.groq.com/openai/v1',
  /** Fast and cheap; good for English and English mixed with Tamil words. */
  sttModel: process.env.GROQ_STT_MODEL ?? 'whisper-large-v3-turbo',
  /** More accurate for full Tamil (or other non-English) speech. */
  sttModelAccurate: process.env.GROQ_STT_MODEL_ACCURATE ?? 'whisper-large-v3',
  /** Supports strict JSON schema output on Groq. */
  llmModel: process.env.GROQ_LLM_MODEL ?? 'openai/gpt-oss-20b',
  /** Requests per user: a short burst and a daily cap, to keep the Groq bill near zero. */
  perMinute: Number(process.env.VOICE_PER_MINUTE ?? 20),
  perDay: Number(process.env.VOICE_PER_DAY ?? 300),
}));
