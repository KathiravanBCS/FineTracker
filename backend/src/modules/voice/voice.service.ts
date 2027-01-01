import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { voiceConfig } from '../../config/voice.config';
import {
  voiceItemTypes,
  type ParseVoiceDto,
  type VoiceItemDto,
  type VoiceResultDto,
} from './dto/voice.dto';

const defaultExpenseCategories = [
  'Food',
  'Groceries',
  'Transport',
  'Bills',
  'Shopping',
  'Health',
  'Family',
  'Rent',
  'Fun',
  'Other',
];
const defaultIncomeCategories = [
  'Salary',
  'Business',
  'Interest',
  'Gift',
  'Refund',
  'Other',
];
const paymentMethods = ['CASH', 'UPI', 'CARD', 'BANK', 'OTHER'];

const nullable = (schema: Record<string, unknown>) => ({
  anyOf: [schema, { type: 'null' }],
});

/** Strict JSON schema the model must answer in (every field required; optional ones are null). */
const itemsSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['items'],
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: [
          'type',
          'title',
          'amount',
          'category',
          'date',
          'time',
          'priority',
          'workspace',
          'paymentMethod',
        ],
        properties: {
          type: { type: 'string', enum: [...voiceItemTypes] },
          title: { type: 'string' },
          amount: nullable({ type: 'number' }),
          category: nullable({ type: 'string' }),
          date: nullable({ type: 'string' }),
          time: nullable({ type: 'string' }),
          priority: nullable({
            type: 'string',
            enum: ['LOW', 'MEDIUM', 'HIGH'],
          }),
          workspace: { type: 'string', enum: ['PERSONAL', 'OFFICE'] },
          paymentMethod: nullable({ type: 'string', enum: paymentMethods }),
        },
      },
    },
  },
};

const extensionFor = (mimeType: string) => {
  const sub = mimeType.split(';')[0].split('/')[1]?.toLowerCase() ?? 'm4a';
  const map: Record<string, string> = {
    'x-m4a': 'm4a',
    mp4: 'm4a',
    m4a: 'm4a',
    aac: 'm4a',
    mpeg: 'mp3',
    mp3: 'mp3',
    webm: 'webm',
    ogg: 'ogg',
    wav: 'wav',
    'x-wav': 'wav',
    '3gpp': 'm4a',
  };
  return map[sub] ?? 'm4a';
};

/**
 * Turns a spoken (or typed) sentence into entries the app can save: expenses, income, tasks, work
 * log lines and office check-in/out. Speech goes to Groq Whisper, the text to a Groq model that
 * must answer in a strict JSON schema. Nothing is saved here: the app shows the items for review.
 */
@Injectable()
export class VoiceService {
  private readonly logger = new Logger(VoiceService.name);
  private readonly usage = new Map<number, number[]>();

  constructor(
    @Inject(voiceConfig.KEY)
    private readonly config: ConfigType<typeof voiceConfig>,
  ) {}

  async parse(userId: number, dto: ParseVoiceDto): Promise<VoiceResultDto> {
    if (!this.config.groqApiKey) {
      throw new ServiceUnavailableException(
        'Voice is not set up yet: GROQ_API_KEY is missing on the server',
      );
    }
    this.checkLimit(userId);

    const transcript = dto.audioBase64
      ? await this.transcribe(dto)
      : (dto.text ?? '').trim();

    if (!transcript) {
      return { transcript: '', items: [] };
    }

    const items = await this.extract(transcript, dto);
    return { transcript, items };
  }

