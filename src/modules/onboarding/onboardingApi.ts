import { adminFetchHeaders } from '../../lib/auth';
import type {
  OnboardingAnswersMap,
  OnboardingAttachment,
  OnboardingSessionPublic,
  OnboardingSessionSummary,
} from '../../types/onboarding';

async function parseJsonResponse<T>(res: Response): Promise<T> {
  const data = (await res.json().catch(() => ({}))) as { error?: string } & T;
  if (!res.ok) {
    throw new Error(data.error || `Erro na requisição (${res.status}).`);
  }
  return data;
}

// ============================================================================
// API PÚBLICA (LINK COMPARTILHÁVEL DA PROPRIETÁRIA)
// ============================================================================

export async function startPublicOnboardingSession(): Promise<OnboardingSessionPublic> {
  const res = await fetch('/api/onboarding/public/start', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
  });
  const data = await parseJsonResponse<{ session: OnboardingSessionPublic }>(res);
  return data.session;
}

export async function fetchPublicOnboardingSession(
  token: string,
): Promise<OnboardingSessionPublic> {
  const res = await fetch(`/api/onboarding/session/${encodeURIComponent(token)}`);
  const data = await parseJsonResponse<{ session: OnboardingSessionPublic }>(res);
  return data.session;
}

export async function savePublicOnboardingDraft(
  token: string,
  payload: {
    businessName: string;
    respondentName: string;
    respondentRole: string;
    respondentContact: string;
    respondentEmail: string;
    respondentPhone: string;
    currentStepId: string;
    draftAnswers: OnboardingAnswersMap;
  },
): Promise<OnboardingSessionPublic> {
  const res = await fetch(`/api/onboarding/session/${encodeURIComponent(token)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonResponse<{ session: OnboardingSessionPublic }>(res);
  return data.session;
}

export async function submitPublicOnboarding(
  token: string,
  payload: {
    businessName: string;
    respondentName: string;
    respondentRole: string;
    respondentContact: string;
    respondentEmail: string;
    respondentPhone: string;
    draftAnswers: OnboardingAnswersMap;
  },
): Promise<OnboardingSessionPublic> {
  const res = await fetch(`/api/onboarding/session/${encodeURIComponent(token)}/submit`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonResponse<{ session: OnboardingSessionPublic }>(res);
  return data.session;
}

export async function uploadPublicOnboardingAttachment(
  token: string,
  file: File,
  stepId: string,
  note: string,
): Promise<OnboardingAttachment> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('stepId', stepId);
  formData.append('note', note);

  const res = await fetch(
    `/api/onboarding/session/${encodeURIComponent(token)}/attachments`,
    {
      method: 'POST',
      body: formData,
    },
  );
  const data = await parseJsonResponse<{ attachment: OnboardingAttachment }>(res);
  return data.attachment;
}

export async function deletePublicOnboardingAttachment(
  token: string,
  attachmentId: string,
): Promise<void> {
  const res = await fetch(
    `/api/onboarding/session/${encodeURIComponent(token)}/attachments/${encodeURIComponent(attachmentId)}`,
    { method: 'DELETE' },
  );
  await parseJsonResponse<{ ok: boolean }>(res);
}

export function getPublicAttachmentDownloadUrl(token: string, attachmentId: string): string {
  return `/api/onboarding/session/${encodeURIComponent(token)}/attachments/${encodeURIComponent(attachmentId)}`;
}

// ============================================================================
// API ADMINISTRATIVA
// ============================================================================

export async function fetchAdminOnboardingSessions(): Promise<OnboardingSessionSummary[]> {
  const res = await fetch('/api/admin/onboarding/sessions', { headers: await adminFetchHeaders() });
  const data = await parseJsonResponse<{ sessions: OnboardingSessionSummary[] }>(res);
  return data.sessions;
}

export async function createAdminOnboardingSession(payload: {
  title: string;
  respondentName: string;
  respondentRole: string;
  respondentContact: string;
}): Promise<OnboardingSessionPublic> {
  const res = await fetch('/api/admin/onboarding/sessions', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(await adminFetchHeaders()) },
    body: JSON.stringify(payload),
  });
  const data = await parseJsonResponse<{ session: OnboardingSessionPublic }>(res);
  return data.session;
}

export async function fetchAdminOnboardingSessionDetail(
  sessionId: string,
): Promise<OnboardingSessionPublic> {
  const res = await fetch(
    `/api/admin/onboarding/sessions/${encodeURIComponent(sessionId)}`,
    { headers: await adminFetchHeaders() },
  );
  const data = await parseJsonResponse<{ session: OnboardingSessionPublic }>(res);
  return data.session;
}

export async function reopenAdminOnboardingSession(
  sessionId: string,
): Promise<OnboardingSessionPublic> {
  const res = await fetch(
    `/api/admin/onboarding/sessions/${encodeURIComponent(sessionId)}/reopen`,
    { method: 'POST', headers: await adminFetchHeaders() },
  );
  const data = await parseJsonResponse<{ session: OnboardingSessionPublic }>(res);
  return data.session;
}

export function getAdminAttachmentDownloadUrl(
  sessionId: string,
  attachmentId: string,
): string {
  return `/api/admin/onboarding/sessions/${encodeURIComponent(sessionId)}/attachments/${encodeURIComponent(attachmentId)}`;
}

export async function downloadAdminOnboardingAttachment(sessionId: string, attachmentId: string, filename: string): Promise<void> {
  const response = await fetch(getAdminAttachmentDownloadUrl(sessionId, attachmentId), { headers: await adminFetchHeaders() });
  if (!response.ok) {
    const data = await response.json().catch(() => ({}));
    throw new Error(data.error || 'Não foi possível baixar o anexo.');
  }
  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename || 'anexo';
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(objectUrl);
}
