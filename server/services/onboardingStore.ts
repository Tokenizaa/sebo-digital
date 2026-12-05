import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  OnboardingAnswersMap,
  OnboardingAttachment,
  OnboardingOriginalSnapshot,
  OnboardingSessionPublic,
  OnboardingSessionSummary,
  OnboardingStatus,
} from '../../src/types/onboarding.ts';

interface StoredAttachment extends OnboardingAttachment {
  storedFilename: string;
}

interface StoredSession {
  id: string;
  shareToken: string;
  title: string;
  businessName: string;
  respondentName: string;
  respondentRole: string;
  respondentContact: string;
  respondentEmail: string;
  respondentPhone: string;
  status: OnboardingStatus;
  currentStepId: string;
  draftAnswers: OnboardingAnswersMap;
  attachments: StoredAttachment[];
  originalSubmission: OnboardingOriginalSnapshot | null;
  createdAt: string;
  updatedAt: string;
  submittedAt: string | null;
}

interface StoreFileShape {
  version: 1;
  sessions: StoredSession[];
}

const DATA_ROOT = path.resolve(process.cwd(), 'data', 'onboarding');
const STORE_FILE = path.join(DATA_ROOT, 'store.json');
export const UPLOADS_DIR = path.join(DATA_ROOT, 'uploads');