  private checkLimit(userId: number) {
    const now = Date.now();
    const recent = (this.usage.get(userId) ?? []).filter(
      (t) => now - t < 86_400_000,
    );
    const lastMinute = recent.filter((t) => now - t < 60_000).length;
    if (
      lastMinute >= this.config.perMinute ||
      recent.length >= this.config.perDay
    ) {
      throw new HttpException(
        'Too many voice requests. Try again in a minute.',
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }
    recent.push(now);
    this.usage.set(userId, recent);
  }

  private async transcribe(dto: ParseVoiceDto): Promise<string> {
    const audio = Buffer.from(dto.audioBase64 ?? '', 'base64');
    if (audio.length < 1000) {
      throw new BadRequestException('The recording is empty or too short');
    }
    const mimeType = dto.mimeType ?? 'audio/m4a';
    const form = new FormData();
    form.append(
      'file',
      new Blob([audio], { type: mimeType }),
      `speech.${extensionFor(mimeType)}`,
    );
    form.append(
      'model',
      dto.language === 'ta'
        ? this.config.sttModelAccurate
        : this.config.sttModel,
    );
    form.append('response_format', 'json');
    form.append('temperature', '0');
    if (dto.language === 'ta' || dto.language === 'en')
      form.append('language', dto.language);
    // Helps Whisper spell money and everyday words the way the app expects.
    form.append(
      'prompt',
      'Rupees, UPI, EMI, expense, income, salary, task, remind me, check in, check out, work log.',
    );

    const body = await this.groq<{ text?: string }>(
      '/audio/transcriptions',
      form,
    );
    return (body.text ?? '').trim();
  }

  private async extract(
    transcript: string,
    dto: ParseVoiceDto,
  ): Promise<VoiceItemDto[]> {
    const expenseCategories = dto.expenseCategories?.length
      ? dto.expenseCategories
      : defaultExpenseCategories;
    const incomeCategories = dto.incomeCategories?.length
      ? dto.incomeCategories
      : defaultIncomeCategories;
    const mode = dto.mode ?? 'PERSONAL';
    const weekday = new Date(`${dto.today}T12:00:00Z`).toLocaleDateString(
      'en-US',
      { weekday: 'long', timeZone: 'UTC' },
    );

    const system = [
      'You turn what a user said into entries for a personal finance and planner app in India.',
      'The user may speak English, Tamil or a mix. Amounts are Indian rupees unless said otherwise.',
      `Today is ${weekday}, ${dto.today}${dto.timeZone ? ` (${dto.timeZone})` : ''}. The app is in ${mode} mode.`,
      'Item types:',
      '- expense: money spent or paid. amount required. category must be one of: ' +
        expenseCategories.join(', ') +
        '.',
      '- income: money received (salary, refund, interest). amount required. category must be one of: ' +
        incomeCategories.join(', ') +
        '.',
      '- task: something to do later or a reminder. title is the action in a few words. date and time only if said.',
      '- work_log: something already done at work ("I finished the report", "log that I fixed the bug"). title is what was done.',
      '- check_in / check_out: the user arrives at or leaves the office. title "Check in" or "Check out". time only if said.',
      'Rules:',
      '- One item per separate thing said. Return an empty list if nothing fits.',
      '- title: short, clear, in English, capitalised, no amount in it (e.g. "Lunch", "Call the electrician").',
      '- date: YYYY-MM-DD, resolve words like today, tomorrow, next Monday, on the 5th from today. null if not said (for expense/income it means today).',
      '- time: 24-hour HH:MM, or null.',
      '- priority: HIGH if urgent or important, LOW if "some time", else null.',
      `- workspace: OFFICE for office/work things, PERSONAL for personal things; if unclear use ${mode}. Expenses and income are always PERSONAL.`,
      '- paymentMethod: CASH, UPI (GPay, PhonePe, Paytm), CARD, BANK, or null if not said.',
      '- amount: a plain number, e.g. 250 or 45000 (convert words like "2 thousand" or "1.5 lakh").',
    ].join('\n');

    const body = await this.groq<{
      choices?: { message?: { content?: string } }[];
    }>(
      '/chat/completions',
      JSON.stringify({
        model: this.config.llmModel,
        temperature: 0,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: transcript },
        ],
        response_format: {
          type: 'json_schema',
          json_schema: { name: 'entries', strict: true, schema: itemsSchema },
        },
      }),
    );

    let parsed: { items?: unknown[] };
    try {
      parsed = JSON.parse(body.choices?.[0]?.message?.content ?? '{}') as {
        items?: unknown[];
      };
    } catch {
      this.logger.warn('Voice model returned invalid JSON');
      return [];
    }

