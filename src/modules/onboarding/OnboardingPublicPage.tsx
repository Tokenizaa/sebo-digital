import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  MessageSquarePlus,
  Paperclip,
  Save,
  Send,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type {
  OnboardingAnswersMap,
  OnboardingAttachment,
  OnboardingSessionPublic,
} from '../../types/onboarding';
import {
  deletePublicOnboardingAttachment,
  fetchPublicOnboardingSession,
  getPublicAttachmentDownloadUrl,
  savePublicOnboardingDraft,
  startPublicOnboardingSession,
  submitPublicOnboarding,
  uploadPublicOnboardingAttachment,
} from './onboardingApi';
import {
  ALREADY_INCLUDED_SUMMARY,
  countStepAnswered,
  countTotalAnswered,
  buildOnboardingFeedback,
  formatDateTimePtBR,
  formatFileSize,
  getStepTitleById,
  ONBOARDING_STEPS,
  TOTAL_ONBOARDING_QUESTIONS,
} from './onboardingQuestions';

interface OnboardingPublicPageProps {
  initialShareToken: string | null;
}

function getFileIcon(mimeType: string, name: string) {
  const lower = name.toLowerCase();
  if (mimeType.startsWith('image/') || /\.(png|jpe?g|webp|heic)$/.test(lower)) {
    return ImageIcon;
  }
  if (/\.(xlsx|xls|csv|ods)$/.test(lower)) {
    return FileSpreadsheet;
  }
  return FileText;
}