function ensureDirectories(): void {
  fs.mkdirSync(DATA_ROOT, { recursive: true });
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function readStore(): StoreFileShape {
  ensureDirectories();
  if (!fs.existsSync(STORE_FILE)) {
    return { version: 1, sessions: [] };
  }
  try {
    const raw = fs.readFileSync(STORE_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as StoreFileShape;
    if (!parsed || !Array.isArray(parsed.sessions)) {
      return { version: 1, sessions: [] };
    }
    return parsed;
  } catch {
    return { version: 1, sessions: [] };
  }
}

function writeStore(data: StoreFileShape): void {
  ensureDirectories();
  const tempFile = `${STORE_FILE}.${crypto.randomUUID()}.tmp`;
  fs.writeFileSync(tempFile, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tempFile, STORE_FILE);
}

function toPublicAttachment(att: StoredAttachment): OnboardingAttachment {
  return {
    id: att.id,
    sessionId: att.sessionId,
    stepId: att.stepId,
    originalName: att.originalName,
    mimeType: att.mimeType,
    sizeBytes: att.sizeBytes,
    note: att.note,
    uploadedAt: att.uploadedAt,
    lockedInOriginal: att.lockedInOriginal,
  };
}

function toPublicSession(session: StoredSession): OnboardingSessionPublic {
  return {
    id: session.id,
    shareToken: session.shareToken,
    title: session.title,
    businessName: session.businessName ?? '',
    respondentName: session.respondentName,
    respondentRole: session.respondentRole,
    respondentContact: session.respondentContact,
    respondentEmail: session.respondentEmail ?? '',
    respondentPhone: session.respondentPhone ?? session.respondentContact ?? '',
    status: session.status,
    currentStepId: session.currentStepId,
    draftAnswers: session.draftAnswers,
    attachments: session.attachments.map(toPublicAttachment),
    originalSubmission: session.originalSubmission,
    createdAt: session.createdAt,
    updatedAt: session.updatedAt,
    submittedAt: session.submittedAt,
  };
}

function countAnsweredFields(answers: OnboardingAnswersMap): number {
  let count = 0;
  for (const value of Object.values(answers)) {
    if (typeof value === 'string' && value.trim().length > 0) {
      count += 1;
    } else if (Array.isArray(value) && value.some((v) => typeof v === 'string' && v.trim().length > 0)) {
      count += 1;
    }
  }
  return count;
}

export function sanitizeAnswersMap(input: unknown): OnboardingAnswersMap {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return {};
  }
  const clean: OnboardingAnswersMap = {};
  for (const [key, rawValue] of Object.entries(input as Record<string, unknown>)) {
    if (!/^[a-z0-9_]{1,80}$/.test(key)) {
      continue;
    }
    if (typeof rawValue === 'string') {
      clean[key] = rawValue.slice(0, 12000);
    } else if (Array.isArray(rawValue)) {
      clean[key] = rawValue
        .filter((item): item is string => typeof item === 'string')
        .map((item) => item.slice(0, 300))
        .slice(0, 40);
    }
  }
  return clean;
}

export function createOnboardingSession(params: {
  title: string;
  businessName?: string;
  respondentName?: string;
  respondentRole?: string;
  respondentContact?: string;
  respondentEmail?: string;
  respondentPhone?: string;
}): OnboardingSessionPublic {
  const store = readStore();
  const now = new Date().toISOString();
  const session: StoredSession = {
    id: crypto.randomUUID(),
    shareToken: crypto.randomBytes(24).toString('base64url'),
    title: params.title.trim().slice(0, 160),
    businessName: (params.businessName ?? '').trim().slice(0, 180),
    respondentName: (params.respondentName ?? '').trim().slice(0, 160),
    respondentRole: (params.respondentRole ?? '').trim().slice(0, 120),
    respondentContact: (params.respondentContact ?? '').trim().slice(0, 160),
    respondentEmail: (params.respondentEmail ?? '').trim().slice(0, 180),
    respondentPhone: (params.respondentPhone ?? params.respondentContact ?? '').trim().slice(0, 40),
    status: 'em_andamento',
    currentStepId: 'aquisicao',
    draftAnswers: {},
    attachments: [],
    originalSubmission: null,
    createdAt: now,
    updatedAt: now,
    submittedAt: null,
  };

  store.sessions.unshift(session);
  writeStore(store);
  return toPublicSession(session);
}

export function listOnboardingSessions(): OnboardingSessionSummary[] {
  const store = readStore();
  return store.sessions
    .slice()
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
    .map((s) => ({
      id: s.id,
      shareToken: s.shareToken,
      title: s.title,
      businessName: s.businessName ?? '',
      respondentName: s.respondentName,
      respondentRole: s.respondentRole,
      respondentContact: s.respondentContact,
      respondentEmail: s.respondentEmail ?? '',
      respondentPhone: s.respondentPhone ?? s.respondentContact ?? '',
      status: s.status,
      currentStepId: s.currentStepId,
      answeredCount: countAnsweredFields(
        s.originalSubmission && s.status === 'concluido'
          ? s.originalSubmission.answers
          : s.draftAnswers,
      ),
      attachmentCount: s.attachments.length,
      hasOriginalSnapshot: s.originalSubmission !== null,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt,
      submittedAt: s.submittedAt,
    }));
}

export function getSessionById(id: string): OnboardingSessionPublic | null {
  const store = readStore();
  const found = store.sessions.find((s) => s.id === id);
  return found ? toPublicSession(found) : null;
}

export function getSessionByToken(token: string): OnboardingSessionPublic | null {
  const store = readStore();
  const found = store.sessions.find((s) => s.shareToken === token);
  return found ? toPublicSession(found) : null;
}

export function updateDraftByToken(
  token: string,
  payload: {
    businessName?: string;
    respondentName?: string;
    respondentRole?: string;
    respondentContact?: string;
    respondentEmail?: string;
    respondentPhone?: string;
    currentStepId?: string;
    draftAnswers?: OnboardingAnswersMap;
  },
): { session?: OnboardingSessionPublic; error?: string; status?: number } {
  const store = readStore();
  const session = store.sessions.find((s) => s.shareToken === token);
  if (!session) {
    return { error: 'Link de onboarding não encontrado.', status: 404 };
  }
  if (session.status === 'concluido') {
    return {
      error: 'Este onboarding já foi concluído e enviado. As respostas originais estão preservadas.',
      status: 409,
    };
  }

  if (typeof payload.businessName === 'string') session.businessName = payload.businessName.trim().slice(0, 180);
  if (typeof payload.respondentEmail === 'string') session.respondentEmail = payload.respondentEmail.trim().slice(0, 180);
  if (typeof payload.respondentPhone === 'string') session.respondentPhone = payload.respondentPhone.trim().slice(0, 40);
  if (typeof payload.respondentName === 'string') {
    session.respondentName = payload.respondentName.trim().slice(0, 160);
  }
  if (typeof payload.respondentRole === 'string') {
    session.respondentRole = payload.respondentRole.trim().slice(0, 120);
  }
  if (typeof payload.respondentContact === 'string') {
    session.respondentContact = payload.respondentContact.trim().slice(0, 160);
  }
  if (typeof payload.currentStepId === 'string' && /^[a-z0-9_-]{1,50}$/.test(payload.currentStepId)) {
    session.currentStepId = payload.currentStepId;
  }
  if (payload.draftAnswers) {
    session.draftAnswers = {
      ...session.draftAnswers,
      ...sanitizeAnswersMap(payload.draftAnswers),
    };
  }

  session.updatedAt = new Date().toISOString();
  writeStore(store);
  return { session: toPublicSession(session) };
}

export function submitSessionByToken(
  token: string,
  payload?: {
    businessName?: string;
    respondentName?: string;
    respondentRole?: string;
    respondentContact?: string;
    respondentEmail?: string;
    respondentPhone?: string;
    draftAnswers?: OnboardingAnswersMap;
  },
): { session?: OnboardingSessionPublic; error?: string; status?: number } {
  const store = readStore();
  const session = store.sessions.find((s) => s.shareToken === token);
  if (!session) {
    return { error: 'Link de onboarding não encontrado.', status: 404 };
  }
  if (session.status === 'concluido') {
    return { session: toPublicSession(session) };
  }

  if (payload?.businessName !== undefined) session.businessName = payload.businessName.trim().slice(0, 180);
  if (payload?.respondentEmail !== undefined) session.respondentEmail = payload.respondentEmail.trim().slice(0, 180);
  if (payload?.respondentPhone !== undefined) session.respondentPhone = payload.respondentPhone.trim().slice(0, 40);
  if (payload?.respondentName !== undefined) {
    session.respondentName = payload.respondentName.trim().slice(0, 160);
  }
  if (payload?.respondentRole !== undefined) {
    session.respondentRole = payload.respondentRole.trim().slice(0, 120);
  }
  if (payload?.respondentContact !== undefined) {
    session.respondentContact = payload.respondentContact.trim().slice(0, 160);
  }
  if (payload?.draftAnswers) {
    session.draftAnswers = {
      ...session.draftAnswers,
      ...sanitizeAnswersMap(payload.draftAnswers),
    };
  }

  const now = new Date().toISOString();
  session.status = 'concluido';
  session.submittedAt = now;
  session.updatedAt = now;

  // Preserva imutavelmente o primeiro envio original (nunca sobrescreve após criado)
  if (!session.originalSubmission) {
    for (const att of session.attachments) {
      att.lockedInOriginal = true;
    }
    session.originalSubmission = {
      submittedAt: now,
      businessName: session.businessName,
      respondentName: session.respondentName,
      respondentRole: session.respondentRole,
      respondentContact: session.respondentContact,
      respondentEmail: session.respondentEmail,
      respondentPhone: session.respondentPhone,
      answers: JSON.parse(JSON.stringify(session.draftAnswers)) as OnboardingAnswersMap,
      attachments: session.attachments.map((att) => toPublicAttachment({ ...att })),
    };
  }

  writeStore(store);
  return { session: toPublicSession(session) };
}

export function reopenSessionById(id: string): OnboardingSessionPublic | null {
  const store = readStore();
  const session = store.sessions.find((s) => s.id === id);
  if (!session) return null;
  // Mantém session.originalSubmission intacto para preservar as respostas originais
  session.status = 'em_andamento';
  session.updatedAt = new Date().toISOString();
  writeStore(store);
  return toPublicSession(session);
}

export function addAttachmentByToken(
  token: string,
  fileInfo: {
    stepId: string;
    originalName: string;
    storedFilename: string;
    mimeType: string;
    sizeBytes: number;
    note: string;
  },
): { attachment?: OnboardingAttachment; error?: string; status?: number } {
  const store = readStore();
  const session = store.sessions.find((s) => s.shareToken === token);
  if (!session) {
    return { error: 'Link de onboarding não encontrado.', status: 404 };
  }
  if (session.status === 'concluido') {
    return {
      error: 'Este onboarding já foi concluído. Não é possível adicionar novos anexos.',
      status: 409,
    };
  }

  const attachment: StoredAttachment = {
    id: crypto.randomUUID(),
    sessionId: session.id,
    stepId: /^[a-z0-9_-]{1,50}$/.test(fileInfo.stepId) ? fileInfo.stepId : 'geral',
    originalName: fileInfo.originalName.slice(0, 200),
    storedFilename: path.basename(fileInfo.storedFilename),
    mimeType: fileInfo.mimeType || 'application/octet-stream',
    sizeBytes: fileInfo.sizeBytes,
    note: fileInfo.note.trim().slice(0, 400),
    uploadedAt: new Date().toISOString(),
    lockedInOriginal: false,
  };

  session.attachments.push(attachment);
  session.updatedAt = new Date().toISOString();
  writeStore(store);

  return { attachment: toPublicAttachment(attachment) };
}

export function removeAttachmentByToken(
  token: string,
  attachmentId: string,
): { removed?: boolean; error?: string; status?: number } {
  const store = readStore();
  const session = store.sessions.find((s) => s.shareToken === token);
  if (!session) {
    return { error: 'Link de onboarding não encontrado.', status: 404 };
  }
  if (session.status === 'concluido') {
    return { error: 'Onboarding concluído não permite remoção de anexos.', status: 409 };
  }

  const idx = session.attachments.findIndex((a) => a.id === attachmentId);
  if (idx === -1) {
    return { error: 'Anexo não encontrado.', status: 404 };
  }

  const target = session.attachments[idx];
  if (target.lockedInOriginal) {
    return {
      error: 'Este arquivo faz parte do envio original preservado e não pode ser removido.',
      status: 409,
    };
  }

  const filePath = resolveSafeUploadPath(target.storedFilename);
  if (filePath && fs.existsSync(filePath)) {
    fs.unlinkSync(filePath);
  }

  session.attachments.splice(idx, 1);
  session.updatedAt = new Date().toISOString();
  writeStore(store);
  return { removed: true };
}

export function findAttachmentForToken(
  token: string,
  attachmentId: string,
): { attachment: StoredAttachment; filePath: string } | null {
  const store = readStore();
  const session = store.sessions.find((s) => s.shareToken === token);
  if (!session) return null;
  const attachment = session.attachments.find((a) => a.id === attachmentId);
  if (!attachment) return null;
  const filePath = resolveSafeUploadPath(attachment.storedFilename);
  if (!filePath || !fs.existsSync(filePath)) return null;
  return { attachment, filePath };
}

export function findAttachmentForAdmin(
  sessionId: string,
  attachmentId: string,
): { attachment: StoredAttachment; filePath: string } | null {
  const store = readStore();
  const session = store.sessions.find((s) => s.id === sessionId);
  if (!session) return null;
  const attachment = session.attachments.find((a) => a.id === attachmentId);
  if (!attachment) return null;
  const filePath = resolveSafeUploadPath(attachment.storedFilename);
  if (!filePath || !fs.existsSync(filePath)) return null;
  return { attachment, filePath };
}

export function resolveSafeUploadPath(storedFilename: string): string | null {
  ensureDirectories();
  const safeBase = path.basename(storedFilename);
  const resolved = path.resolve(UPLOADS_DIR, safeBase);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) {
    return null;
  }
  return resolved;
}