    return (parsed.items ?? [])
      .map((raw) =>
        this.clean(
          raw as Record<string, unknown>,
          dto,
          expenseCategories,
          incomeCategories,
        ),
      )
      .filter((item): item is VoiceItemDto => item !== null)
      .slice(0, 10);
  }

  /** Never trust the model blindly: fix or drop anything the app could not save. */
  private clean(
    raw: Record<string, unknown>,
    dto: ParseVoiceDto,
    expenseCategories: string[],
    incomeCategories: string[],
  ): VoiceItemDto | null {
    const type = raw.type as VoiceItemDto['type'];
    if (!voiceItemTypes.includes(type)) return null;

    const str = (v: unknown) =>
      typeof v === 'string' && v.trim() ? v.trim() : null;
    const money = type === 'expense' || type === 'income';

    let amount: string | null = null;
    if (
      typeof raw.amount === 'number' &&
      Number.isFinite(raw.amount) &&
      raw.amount > 0 &&
      raw.amount < 1e12
    ) {
      amount = raw.amount.toFixed(2);
    }
    if (money && !amount) return null;

    const date = str(raw.date);
    const time = str(raw.time);
    const pick = (value: string | null, list: string[]) =>
      list.find((c) => c.toLowerCase() === value?.toLowerCase()) ??
      (list.includes('Other') ? 'Other' : list[0]);

    const title = (
      str(raw.title) ??
      (type === 'check_in'
        ? 'Check in'
        : type === 'check_out'
          ? 'Check out'
          : '')
    ).slice(0, 200);
    if (!title && !money) return null;

    return {
      type,
      title:
        title ||
        pick(
          str(raw.category),
          type === 'income' ? incomeCategories : expenseCategories,
        ),
      amount: money ? amount : null,
      category:
        type === 'expense'
          ? pick(str(raw.category), expenseCategories)
          : type === 'income'
            ? pick(str(raw.category), incomeCategories)
            : null,
      date:
        date && /^\d{4}-\d{2}-\d{2}$/.test(date)
          ? date
          : money
            ? dto.today
            : null,
      time: time && /^([01]\d|2[0-3]):[0-5]\d$/.test(time) ? time : null,
      priority: ['LOW', 'MEDIUM', 'HIGH'].includes(raw.priority as string)
        ? (raw.priority as VoiceItemDto['priority'])
        : null,
      workspace: money
        ? 'PERSONAL'
        : raw.workspace === 'OFFICE'
          ? 'OFFICE'
          : raw.workspace === 'PERSONAL'
            ? 'PERSONAL'
            : (dto.mode ?? 'PERSONAL'),
      paymentMethod:
        money && paymentMethods.includes(raw.paymentMethod as string)
          ? (raw.paymentMethod as string)
          : null,
    };
  }

  private async groq<T>(path: string, body: FormData | string): Promise<T> {
    let response: Response;
    try {
      response = await fetch(`${this.config.groqBaseUrl}${path}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.config.groqApiKey}`,
          ...(typeof body === 'string'
            ? { 'Content-Type': 'application/json' }
            : {}),
        },
        body,
        signal: AbortSignal.timeout(30_000),
      });
    } catch (error) {
      this.logger.warn(`Groq request failed: ${(error as Error).message}`);
      throw new ServiceUnavailableException(
        'The voice service did not answer. Try again.',
      );
    }

    if (!response.ok) {
      const text = await response.text().catch(() => '');
      this.logger.warn(
        `Groq ${path} answered ${response.status}: ${text.slice(0, 300)}`,
      );
      if (response.status === 429) {
        throw new HttpException(
          'The voice service is busy. Try again in a minute.',
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
      if (response.status === 400 && path.startsWith('/audio')) {
        throw new BadRequestException(
          'Could not understand the recording. Try again.',
        );
      }
      throw new ServiceUnavailableException(
        'The voice service failed. Try again.',
      );
    }
    return (await response.json()) as T;
  }
}
