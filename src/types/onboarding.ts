export type OnboardingStatus = 'em_andamento' | 'concluido';

export type OnboardingAnswerValue = string | string[];

export type OnboardingAnswersMap = Record<string, OnboardingAnswerValue>;

export interface OnboardingAttachment {
  id: string;
  sessionId: string;
  stepId: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  note: string;
  uploadedAt: string;
  lockedInOriginal: boolean;
}

export interface OnboardingOriginalSnapshot {
  submittedAt: string;
  businessName: string;
  respondentName: string;
  respondentRole: string;
  respondentContact: string;
  respondentEmail: string;
  respondentPhone: string;
  answers: OnboardingAnswersMap;
  attachments: OnboardingAttachment[];
}

export interface OnboardingSessionPublic {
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
  attachments: OnboardingAttachment[];
  originalSubmission: OnboardingOriginalSnapshot | null;
  createdAt: string;
  updatedAt: string;
  submittedAt: string | null;
}

export interface OnboardingSessionSummary {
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
  answeredCount: number;
  attachmentCount: number;
  hasOriginalSnapshot: boolean;
  createdAt: string;
  updatedAt: string;
  submittedAt: string | null;
}
