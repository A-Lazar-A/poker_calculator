import type { BlindTemplate, PokerSession } from '../types';

const CURRENT_SESSION_KEY = 'poker-calculator-current-session';
const SAVED_SESSIONS_KEY = 'poker-calculator-saved-sessions';
const BLIND_TEMPLATES_KEY = 'poker-calculator-blind-templates';

export function loadCurrentSession(): PokerSession | null {
  return readJson<PokerSession>(CURRENT_SESSION_KEY);
}

export function saveCurrentSession(session: PokerSession): void {
  localStorage.setItem(CURRENT_SESSION_KEY, JSON.stringify(session));
}

export function loadSavedSessions(): PokerSession[] {
  return readJson<PokerSession[]>(SAVED_SESSIONS_KEY) ?? [];
}

export function saveSession(session: PokerSession): PokerSession[] {
  const sessions = loadSavedSessions();
  const next = [session, ...sessions.filter((item) => item.id !== session.id)];
  localStorage.setItem(SAVED_SESSIONS_KEY, JSON.stringify(next));
  return next;
}

export function deleteSession(sessionId: string): PokerSession[] {
  const next = loadSavedSessions().filter((session) => session.id !== sessionId);
  localStorage.setItem(SAVED_SESSIONS_KEY, JSON.stringify(next));
  return next;
}

export function clearCurrentSession(): void {
  localStorage.removeItem(CURRENT_SESSION_KEY);
}

export function loadBlindTemplates(): BlindTemplate[] {
  return readJson<BlindTemplate[]>(BLIND_TEMPLATES_KEY) ?? [];
}

export function saveBlindTemplate(template: BlindTemplate): BlindTemplate[] {
  const templates = loadBlindTemplates();
  const next = [template, ...templates.filter((item) => item.id !== template.id)];
  localStorage.setItem(BLIND_TEMPLATES_KEY, JSON.stringify(next));
  return next;
}

export function deleteBlindTemplate(templateId: string): BlindTemplate[] {
  const next = loadBlindTemplates().filter((template) => template.id !== templateId);
  localStorage.setItem(BLIND_TEMPLATES_KEY, JSON.stringify(next));
  return next;
}

function readJson<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : null;
  } catch {
    return null;
  }
}