export function OnboardingPublicPage({ initialShareToken }: OnboardingPublicPageProps) {
  const [shareToken, setShareToken] = useState<string>(initialShareToken ?? '');
  const [session, setSession] = useState<OnboardingSessionPublic | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [businessName, setBusinessName] = useState('');
  const [respondentName, setRespondentName] = useState('');
  const [respondentRole, setRespondentRole] = useState('');
  const [respondentContact, setRespondentContact] = useState('');
  const [respondentEmail, setRespondentEmail] = useState('');
  const [respondentPhone, setRespondentPhone] = useState('');
  const [answers, setAnswers] = useState<OnboardingAnswersMap>({});
  const [attachments, setAttachments] = useState<OnboardingAttachment[]>([]);
  const [activeStepIndex, setActiveStepIndex] = useState(0);

  const [saveState, setSaveState] = useState<'idle' | 'saving' | 'saved' | 'error'>('idle');
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [openNotes, setOpenNotes] = useState<Record<string, boolean>>({});
  const [openAttachments, setOpenAttachments] = useState<Record<string, boolean>>({});
  const [showIncludedInfo, setShowIncludedInfo] = useState(false);
  const [showIntroModal, setShowIntroModal] = useState(false);

  const [attachmentNote, setAttachmentNote] = useState('');
  const [uploadingFile, setUploadingFile] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [removingAttachmentId, setRemovingAttachmentId] = useState<string | null>(null);

  const [showResumeModal, setShowResumeModal] = useState(false);
  const [showSubmitConfirm, setShowSubmitConfirm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);
  const [showSubmittedAnswers, setShowSubmittedAnswers] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const hasUnsavedChangesRef = useRef(false);
  const autoSaveTimerRef = useRef<number | null>(null);
  const initPromiseRef = useRef<Promise<OnboardingSessionPublic> | null>(null);

  const hydrateSession = useCallback((loaded: OnboardingSessionPublic) => {
    setShareToken(loaded.shareToken);
    setSession(loaded);
    setBusinessName(loaded.businessName ?? '');
    setRespondentName(loaded.respondentName);
    setRespondentRole(loaded.respondentRole);
    setRespondentContact(loaded.respondentContact);
    setRespondentEmail(loaded.respondentEmail ?? '');
    setRespondentPhone(loaded.respondentPhone || loaded.respondentContact || '');
    setAnswers(loaded.draftAnswers ?? {});
    setAttachments(loaded.attachments ?? []);
    setLastSavedAt(loaded.updatedAt);

    const introSeenKey = `sebo-onboarding-intro:${loaded.shareToken}`;
    let introAlreadySeen = false;
    try { introAlreadySeen = window.localStorage.getItem(introSeenKey) === '1'; } catch { /* storage may be unavailable */ }
    setShowIntroModal(loaded.status === 'em_andamento' && countTotalAnswered(loaded.draftAnswers ?? {}) === 0 && !introAlreadySeen);

    const foundIdx = ONBOARDING_STEPS.findIndex((s) => s.id === loaded.currentStepId);
    const hasBasicIdentification = Boolean(loaded.businessName?.trim() && loaded.respondentName?.trim());
    setActiveStepIndex(!hasBasicIdentification || foundIdx < 0 ? 0 : foundIdx);
    hasUnsavedChangesRef.current = false;

    const targetPath = `/onboarding/${encodeURIComponent(loaded.shareToken)}`;
    if (window.location.pathname !== targetPath) {
      window.history.replaceState(null, '', targetPath);
    }
  }, []);

  function handleDismissIntro() {
    if (shareToken) {
      try { window.localStorage.setItem(`sebo-onboarding-intro:${shareToken}`, '1'); } catch { /* storage may be unavailable */ }
    }
    setShowIntroModal(false);
  }

  const handleStartFreshPublicSession = useCallback(() => {
    setLoading(true);
    setLoadError(null);
    startPublicOnboardingSession()
      .then((created) => {
        hydrateSession(created);
      })
      .catch((err) => {
        setLoadError(
          err instanceof Error ? err.message : 'Não foi possível iniciar o questionário.',
        );
      })
      .finally(() => {
        setLoading(false);
      });
  }, [hydrateSession]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setLoadError(null);

    const loadPromise =
      initPromiseRef.current ??
      (initialShareToken
        ? fetchPublicOnboardingSession(initialShareToken)
        : startPublicOnboardingSession());
    initPromiseRef.current = loadPromise;

    loadPromise
      .then((loaded) => {
        if (!active) return;
        hydrateSession(loaded);
      })
      .catch((err) => {
        if (!active) return;
        setLoadError(err instanceof Error ? err.message : 'Não foi possível abrir o questionário.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [initialShareToken, hydrateSession]);

  const currentStep = ONBOARDING_STEPS[activeStepIndex] ?? ONBOARDING_STEPS[0];
  const isCompleted = session?.status === 'concluido';

  const persistDraft = useCallback(
    async (stepIdOverride?: string) => {
      if (!session || session.status === 'concluido') return true;
      setSaveState('saving');
      setSaveError(null);

      try {
        const updated = await savePublicOnboardingDraft(shareToken, {
          businessName,
          respondentName,
          respondentRole,
          respondentContact: respondentPhone || respondentContact,
          respondentEmail,
          respondentPhone,
          currentStepId: stepIdOverride ?? currentStep.id,
          draftAnswers: answers,
        });
        setSession(updated);
        setLastSavedAt(updated.updatedAt);
        setSaveState('saved');
        hasUnsavedChangesRef.current = false;
        return true;
      } catch (err) {
        setSaveState('error');
        setSaveError(
          err instanceof Error ? err.message : 'Não foi possível salvar suas respostas agora.',
        );
        return false;
      }
    },
    [
      answers,
      businessName,
      currentStep.id,
      respondentContact,
      respondentEmail,
      respondentName,
      respondentPhone,
      respondentRole,
      session,
      shareToken,
    ],
  );

  // Auto-save suave após pausa nas seleções (1.5s)
  useEffect(() => {
    if (!session || session.status === 'concluido' || !hasUnsavedChangesRef.current) {
      return;
    }

    if (autoSaveTimerRef.current) {
      window.clearTimeout(autoSaveTimerRef.current);
    }

    autoSaveTimerRef.current = window.setTimeout(() => {
      void persistDraft();
    }, 1500);

    return () => {
      if (autoSaveTimerRef.current) {
        window.clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, [answers, businessName, respondentName, respondentRole, respondentContact, respondentEmail, respondentPhone, persistDraft, session]);

  const totalAnswered = useMemo(() => countTotalAnswered(answers), [answers]);
  const progressPercent = useMemo(
    () => Math.round((totalAnswered / TOTAL_ONBOARDING_QUESTIONS) * 100),
    [totalAnswered],
  );
  const totalEstimatedMinutes = useMemo(
    () => ONBOARDING_STEPS.reduce((acc, s) => acc + s.estimatedMinutes, 0),
    [],
  );

  const currentStepAttachments = useMemo(
    () => attachments.filter((att) => att.stepId === currentStep.id),
    [attachments, currentStep.id],
  );

  const currentNoteValue =
    typeof answers[currentStep.noteFieldId] === 'string'
      ? (answers[currentStep.noteFieldId] as string)
      : '';
  const isNoteExpanded =
    Boolean(openNotes[currentStep.id]) || currentNoteValue.trim().length > 0;
  const isAttachmentsExpanded =
    Boolean(openAttachments[currentStep.id]) || currentStepAttachments.length > 0;

  function setSingleAnswer(questionId: string, value: string) {
    hasUnsavedChangesRef.current = true;
    setSaveState('idle');
    setAnswers((prev) => ({
      ...prev,
      [questionId]: prev[questionId] === value ? '' : value,
    }));
  }

  function setNoteAnswer(fieldId: string, value: string) {
    hasUnsavedChangesRef.current = true;
    setSaveState('idle');
    setAnswers((prev) => ({ ...prev, [fieldId]: value }));
  }

  function toggleMultiAnswer(questionId: string, option: string) {
    hasUnsavedChangesRef.current = true;
    setSaveState('idle');
    setAnswers((prev) => {
      const current = Array.isArray(prev[questionId]) ? prev[questionId] : [];
      const exists = current.includes(option);
      const next = exists ? current.filter((item) => item !== option) : [...current, option];
      return { ...prev, [questionId]: next };
    });
  }

  async function goToStep(nextIndex: number) {
    if (nextIndex < 0 || nextIndex >= ONBOARDING_STEPS.length) return;
    if (nextIndex > 0 && (!businessName.trim() || !respondentName.trim())) {
      setActiveStepIndex(0);
      setSaveError('Informe o nome do sebo e o nome do responsável para continuar.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setSaveError(null);
    const nextStepId = ONBOARDING_STEPS[nextIndex].id;
    setActiveStepIndex(nextIndex);
    setUploadError(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (session && session.status === 'em_andamento') {
      void persistDraft(nextStepId);
    }
  }

  async function handleSaveAndPause() {
    const ok = await persistDraft();
    if (ok) {
      setShowResumeModal(true);
    }
  }

  async function handleFileSelect(file: File | null) {
    if (!file || isCompleted) return;
    setUploadingFile(true);
    setUploadError(null);
    try {
      const uploaded = await uploadPublicOnboardingAttachment(
        shareToken,
        file,
        currentStep.id,
        attachmentNote,
      );
      setAttachments((prev) => [...prev, uploaded]);
      setAttachmentNote('');
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Não foi possível enviar o arquivo.');
    } finally {
      setUploadingFile(false);
    }
  }

  async function handleDeleteAttachment(attachmentId: string) {
    setRemovingAttachmentId(attachmentId);
    setUploadError(null);
    try {
      await deletePublicOnboardingAttachment(shareToken, attachmentId);
      setAttachments((prev) => prev.filter((item) => item.id !== attachmentId));
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Não foi possível remover o arquivo.');
    } finally {
      setRemovingAttachmentId(null);
    }
  }

  async function handleConfirmSubmit() {
    if (!businessName.trim() || !respondentName.trim()) {
      setShowSubmitConfirm(false);
      setActiveStepIndex(0);
      setSaveError('Informe o nome do sebo e o nome do responsável antes de concluir.');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setSubmitting(true);
    setSaveError(null);
    try {
      const submitted = await submitPublicOnboarding(shareToken, {
        businessName,
        respondentName,
        respondentRole,
        respondentContact: respondentPhone || respondentContact,
        respondentEmail,
        respondentPhone,
        draftAnswers: answers,
      });
      setSession(submitted);
      setAttachments(submitted.attachments);
      hasUnsavedChangesRef.current = false;
      setShowSubmitConfirm(false);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err) {
      setSaveError(
        err instanceof Error ? err.message : 'Não foi possível finalizar o envio agora.',
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleCopyCurrentUrl() {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopiedLink(true);
      window.setTimeout(() => setCopiedLink(false), 2000);
    } catch {
      setCopiedLink(false);
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <div className="bg-white border border-slate-200 rounded-xl p-8 max-w-md w-full space-y-4">
          <div className="h-5 w-40 bg-slate-100 rounded animate-pulse" />
          <div className="h-4 w-full bg-slate-100 rounded animate-pulse" />
          <div className="h-4 w-3/4 bg-slate-100 rounded animate-pulse" />
        </div>
      </div>
    );
  }

  if (loadError || !session) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4">
        <div className="bg-white border border-slate-200 rounded-xl p-8 max-w-md w-full space-y-4 text-center">
          <AlertCircle className="w-8 h-8 text-slate-400 mx-auto" />
          <h1 className="text-lg font-semibold text-slate-900">
            Link de onboarding indisponível
          </h1>
          <p className="text-sm text-slate-600 leading-relaxed">
            {loadError ||
              'Verifique se o endereço foi copiado por completo ou inicie um novo preenchimento abaixo.'}
          </p>
          <div className="pt-2">
            <button
              type="button"
              onClick={handleStartFreshPublicSession}
              className="px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
            >
              Iniciar novo preenchimento
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (isCompleted) {
    const viewAnswers = session.originalSubmission?.answers ?? session.draftAnswers;
    const viewAttachments = session.originalSubmission?.attachments ?? session.attachments;
    const feedback = buildOnboardingFeedback(viewAnswers);
    const answeredTotal = countTotalAnswered(viewAnswers);

    return (
      <div className="min-h-screen bg-slate-50 text-slate-900">
        <header className="bg-white border-b border-slate-200">
          <div className="max-w-4xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <BookOpen className="w-5 h-5 text-teal-700" />
              <span className="font-semibold text-base tracking-tight">Onboarding do Sebo</span>
            </div>
            <span className="text-xs text-slate-500">
              Enviado em {formatDateTimePtBR(session.submittedAt)}
            </span>
          </div>
        </header>

        <main className="max-w-4xl mx-auto px-4 sm:px-8 py-12 space-y-8">
          <section className="bg-white border border-slate-200 rounded-xl p-8 sm:p-10 space-y-5">
            <div className="flex items-center gap-3 text-teal-700">
              <CheckCircle2 className="w-7 h-7 shrink-0" />
              <h1 className="text-2xl font-bold text-slate-900">
                Obrigada! Suas escolhas foram recebidas.
              </h1>
            </div>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl">
              Suas respostas originais e os {viewAttachments.length} arquivo(s) enviados foram
              salvos com segurança. Agora vamos usar esse retrato do seu jeito de trabalhar para
              ajustar as regras comerciais e planejar a plataforma do sebo.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-slate-500 border-t border-slate-100">
              <span>{session.title}</span>
              <span aria-hidden="true">·</span>
              <span>Sebo: {session.businessName || 'Não informado'}</span>
              <span aria-hidden="true">·</span>
              <span>Responsável: {session.respondentName || 'Não informado'}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums">
                {countTotalAnswered(viewAnswers)}/{TOTAL_ONBOARDING_QUESTIONS} respondidas
              </span>
            </div>
            <div className="pt-2">
              <button
                type="button"
                onClick={() => setShowSubmittedAnswers((prev) => !prev)}
                className="px-4 py-2 text-sm font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg transition-colors"
              >
                {showSubmittedAnswers
                  ? 'Ocultar cópia das minhas respostas'
                  : 'Ver cópia das minhas respostas'}
              </button>
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
            <div className="space-y-1">
              <div className="text-xs font-semibold uppercase tracking-wide text-teal-700">Devolutiva do seu onboarding</div>
              <h2 className="text-xl font-bold text-slate-900">{feedback.headline}</h2>
              <p className="text-sm text-slate-600 leading-relaxed">{feedback.summary}</p>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <div className="rounded-lg bg-slate-50 p-3"><div className="text-xl font-semibold tabular-nums text-slate-900">{answeredTotal}/{TOTAL_ONBOARDING_QUESTIONS}</div><div className="text-xs text-slate-500">perguntas respondidas</div></div>
              <div className="rounded-lg bg-slate-50 p-3"><div className="text-xl font-semibold tabular-nums text-slate-900">{Math.round((answeredTotal / TOTAL_ONBOARDING_QUESTIONS) * 100)}%</div><div className="text-xs text-slate-500">do diagnóstico</div></div>
              <div className="rounded-lg bg-slate-50 p-3"><div className="text-xl font-semibold tabular-nums text-slate-900">{viewAttachments.length}</div><div className="text-xs text-slate-500">arquivos enviados</div></div>
            </div>
            {feedback.vision && <div className="rounded-xl border border-teal-100 bg-teal-50/50 p-4 space-y-1.5"><h3 className="text-sm font-semibold text-slate-900">Como você imagina o sistema</h3><p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">{feedback.vision}</p><p className="text-xs text-slate-500">Esse relato será uma referência importante para desenhar o CRM e o ERP do seu sebo.</p></div>}
            {feedback.priorities.length > 0 && <div className="space-y-2"><h3 className="text-sm font-semibold text-slate-900">O que entendemos sobre sua operação</h3><ul className="space-y-2">{feedback.priorities.map((item, index) => <li key={index} className="flex gap-2 text-sm text-slate-700"><CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0 mt-0.5" /><span>{item}</span></li>)}</ul></div>}
            <div className="space-y-2"><h3 className="text-sm font-semibold text-slate-900">Próximos passos recomendados</h3><ol className="space-y-2">{feedback.nextSteps.map((item, index) => <li key={index} className="flex gap-3 text-sm text-slate-700"><span className="w-6 h-6 rounded-full bg-teal-50 text-teal-800 flex items-center justify-center text-xs font-semibold shrink-0">{index + 1}</span><span className="pt-0.5">{item}</span></li>)}</ol></div>
            {feedback.pendingTopics.length > 0 && <div className="rounded-lg border border-amber-200 bg-amber-50/60 p-4 space-y-1"><h3 className="text-sm font-semibold text-slate-800">Assuntos que ficaram para detalhar</h3><p className="text-xs text-slate-600">Você pode conversar sobre estes temas depois; não impedem o envio.</p><p className="text-sm text-slate-700">{feedback.pendingTopics.join(' · ')}</p></div>}
            <p className="text-xs text-slate-400">Esta é uma leitura inicial baseada nas opções selecionadas, não uma auditoria. As recomendações podem ser refinadas na implantação.</p>
          </section>

          {showSubmittedAnswers && (
            <div className="space-y-5">
              {ONBOARDING_STEPS.map((step) => {
                const stepFiles = viewAttachments.filter((a) => a.stepId === step.id);
                const note = viewAnswers[step.noteFieldId];
                return (
                  <section
                    key={step.id}
                    className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                  >
                    <h2 className="text-base font-semibold text-slate-900 border-b border-slate-100 pb-3">
                      {step.number}. {step.title}
                    </h2>
                    <div className="space-y-3.5">
                      {step.questions.map((q) => {
                        const val = viewAnswers[q.id];
                        return (
                          <div key={q.id} className="space-y-1">
                            <div className="text-xs font-medium text-slate-500">{q.label}</div>
                            {Array.isArray(val) && val.length > 0 ? (
                              <div className="text-sm text-slate-800">{val.join(' · ')}</div>
                            ) : typeof val === 'string' && val.trim().length > 0 ? (
                              <div className="text-sm text-slate-800">{val}</div>
                            ) : (
                              <div className="text-sm text-slate-400 italic">Sem seleção</div>
                            )}
                          </div>
                        );
                      })}
                      {typeof note === 'string' && note.trim().length > 0 && (
                        <div className="pt-2 border-t border-slate-100 space-y-1">
                          <div className="text-xs font-medium text-slate-500">Observação</div>
                          <div className="text-sm text-slate-800 whitespace-pre-wrap">{note}</div>
                        </div>
                      )}
                    </div>
                    {stepFiles.length > 0 && (
                      <div className="pt-3 border-t border-slate-100 space-y-2">
                        <div className="text-xs font-medium text-slate-500">Anexos</div>
                        <ul className="space-y-1.5">
                          {stepFiles.map((file) => (
                            <li
                              key={file.id}
                              className="flex items-center justify-between gap-3 text-sm text-slate-700"
                            >
                              <span className="truncate">
                                {file.originalName}{' '}
                                <span className="text-xs text-slate-400 font-mono tabular-nums">
                                  ({formatFileSize(file.sizeBytes)})
                                </span>
                              </span>
                              <a
                                href={getPublicAttachmentDownloadUrl(shareToken, file.id)}
                                className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 hover:underline shrink-0"
                              >
                                <Download className="w-3.5 h-3.5" />
                                Baixar
                              </a>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </section>
                );
              })}
            </div>
          )}
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 flex flex-col">
      {/* Standalone Top Header */}
      <header className="bg-white border-b border-slate-200 sticky top-0 z-20">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <BookOpen className="w-5 h-5 text-teal-700 shrink-0" />
            <span className="font-semibold text-base tracking-tight text-slate-900 truncate">
              Onboarding do Sebo
            </span>
          </div>

          <div className="hidden md:flex items-center gap-3 text-xs text-slate-500">
            <span className="font-mono tabular-nums">
              {activeStepIndex + 1} / {ONBOARDING_STEPS.length}
            </span>
            <span aria-hidden="true">·</span>
            <span>
              {saveState === 'saving'
                ? 'Salvando...'
                : saveState === 'error'
                  ? 'Erro ao salvar'
                  : lastSavedAt
                    ? `Salvo às ${new Date(lastSavedAt).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}`
                    : 'Salvamento automático'}
            </span>
          </div>

          <button
            type="button"
            onClick={handleSaveAndPause}
            disabled={saveState === 'saving'}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <Save className="w-4 h-4 text-teal-700" />
            <span>Salvar e sair</span>
          </button>
        </div>

        {/* Progress Bar */}
        <div className="h-1 bg-slate-100 w-full">
          <div
            className="h-full bg-teal-700 transition-all duration-300"
            style={{ width: `${Math.max(4, progressPercent)}%` }}
          />
        </div>
      </header>

      <div className="max-w-6xl w-full mx-auto px-4 sm:px-8 py-8 flex-1 grid lg:grid-cols-12 gap-8 items-start">
        {/* Desktop Step Sidebar */}
        <aside className="hidden lg:block lg:col-span-4 sticky top-24 space-y-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-2.5">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-slate-500">Progresso geral</span>
              <span className="text-xs text-slate-500">~{totalEstimatedMinutes} min no total</span>
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold font-mono tabular-nums text-slate-900">
                {progressPercent}%
              </span>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {totalAnswered} de {TOTAL_ONBOARDING_QUESTIONS}
              </span>
            </div>
            <p className="text-xs text-slate-500 leading-relaxed pt-1">
              A maioria das perguntas é respondida selecionando opções. Quando aparecer “Escolha 1 opção”, selecione apenas uma resposta; quando aparecer “Pode escolher várias opções”, marque todas as que fizerem sentido. No final, há um espaço livre para contar como você imagina o sistema.
            </p>
          </div>

          <nav
            className="bg-white border border-slate-200 rounded-xl p-2 space-y-0.5"
            aria-label="Etapas do onboarding"
          >
            {ONBOARDING_STEPS.map((step, index) => {
              const answered = countStepAnswered(step, answers);
              const total = step.questions.length;
              const isCurrent = index === activeStepIndex;
              const isDone = answered === total;
              return (
                <button
                  key={step.id}
                  type="button"
                  onClick={() => void goToStep(index)}
                  className={`w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-lg text-left text-sm transition-colors ${
                    isCurrent
                      ? 'bg-teal-50 text-teal-900 font-medium'
                      : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className={`w-5 h-5 rounded-md flex items-center justify-center font-mono text-[11px] tabular-nums shrink-0 ${
                        isDone
                          ? 'bg-teal-700 text-white'
                          : isCurrent
                            ? 'bg-teal-100 text-teal-800 font-semibold'
                            : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {isDone ? <Check className="w-3 h-3" /> : step.number}
                    </span>
                    <span className="truncate">{step.shortTitle}</span>
                  </div>
                  <span className="font-mono text-xs tabular-nums text-slate-400 shrink-0">
                    {answered}/{total}
                  </span>
                </button>
              );
            })}
          </nav>
        </aside>

        {/* Main Step Area */}
        <main className="lg:col-span-8 space-y-6">
          {/* Mobile Compact Step Switcher */}
          <div className="lg:hidden bg-white border border-slate-200 rounded-xl p-3.5 space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-500">
              <span>Etapa {currentStep.number} de 0{ONBOARDING_STEPS.length}</span>
              <span className="font-mono tabular-nums">
                {progressPercent}% ({totalAnswered}/{TOTAL_ONBOARDING_QUESTIONS})
              </span>
            </div>
            <select
              value={activeStepIndex}
              onChange={(e) => void goToStep(Number(e.target.value))}
              className="w-full px-3 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-teal-600"
            >
              {ONBOARDING_STEPS.map((step, idx) => (
                <option key={step.id} value={idx}>
                  {step.number}. {step.shortTitle} ({countStepAnswered(step, answers)}/{step.questions.length})
                </option>
              ))}
            </select>
          </div>

          {saveError && (
            <div className="bg-red-50 border border-red-200 text-red-800 rounded-xl px-4 py-3 text-sm flex items-start gap-2.5">
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
              <span>{saveError}</span>
            </div>
          )}

          {/* Friendly Intro & Already-Included Context on Step 1 */}
          {activeStepIndex === 0 && (
            <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="space-y-1.5">
                <div className="text-xs text-teal-800 font-medium">
                  {session.title} · ~{totalEstimatedMinutes} minutos
                </div>
                <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                  Conte como você gosta de trabalhar
                </h1>
                <p className="text-sm text-slate-600 leading-relaxed">
                  Este é o primeiro passo para desenvolver um sistema de gestão personalizado para o seu sebo. Suas respostas vão orientar a construção do CRM (clientes, contatos e relacionamento) e do ERP (acervo, estoque, compras, vendas e financeiro), considerando também os canais digitais. Pode pausar e continuar depois pelo mesmo link.
                </p>
              </div>

              {/* Identificação básica do negócio e do responsável */}
              <div className="pt-2 space-y-3">
                <div className="text-xs font-semibold text-slate-700">Identificação inicial <span className="font-normal text-slate-500">· 2 campos obrigatórios</span></div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <label className="space-y-1">
                    <span className="block text-xs font-medium text-slate-600">Nome do sebo *</span>
                    <input type="text" required value={businessName} onChange={(e) => { hasUnsavedChangesRef.current = true; setBusinessName(e.target.value); }} placeholder="Ex.: Sebo Central" aria-label="Nome do sebo" className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600" />
                  </label>
                  <label className="space-y-1">
                    <span className="block text-xs font-medium text-slate-600">Nome do responsável *</span>
                    <input type="text" required value={respondentName} onChange={(e) => { hasUnsavedChangesRef.current = true; setRespondentName(e.target.value); }} placeholder="Seu nome" aria-label="Nome do responsável" className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600" />
                  </label>
                  <label className="space-y-1">
                    <span className="block text-xs font-medium text-slate-600">WhatsApp <span className="font-normal text-slate-400">(opcional)</span></span>
                    <input type="tel" value={respondentPhone} onChange={(e) => { hasUnsavedChangesRef.current = true; setRespondentPhone(e.target.value); }} placeholder="(51) 99999-9999" aria-label="WhatsApp" className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600" />
                  </label>
                  <label className="space-y-1">
                    <span className="block text-xs font-medium text-slate-600">E-mail <span className="font-normal text-slate-400">(opcional)</span></span>
                    <input type="email" value={respondentEmail} onChange={(e) => { hasUnsavedChangesRef.current = true; setRespondentEmail(e.target.value); }} placeholder="voce@sebo.com.br" aria-label="E-mail" className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-600" />
                  </label>
                </div>
              </div>

              {/* Collapsible: what's already included so we don't repeat questions */}
              <div className="pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowIncludedInfo((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-800 hover:underline"
                >
                  {showIncludedInfo ? (
                    <ChevronUp className="w-3.5 h-3.5" />
                  ) : (
                    <ChevronDown className="w-3.5 h-3.5" />
                  )}
                  <span>Ver o que já está garantido na plataforma (não precisa pedir aqui)</span>
                </button>
                {showIncludedInfo && (
                  <div className="mt-3 grid sm:grid-cols-2 gap-x-4 gap-y-1.5 text-xs text-slate-600">
                    {ALREADY_INCLUDED_SUMMARY.map((item) => (
                      <div key={item} className="flex items-center gap-2">
                        <Check className="w-3.5 h-3.5 text-teal-700 shrink-0" />
                        <span>{item}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>
          )}

          {/* Main Interactive Step Card */}
          <section className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-8">
            <div className="space-y-1.5 border-b border-slate-100 pb-5">
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <span className="font-mono tabular-nums">
                  Etapa {currentStep.number} de 0{ONBOARDING_STEPS.length}
                </span>
                <span aria-hidden="true">·</span>
                <span>{currentStep.shortTitle}</span>
                <span aria-hidden="true">·</span>
                <span>~{currentStep.estimatedMinutes} min</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-slate-900">
                {currentStep.title}
              </h2>
              <p className="text-sm text-slate-600 leading-relaxed">{currentStep.subtitle}</p>
            </div>

            <div className="space-y-8">
              {currentStep.questions.map((question) => {
                const rawValue = answers[question.id];
                const isSingle =
                  question.type === 'single_cards' ||
                  (question.type === 'scale_tiles' && question.singleSelect);
                const selectedString = typeof rawValue === 'string' ? rawValue : '';
                const selectedList = Array.isArray(rawValue) ? rawValue : [];

                const gridColsClass =
                  question.columns === 3
                    ? 'grid sm:grid-cols-3 gap-2.5'
                    : 'grid sm:grid-cols-2 gap-2.5';

                return (
                  <div key={question.id} className="space-y-3">
                    <div className="space-y-0.5">
                      <h3 className="text-sm sm:text-base font-semibold text-slate-900 leading-snug">
                        {question.label}
                      </h3>
                      <p className="text-xs text-slate-500">
                        {question.helper
                          ? question.helper
                          : isSingle
                            ? 'Escolha 1 opção'
                            : 'Pode escolher várias opções'}
                      </p>
                    </div>

                    {question.type === 'long_text' ? (
                      <textarea
                        rows={6}
                        maxLength={12000}
                        value={selectedString}
                        onChange={(e) => setNoteAnswer(question.id, e.target.value)}
                        placeholder="Escreva aqui como você imagina o sistema ideal para o seu sebo..."
                        className="w-full px-4 py-3 text-sm bg-white border border-slate-200 rounded-xl focus:outline-none focus:ring-2 focus:ring-teal-600 leading-relaxed resize-y"
                      />
                    ) : question.type === 'scale_tiles' ? (
                      <div className="flex flex-wrap gap-2">
                        {question.options.map((opt) => {
                          const isSelected = isSingle
                            ? selectedString === opt.value
                            : selectedList.includes(opt.value);
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() =>
                                isSingle
                                  ? setSingleAnswer(question.id, opt.value)
                                  : toggleMultiAnswer(question.id, opt.value)
                              }
                              className={`inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border text-sm transition-all cursor-pointer ${
                                isSelected
                                  ? 'border-teal-700 bg-teal-50 text-teal-950 font-medium shadow-xs'
                                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50'
                              }`}
                            >
                              <span
                                className={`w-4 h-4 flex items-center justify-center shrink-0 border transition-colors ${
                                  isSingle ? 'rounded-full' : 'rounded'
                                } ${
                                  isSelected
                                    ? 'bg-teal-700 border-teal-700 text-white'
                                    : 'border-slate-300 bg-white'
                                }`}
                              >
                                {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                              </span>
                              <span>{opt.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    ) : (
                      <div className={gridColsClass}>
                        {question.options.map((opt) => {
                          const isSelected = isSingle
                            ? selectedString === opt.value
                            : selectedList.includes(opt.value);
                          return (
                            <button
                              key={opt.value}
                              type="button"
                              aria-pressed={isSelected}
                              onClick={() =>
                                isSingle
                                  ? setSingleAnswer(question.id, opt.value)
                                  : toggleMultiAnswer(question.id, opt.value)
                              }
                              className={`text-left p-4 rounded-xl border transition-all flex items-start gap-3 cursor-pointer ${
                                isSelected
                                  ? 'border-teal-700 bg-teal-50/70 ring-1 ring-teal-700/20'
                                  : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/60'
                              }`}
                            >
                              <span
                                className={`mt-0.5 w-4 h-4 flex items-center justify-center shrink-0 border transition-colors ${
                                  isSingle ? 'rounded-full' : 'rounded'
                                } ${
                                  isSelected
                                    ? 'bg-teal-700 border-teal-700 text-white'
                                    : 'border-slate-300 bg-white'
                                }`}
                              >
                                {isSelected && <Check className="w-2.5 h-2.5 stroke-[3]" />}
                              </span>
                              <div className="min-w-0 space-y-0.5">
                                <div
                                  className={`text-sm leading-snug ${
                                    isSelected
                                      ? 'font-semibold text-teal-950'
                                      : 'font-medium text-slate-900'
                                  }`}
                                >
                                  {opt.label}
                                </div>
                                {opt.hint && (
                                  <div className="text-xs text-slate-500 leading-relaxed">
                                    {opt.hint}
                                  </div>
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            {/* Quiet Optional Footer Actions: Note + Attachment */}
            <div className="pt-6 border-t border-slate-100 space-y-4">
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() =>
                    setOpenNotes((prev) => ({ ...prev, [currentStep.id]: !isNoteExpanded }))
                  }
                  className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
                >
                  <MessageSquarePlus className="w-3.5 h-3.5 text-teal-700" />
                  <span>
                    {isNoteExpanded ? 'Ocultar observação' : 'Adicionar observação (opcional)'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() =>
                    setOpenAttachments((prev) => ({
                      ...prev,
                      [currentStep.id]: !isAttachmentsExpanded,
                    }))
                  }
                  className="inline-flex items-center gap-2 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors"
                >
                  <Paperclip className="w-3.5 h-3.5 text-teal-700" />
                  <span>
                    {currentStepAttachments.length > 0
                      ? `Anexos (${currentStepAttachments.length})`
                      : 'Anexar arquivo ou foto (opcional)'}
                  </span>
                </button>
              </div>

              {isNoteExpanded && (
                <div className="space-y-1.5">
                  <textarea
                    rows={2}
                    value={currentNoteValue}
                    onChange={(e) => setNoteAnswer(currentStep.noteFieldId, e.target.value)}
                    placeholder={currentStep.notePlaceholder}
                    className="w-full px-3.5 py-2.5 text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600 leading-relaxed"
                  />
                </div>
              )}

              {isAttachmentsExpanded && (
                <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {currentStep.attachmentHint} (Planilhas, PDF, Word ou imagens até 15 MB.)
                  </p>
                  <div className="flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={attachmentNote}
                      onChange={(e) => setAttachmentNote(e.target.value)}
                      placeholder="Legenda curta do arquivo (opcional)"
                      className="flex-1 px-3 py-2 text-xs sm:text-sm bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                    />
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".pdf,.xlsx,.xls,.csv,.ods,.doc,.docx,.odt,.txt,.rtf,.png,.jpg,.jpeg,.webp,.heic"
                      onChange={(e) => void handleFileSelect(e.target.files?.[0] ?? null)}
                      className="hidden"
                    />
                    <button
                      type="button"
                      disabled={uploadingFile}
                      onClick={() => fileInputRef.current?.click()}
                      className="inline-flex items-center justify-center gap-2 px-3.5 py-2 text-xs sm:text-sm font-medium text-teal-800 bg-white border border-teal-200 hover:bg-teal-50 rounded-lg transition-colors whitespace-nowrap shrink-0 disabled:opacity-60"
                    >
                      <Upload className="w-3.5 h-3.5" />
                      <span>{uploadingFile ? 'Enviando...' : 'Escolher arquivo'}</span>
                    </button>
                  </div>

                  {uploadError && (
                    <p className="text-xs text-red-700 flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{uploadError}</span>
                    </p>
                  )}

                  {currentStepAttachments.length > 0 && (
                    <ul className="divide-y divide-slate-200/70 bg-white border border-slate-200 rounded-lg">
                      {currentStepAttachments.map((file) => {
                        const FileIcon = getFileIcon(file.mimeType, file.originalName);
                        return (
                          <li
                            key={file.id}
                            className="px-3 py-2 flex items-center justify-between gap-3 text-xs sm:text-sm"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <FileIcon className="w-4 h-4 text-slate-400 shrink-0" />
                              <div className="min-w-0">
                                <div className="text-slate-800 truncate">{file.originalName}</div>
                                <div className="text-xs text-slate-500 truncate">
                                  <span className="font-mono tabular-nums">
                                    {formatFileSize(file.sizeBytes)}
                                  </span>
                                  {file.note ? ` · ${file.note}` : ''}
                                </div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1.5 shrink-0">
                              <a
                                href={getPublicAttachmentDownloadUrl(shareToken, file.id)}
                                className="p-1.5 text-slate-500 hover:text-teal-700 rounded"
                                title="Baixar"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </a>
                              {!file.lockedInOriginal && (
                                <button
                                  type="button"
                                  disabled={removingAttachmentId === file.id}
                                  onClick={() => void handleDeleteAttachment(file.id)}
                                  className="p-1.5 text-slate-400 hover:text-red-600 rounded"
                                  title="Remover"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </div>
              )}

              {activeStepIndex === ONBOARDING_STEPS.length - 1 && attachments.length > 0 && (
                <p className="text-xs text-slate-500">
                  Total de anexos enviados:{' '}
                  <span className="font-mono tabular-nums font-medium text-slate-800">
                    {attachments.length}
                  </span>{' '}
                  ({Array.from(new Set(attachments.map((a) => getStepTitleById(a.stepId)))).join(', ')})
                </p>
              )}
            </div>
          </section>

          {/* Bottom Step Navigation */}
          <div className="flex items-center justify-between gap-4 pt-1 pb-10">
            <button
              type="button"
              disabled={activeStepIndex === 0}
              onClick={() => void goToStep(activeStepIndex - 1)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors disabled:opacity-40 disabled:pointer-events-none"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Anterior</span>
            </button>

            {activeStepIndex < ONBOARDING_STEPS.length - 1 ? (
              <button
                type="button"
                onClick={() => void goToStep(activeStepIndex + 1)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
              >
                <span>Próxima: {ONBOARDING_STEPS[activeStepIndex + 1].shortTitle}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setShowSubmitConfirm(true)}
                className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors"
              >
                <Send className="w-4 h-4" />
                <span>Concluir e enviar</span>
              </button>
            )}
          </div>
        </main>
      </div>

      {showIntroModal && (
        <div className="fixed inset-0 z-[60] bg-slate-950/60 backdrop-blur-sm flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="onboarding-intro-title">
          <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl max-w-xl w-full p-6 sm:p-8 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center gap-3 text-teal-700">
              <div className="w-11 h-11 rounded-xl bg-teal-50 flex items-center justify-center"><BookOpen className="w-6 h-6" /></div>
              <div className="text-xs font-semibold uppercase tracking-wide">Primeiro passo do seu sistema</div>
            </div>
            <div className="space-y-2">
              <h2 id="onboarding-intro-title" className="text-xl sm:text-2xl font-bold text-slate-900">Vamos construir a gestão do seu sebo a partir da sua realidade</h2>
              <p className="text-sm text-slate-600 leading-relaxed">Este onboarding é o ponto de partida para desenvolver uma plataforma personalizada para o seu negócio, reunindo CRM e ERP: relacionamento com clientes, acervo, estoque, compras, vendas, financeiro e canais digitais.</p>
              <p className="text-sm text-slate-600 leading-relaxed">Suas respostas ajudam a entender como o sebo funciona hoje, o que precisa melhorar e como o sistema deve funcionar no dia a dia. Não é uma prova nem uma configuração definitiva — é uma conversa guiada para orientar o desenvolvimento.</p>
              <p className="text-sm font-medium text-teal-800 bg-teal-50 border border-teal-100 rounded-lg px-3 py-2">Não é necessário criar conta, informar senha ou fazer login. Basta preencher seus dados e responder ao onboarding.</p>
            </div>
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 space-y-3">
              <h3 className="text-sm font-semibold text-slate-900">Como responder</h3>
              <div className="flex gap-3"><span className="mt-0.5 w-6 h-6 rounded-full bg-white border border-slate-200 flex items-center justify-center text-xs font-semibold text-teal-800 shrink-0">1</span><p className="text-sm text-slate-700"><strong>Escolha única:</strong> selecione apenas uma opção, aquela que melhor representa sua realidade.</p></div>
              <div className="flex gap-3"><span className="mt-0.5 w-6 h-6 rounded-full bg-white border border-slate-200 flex items-center justify-center text-xs font-semibold text-teal-800 shrink-0">2</span><p className="text-sm text-slate-700"><strong>Múltipla escolha:</strong> marque todas as opções que se aplicam ao seu sebo.</p></div>
              <div className="flex gap-3"><span className="mt-0.5 w-6 h-6 rounded-full bg-white border border-slate-200 flex items-center justify-center text-xs font-semibold text-teal-800 shrink-0">3</span><p className="text-sm text-slate-700"><strong>Resposta livre no final:</strong> conte do seu jeito como imagina o sistema e o que gostaria de encontrar nele.</p></div>
            </div>
            <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-1">
              <button type="button" onClick={handleDismissIntro} className="w-full sm:w-auto px-5 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors">Entendi, começar</button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Salvar e continuar depois */}
      {showResumeModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2 text-teal-700">
                <CheckCircle2 className="w-5 h-5" />
                <h3 className="text-base font-semibold text-slate-900">Progresso salvo</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowResumeModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
                aria-label="Fechar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Pode fechar a página quando quiser. Para continuar exatamente de onde parou, basta
              abrir novamente este link:
            </p>
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-700 break-all">
              {window.location.href}
            </div>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={handleCopyCurrentUrl}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg"
              >
                {copiedLink ? (
                  <>
                    <Check className="w-4 h-4 text-teal-700" />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copiar link</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => setShowResumeModal(false)}
                className="px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg"
              >
                Continuar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Confirmação de envio */}
      {showSubmitConfirm && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <div className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <h3 className="text-base font-semibold text-slate-900">
                Concluir e enviar suas respostas?
              </h3>
              <button
                type="button"
                onClick={() => setShowSubmitConfirm(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
                aria-label="Fechar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              Você respondeu{' '}
              <strong className="font-mono tabular-nums text-slate-900">
                {totalAnswered} de {TOTAL_ONBOARDING_QUESTIONS}
              </strong>{' '}
              perguntas e enviou{' '}
              <strong className="font-mono tabular-nums text-slate-900">
                {attachments.length}
              </strong>{' '}
              arquivo(s). Se pulou algum item, não tem problema — podemos conversar sobre ele
              depois.
            </p>
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setShowSubmitConfirm(false)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg"
              >
                Voltar
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleConfirmSubmit()}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg disabled:opacity-60"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'Enviando...' : 'Enviar agora'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
