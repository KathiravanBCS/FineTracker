import { api } from './api';
import { todayKey } from './dates';
import { expenseCategories, incomeCategories } from './money';
import { addWorkLog, checkIn, checkOut } from './office';
import type { AppMode, VoiceLanguage } from './prefs';
import { create } from './store';
import type { PaymentMethod, TaskPriority } from './types';

export type VoiceItemType = 'expense' | 'income' | 'task' | 'work_log' | 'check_in' | 'check_out';

export interface VoiceItem {
  type: VoiceItemType;
  title: string;
  /** Decimal string */
  amount: string | null;
  category: string | null;
  /** YYYY-MM-DD */
  date: string | null;
  /** HH:MM */
  time: string | null;
  priority: TaskPriority | null;
  workspace: AppMode;
  paymentMethod: PaymentMethod | null;
}

export interface VoiceResult {
  transcript: string;
  items: VoiceItem[];
}

/** Sends a recording (base64) or a typed sentence to the API, which asks Groq what it means. */
export function parseVoice(input: {
  audioBase64?: string;
  mimeType?: string;
  text?: string;
  mode: AppMode;
  language: VoiceLanguage;
}): Promise<VoiceResult> {
  let timeZone: string | undefined;
  try {
    timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  } catch {
    timeZone = undefined;
  }
  return api<VoiceResult>('/voice/parse', {
    method: 'POST',
    body: {
      ...input,
      today: todayKey(),
      timeZone,
      expenseCategories,
      incomeCategories,
    },
  });
}

/** Saves one reviewed item the same way the forms do, so it syncs like anything typed. */
export function saveVoiceItem(item: VoiceItem): void {
  const today = todayKey();
  switch (item.type) {
    case 'expense':
    case 'income':
      if (!item.amount) return;
      create('expenses', {
        kind: item.type === 'income' ? 'INCOME' : 'EXPENSE',
        amount: item.amount,
        currency: 'INR',
        category: item.category ?? 'Other',
        note: item.title || null,
        paymentMethod: item.paymentMethod,
        spentOn: item.date ?? today,
      });
      return;
    case 'task':
      create('tasks', {
        title: item.title,
        notes: null,
        status: 'TODO',
        priority: item.priority ?? 'MEDIUM',
        dueDate: item.date ?? today,
        dueTime: item.time,
        category: item.workspace === 'OFFICE' ? 'WORK' : null,
        workspace: item.workspace,
        completedAt: null,
      });
      return;
    case 'work_log':
      addWorkLog(item.title, 'VOICE', item.date ?? today);
      return;
    case 'check_in':
      checkIn(item.time);
      return;
    case 'check_out':
      checkOut(item.time);
  }
}

/** Reads a recorded file (file:// on phones, blob: on the web) as base64. */
export async function fileToBase64(uri: string): Promise<string> {
  const blob = await (await fetch(uri)).blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the recording'));
    reader.onloadend = () => {
      const result = String(reader.result ?? '');
      resolve(result.slice(result.indexOf(',') + 1));
    };
    reader.readAsDataURL(blob);
  });
}
