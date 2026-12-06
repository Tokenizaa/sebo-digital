import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileDown,
  FileSpreadsheet,
  FileText,
  Image as ImageIcon,
  Paperclip,
  Plus,
  RefreshCw,
  RotateCcw,
  X,
} from 'lucide-react';
import type {
  OnboardingSessionPublic,
  OnboardingSessionSummary,
} from '../../types/onboarding';
import {
  createAdminOnboardingSession,
  fetchAdminOnboardingSessionDetail,
  fetchAdminOnboardingSessions,
  getAdminAttachmentDownloadUrl,
  downloadAdminOnboardingAttachment,
  reopenAdminOnboardingSession,
} from './onboardingApi';
import {
  buildMarkdownExport,
  countTotalAnswered,
  formatDateTimePtBR,
  formatFileSize,
  getLegacyAnswers,
  getStepTitleById,
  ONBOARDING_STEPS,
  TOTAL_ONBOARDING_QUESTIONS,
} from './onboardingQuestions';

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

function buildShareUrl(shareToken: string): string {
  return `${window.location.origin}/onboarding/${encodeURIComponent(shareToken)}`;
}

function triggerTextDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

export function OnboardingAdminPanel() {
  const [sessions, setSessions] = useState<OnboardingSessionSummary[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [sessionsError, setSessionsError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<'todos' | 'em_andamento' | 'concluido'>('todos');

  const [selectedSession, setSelectedSession] = useState<OnboardingSessionPublic | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailViewMode, setDetailViewMode] = useState<'original' | 'draft'>('original');
  const [reopening, setReopening] = useState(false);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newTitle, setNewTitle] = useState('Onboarding inicial — Diagnóstico do Sebo');
  const [newName, setNewName] = useState('');
  const [newRole, setNewRole] = useState('Proprietária');
  const [newContact, setNewContact] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  const loadSessions = useCallback(async () => {
    setSessionsLoading(true);
    setSessionsError(null);
    try {
      const list = await fetchAdminOnboardingSessions();
      setSessions(list);
    } catch (err) {
      setSessionsError(
        err instanceof Error ? err.message : 'Não foi possível carregar os formulários.',
      );
    } finally {
      setSessionsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  async function handleCreateSession(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setCreateError(null);
    try {
      const created = await createAdminOnboardingSession({
        title: newTitle.trim() || 'Onboarding do Sebo',
        respondentName: newName,
        respondentRole: newRole,
        respondentContact: newContact,
      });
      setShowCreateModal(false);
      setNewName('');
      setNewContact('');
      await loadSessions();
      setSelectedSession(created);
      setDetailViewMode('draft');
    } catch (err) {
      setCreateError(err instanceof Error ? err.message : 'Não foi possível gerar o link.');
    } finally {
      setCreating(false);
    }
  }

  async function handleOpenSession(sessionId: string) {
    setDetailLoading(true);
    setSessionsError(null);
    try {
      const detail = await fetchAdminOnboardingSessionDetail(sessionId);
      setSelectedSession(detail);
      setDetailViewMode(detail.originalSubmission ? 'original' : 'draft');
    } catch (err) {
      setSessionsError(
        err instanceof Error ? err.message : 'Não foi possível abrir as respostas.',
      );
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleReopenSession(sessionId: string) {
    setReopening(true);
    setSessionsError(null);
    try {
      const updated = await reopenAdminOnboardingSession(sessionId);
      setSelectedSession(updated);
      await loadSessions();
    } catch (err) {
      setSessionsError(
        err instanceof Error ? err.message : 'Não foi possível reabrir o preenchimento.',
      );
    } finally {
      setReopening(false);
    }
  }

  async function handleCopyShareLink(shareToken: string) {
    const url = buildShareUrl(shareToken);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedToken(shareToken);
      window.setTimeout(() => setCopiedToken(null), 2000);
    } catch {
      setCopiedToken(null);
    }
  }

  const filteredSessions = useMemo(() => {
    if (statusFilter === 'todos') return sessions;
    return sessions.filter((s) => s.status === statusFilter);
  }, [sessions, statusFilter]);

  const completedTotal = useMemo(
    () => sessions.filter((s) => s.status === 'concluido').length,
    [sessions],
  );
  const totalFiles = useMemo(
    () => sessions.reduce((acc, s) => acc + s.attachmentCount, 0),
    [sessions],
  );

  // Session Detail View
  if (selectedSession) {
    const hasOriginal = selectedSession.originalSubmission !== null;
    const showingOriginal = detailViewMode === 'original' && hasOriginal;
    const displayedAnswers = showingOriginal
      ? selectedSession.originalSubmission!.answers
      : selectedSession.draftAnswers;
    const displayedAttachments = showingOriginal
      ? selectedSession.originalSubmission!.attachments
      : selectedSession.attachments;
    const answeredCount = countTotalAnswered(displayedAnswers);
    const shareUrl = buildShareUrl(selectedSession.shareToken);

    return (
      <div className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <button
            type="button"
            onClick={() => setSelectedSession(null)}
            className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-900 self-start"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Voltar para lista de onboardings</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                const md = buildMarkdownExport(
                  selectedSession,
                  showingOriginal ? 'original' : 'draft',
                );
                triggerTextDownload(
                  `onboarding-${selectedSession.id.slice(0, 8)}-${showingOriginal ? 'original' : 'rascunho'}.md`,
                  md,
                  'text/markdown;charset=utf-8',
                );
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Exportar Markdown</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const payload = showingOriginal
                  ? selectedSession.originalSubmission
                  : {
                      title: selectedSession.title,
                      status: selectedSession.status,
                      updatedAt: selectedSession.updatedAt,
                      businessName: selectedSession.businessName,
                      respondentName: selectedSession.respondentName,
                      respondentRole: selectedSession.respondentRole,
                      respondentContact: selectedSession.respondentContact,
                      respondentEmail: selectedSession.respondentEmail,
                      respondentPhone: selectedSession.respondentPhone,
                      answers: selectedSession.draftAnswers,
                      attachments: selectedSession.attachments,
                    };
                triggerTextDownload(
                  `onboarding-${selectedSession.id.slice(0, 8)}-${showingOriginal ? 'original' : 'rascunho'}.json`,
                  JSON.stringify(payload, null, 2),
                  'application/json;charset=utf-8',
                );
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap"
            >
              <FileDown className="w-3.5 h-3.5" />
              <span>Exportar JSON</span>
            </button>

            {selectedSession.status === 'concluido' && (
              <button
                type="button"
                disabled={reopening}
                onClick={() => void handleReopenSession(selectedSession.id)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg whitespace-nowrap disabled:opacity-60"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{reopening ? 'Reabrindo...' : 'Reabrir para complemento'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Session Header Summary */}
        <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span
                  className={
                    selectedSession.status === 'concluido'
                      ? 'font-medium text-teal-800'
                      : 'font-medium text-amber-700'
                  }
                >
                  {selectedSession.status === 'concluido' ? 'Concluído' : 'Em andamento'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {answeredCount}/{TOTAL_ONBOARDING_QUESTIONS} respondidas
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {displayedAttachments.length} anexo(s)
                </span>
                {selectedSession.submittedAt && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span>Enviado em {formatDateTimePtBR(selectedSession.submittedAt)}</span>
                  </>
                )}
              </div>
              <h1 className="text-xl sm:text-2xl font-bold text-slate-900">
                {selectedSession.title}
              </h1>
              <div className="text-sm text-slate-600 space-y-1">
                <div>Sebo: <span className="text-slate-900 font-medium">{selectedSession.businessName || 'Não informado'}</span></div>
                <div>Responsável: <span className="text-slate-900 font-medium">{selectedSession.respondentName || 'Aguardando preenchimento'}</span></div>
                <div className="text-xs text-slate-500">
                  {[selectedSession.respondentPhone || selectedSession.respondentContact, selectedSession.respondentEmail].filter(Boolean).join(' · ') || 'Contato não informado'}
                </div>
              </div>
            </div>

            {hasOriginal && (
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start shrink-0">
                <button
                  type="button"
                  onClick={() => setDetailViewMode('original')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    detailViewMode === 'original'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Envio original (imutável)
                </button>
                <button
                  type="button"
                  onClick={() => setDetailViewMode('draft')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    detailViewMode === 'draft'
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Versão atual
                </button>
              </div>
            )}
          </div>

          <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="text-xs text-slate-500 min-w-0">
              <span className="font-medium text-slate-700">Link compartilhável: </span>
              <span className="font-mono break-all">{shareUrl}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => void handleCopyShareLink(selectedSession.shareToken)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-lg whitespace-nowrap"
              >
                {copiedToken === selectedSession.shareToken ? (
                  <>
                    <Check className="w-3.5 h-3.5 text-teal-700" />
                    <span>Copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-3.5 h-3.5" />
                    <span>Copiar link</span>
                  </>
                )}
              </button>
              <a
                href={shareUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg whitespace-nowrap"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Abrir página</span>
              </a>
            </div>
          </div>
        </section>

        {/* All Attachments Quick Index */}
        {displayedAttachments.length > 0 && (
          <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
              <Paperclip className="w-4 h-4 text-teal-700" />
              <span>Arquivos anexados ({displayedAttachments.length})</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-xs text-slate-500">
                    <th className="py-2 pr-4 font-medium">Arquivo</th>
                    <th className="py-2 px-4 font-medium">Etapa</th>
                    <th className="py-2 px-4 font-medium text-right">Tamanho</th>
                    <th className="py-2 pl-4 font-medium text-right">Ação</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {displayedAttachments.map((file) => {
                    const FileIcon = getFileIcon(file.mimeType, file.originalName);
                    return (
                      <tr key={file.id}>
                        <td className="py-2.5 pr-4">
                          <div className="flex items-center gap-2">
                            <FileIcon className="w-4 h-4 text-slate-400 shrink-0" />
                            <div className="min-w-0">
                              <div className="text-slate-900 font-medium truncate">
                                {file.originalName}
                              </div>
                              {file.note && (
                                <div className="text-xs text-slate-500">{file.note}</div>
                              )}
                            </div>
                          </div>
                        </td>
                        <td className="py-2.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                          {getStepTitleById(file.stepId)}
                        </td>
                        <td className="py-2.5 px-4 text-xs font-mono tabular-nums text-slate-600 text-right whitespace-nowrap">
                          {formatFileSize(file.sizeBytes)}
                        </td>
                        <td className="py-2.5 pl-4 text-right whitespace-nowrap">
                          <button
                            type="button"
                            onClick={() => void downloadAdminOnboardingAttachment(selectedSession.id, file.id, file.originalName)}
                            className="inline-flex items-center gap-1.5 text-xs font-medium text-teal-700 hover:underline"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Baixar</span>
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        )}

        {/* Full Responses by Step (original preserved) */}
        <div className="space-y-5">
          {ONBOARDING_STEPS.map((step) => {
            const stepFiles = displayedAttachments.filter((a) => a.stepId === step.id);
            const noteVal = displayedAnswers[step.noteFieldId];
            return (
              <section
                key={step.id}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-5"
              >
                <div className="border-b border-slate-100 pb-3 flex items-baseline justify-between gap-4">
                  <h2 className="text-base font-semibold text-slate-900">
                    {step.number}. {step.shortTitle} — {step.title}
                  </h2>
                  {stepFiles.length > 0 && (
                    <span className="text-xs text-slate-500 font-mono tabular-nums whitespace-nowrap">
                      {stepFiles.length} anexo(s)
                    </span>
                  )}
                </div>

                <div className="space-y-4">
                  {step.questions.map((q) => {
                    const value = displayedAnswers[q.id];
                    return (
                      <div key={q.id} className="space-y-1">
                        <div className="text-xs font-medium text-slate-500">{q.label}</div>
                        {Array.isArray(value) && value.length > 0 ? (
                          <div className="text-sm text-slate-900 leading-relaxed">
                            {value.join(' · ')}
                          </div>
                        ) : typeof value === 'string' && value.trim().length > 0 ? (
                          <div className="text-sm text-slate-900 whitespace-pre-wrap leading-relaxed">
                            {value}
                          </div>
                        ) : (
                          <div className="text-sm text-slate-400 italic">Sem seleção</div>
                        )}
                      </div>
                    );
                  })}

                  {typeof noteVal === 'string' && noteVal.trim().length > 0 && (
                    <div className="pt-3 border-t border-slate-100 space-y-1">
                      <div className="text-xs font-medium text-slate-500">
                        Observação opcional da etapa
                      </div>
                      <div className="text-sm text-slate-900 whitespace-pre-wrap leading-relaxed">
                        {noteVal}
                      </div>
                    </div>
                  )}
                </div>
              </section>
            );
          })}

          {(() => {
            const legacy = getLegacyAnswers(displayedAnswers);
            if (legacy.length === 0) return null;
            return (
              <section className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="text-base font-semibold text-slate-900 border-b border-slate-100 pb-3">
                  Outras respostas preservadas (versão anterior)
                </h2>
                <div className="space-y-3">
                  {legacy.map((item) => (
                    <div key={item.key} className="space-y-0.5">
                      <div className="text-xs font-mono text-slate-500">{item.key}</div>
                      <div className="text-sm text-slate-900 whitespace-pre-wrap">
                        {Array.isArray(item.value) ? item.value.join(' · ') : item.value}
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })()}
        </div>
      </div>
    );
  }

  // Sessions List View
  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Onboarding do Sebo
          </h1>
          <p className="text-sm text-slate-600 max-w-3xl">
            Gere um link exclusivo para enviar à pessoa responsável pelo sebo. Ela preenche as 9 etapas
            no próprio ritmo, anexa planilhas ou fotos e, ao concluir, as respostas originais
            ficam preservadas aqui para análise de requisitos.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Plus className="w-4 h-4" />
          <span>Gerar link personalizado</span>
        </button>
      </div>

      {/* Direct Public Route Card */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1 min-w-0">
          <div className="text-xs font-medium text-teal-800">
            Página pública independente (acesso direto, sem login)
          </div>
          <div className="font-mono text-sm text-slate-900 break-all">
            {`${window.location.origin}/onboarding`}
          </div>
          <p className="text-xs text-slate-500">
            Ao abrir este endereço, a proprietária recebe automaticamente uma sessão isolada — sem
            acesso ao painel administrativo e sem ver respostas de outras pessoas.
          </p>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => {
              void navigator.clipboard
                .writeText(`${window.location.origin}/onboarding`)
                .then(() => {
                  setCopiedToken('__direct_public__');
                  window.setTimeout(() => setCopiedToken(null), 2000);
                });
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-slate-700 bg-slate-50 border border-slate-200 hover:bg-slate-100 rounded-lg whitespace-nowrap"
          >
            {copiedToken === '__direct_public__' ? (
              <>
                <Check className="w-3.5 h-3.5 text-teal-700" />
                <span>Link copiado</span>
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                <span>Copiar /onboarding</span>
              </>
            )}
          </button>
          <a
            href="/onboarding"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-lg whitespace-nowrap"
          >
            <ExternalLink className="w-3.5 h-3.5" />
            <span>Abrir página</span>
          </a>
        </div>
      </section>

      {/* Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Links criados</div>
          <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-900">
            {sessions.length}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Concluídos</div>
          <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-900">
            {completedTotal}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs text-slate-500">Arquivos anexados</div>
          <div className="mt-1 text-2xl font-semibold font-mono tabular-nums text-slate-900">
            {totalFiles}
          </div>
        </div>
      </div>

      {sessionsError && (
        <div className="p-3.5 bg-red-50 border border-red-200 text-red-800 rounded-xl text-sm flex items-start gap-2.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{sessionsError}</span>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-4">
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto max-w-full">
          {(
            [
              { id: 'todos', label: 'Todos' },
              { id: 'em_andamento', label: 'Em andamento' },
              { id: 'concluido', label: 'Concluídos' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                statusFilter === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={sessionsLoading}
          onClick={() => void loadSessions()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white border border-slate-200 rounded-lg"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${sessionsLoading ? 'animate-spin' : ''}`} />
          <span>Atualizar</span>
        </button>
      </div>

      {/* Table / Empty State */}
      {sessionsLoading && sessions.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-8 space-y-3">
          <div className="h-4 w-full bg-slate-100 rounded animate-pulse" />
          <div className="h-4 w-5/6 bg-slate-100 rounded animate-pulse" />
        </div>
      ) : filteredSessions.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-12 text-center space-y-4">
          <div className="space-y-1">
            <h2 className="text-base font-semibold text-slate-900">
              {sessions.length === 0
                ? 'Nenhum link de onboarding gerado ainda'
                : 'Nenhum formulário encontrado neste filtro'}
            </h2>
            <p className="text-sm text-slate-600 max-w-md mx-auto">
              {sessions.length === 0
                ? 'Crie o primeiro link compartilhável para enviar à proprietária do sebo pelo WhatsApp ou e-mail.'
                : 'Altere o filtro acima ou gere um novo link de preenchimento.'}
            </p>
          </div>
          {sessions.length === 0 && (
            <button
              type="button"
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg"
            >
              <Plus className="w-4 h-4" />
              <span>Criar primeiro link compartilhável</span>
            </button>
          )}
        </div>
      ) : (
        <>
        <div className="md:hidden space-y-3">
          {filteredSessions.map((item) => {
            const pct = Math.round((item.answeredCount / TOTAL_ONBOARDING_QUESTIONS) * 100);
            const contact = [item.respondentPhone || item.respondentContact, item.respondentEmail].filter(Boolean).join(" · ");
            return (
              <article key={item.id} className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-1">
                    <h3 className="text-sm font-semibold text-slate-900 break-words">{item.title}</h3>
                    <p className="text-xs text-slate-500">{item.businessName || "Sebo não identificado"}</p>
                  </div>
                  <span className={`text-[11px] font-semibold whitespace-nowrap ${item.status === "concluido" ? "text-teal-800" : "text-amber-700"}`}>
                    {item.status === "concluido" ? "Concluído" : "Em andamento"}
                  </span>
                </div>
                <div className="rounded-lg bg-slate-50 p-3 space-y-1.5">
                  <div className="text-[11px] uppercase tracking-wide font-semibold text-slate-500">Preenchido por</div>
                  <div className="text-sm font-medium text-slate-900">{item.respondentName || "Aguardando identificação"}</div>
                  <div className="text-xs text-slate-600 break-words">{contact || "Contato não informado"}</div>
                </div>
                <div className="flex items-center justify-between gap-3 text-xs text-slate-500">
                  <span className="font-mono tabular-nums">{pct}% · {item.answeredCount}/{TOTAL_ONBOARDING_QUESTIONS} respostas</span>
                  <span>{item.attachmentCount} anexo(s)</span>
                </div>
                <div className="h-1.5 rounded-full bg-slate-100 overflow-hidden"><div className="h-full rounded-full bg-teal-700" style={{ width: `${pct}%` }} /></div>
                <div className="text-[11px] text-slate-400">Atualizado em {formatDateTimePtBR(item.updatedAt)}</div>
                <div className="grid grid-cols-2 gap-2 pt-1">
                  <button type="button" onClick={() => void handleCopyShareLink(item.shareToken)} className="inline-flex items-center justify-center gap-1.5 px-3 py-2.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg">
                    {copiedToken === item.shareToken ? <><Check className="w-3.5 h-3.5 text-teal-700" /><span>Copiado</span></> : <><Copy className="w-3.5 h-3.5" /><span>Copiar link</span></>}
                  </button>
                  <button type="button" disabled={detailLoading} onClick={() => void handleOpenSession(item.id)} className="px-3 py-2.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg disabled:opacity-60">
                    {detailLoading ? "Abrindo..." : "Ver respostas"}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
        <div className="hidden md:block bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-xs font-medium text-slate-600">
                  <th className="py-3 px-5">Formulário</th>
                  <th className="py-3 px-4">Preenchido por / contato</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Progresso</th>
                  <th className="py-3 px-4 text-right">Anexos</th>
                  <th className="py-3 px-4">Atualizado em</th>
                  <th className="py-3 px-5 text-right">Ações</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredSessions.map((item) => {
                  const pct = Math.round(
                    (item.answeredCount / TOTAL_ONBOARDING_QUESTIONS) * 100,
                  );
                  return (
                    <tr key={item.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5">
                        <div className="font-medium text-slate-900">{item.title}</div>
                        <div className="text-xs text-slate-500">
                          {item.businessName || 'Sebo não identificado'}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 min-w-[190px]">
                        <div className="text-sm font-medium text-slate-800">{item.respondentName || 'Aguardando identificação'}</div>
                        <div className="text-xs text-slate-500 break-words">{[item.respondentPhone || item.respondentContact, item.respondentEmail].filter(Boolean).join(' · ') || 'Contato não informado'}</div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs font-medium">
                        <span
                          className={
                            item.status === 'concluido' ? 'text-teal-800' : 'text-amber-700'
                          }
                        >
                          {item.status === 'concluido' ? 'Concluído' : 'Em andamento'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                        {pct}% ({item.answeredCount}/{TOTAL_ONBOARDING_QUESTIONS})
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono tabular-nums text-xs text-slate-700 whitespace-nowrap">
                        {item.attachmentCount}
                      </td>
                      <td className="py-3.5 px-4 text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap">
                        {formatDateTimePtBR(item.updatedAt)}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => void handleCopyShareLink(item.shareToken)}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-md"
                          >
                            {copiedToken === item.shareToken ? (
                              <>
                                <Check className="w-3.5 h-3.5 text-teal-700" />
                                <span>Copiado</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3.5 h-3.5" />
                                <span>Copiar link</span>
                              </>
                            )}
                          </button>
                          <button
                            type="button"
                            disabled={detailLoading}
                            onClick={() => void handleOpenSession(item.id)}
                            className="px-2.5 py-1.5 text-xs font-medium text-teal-800 bg-teal-50 hover:bg-teal-100 rounded-md"
                          >
                            Ver respostas
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
        </>
      )}

      {/* Create Share Link Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 flex items-center justify-center p-4">
          <form
            onSubmit={handleCreateSession}
            className="bg-white border border-slate-200 rounded-xl max-w-md w-full p-6 space-y-4"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  Novo link de onboarding
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  O link gerado dá acesso somente ao questionário da proprietária.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
                aria-label="Fechar"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {createError && (
              <div className="p-2.5 bg-red-50 border border-red-200 text-red-800 rounded-lg text-xs">
                {createError}
              </div>
            )}

            <div className="space-y-3">
              <div className="space-y-1">
                <label htmlFor="new-title" className="block text-xs font-medium text-slate-700">
                  Identificação do formulário
                </label>
                <input
                  id="new-title"
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <div className="space-y-1">
                <label htmlFor="new-name" className="block text-xs font-medium text-slate-700">
                  Nome da proprietária (opcional)
                </label>
                <input
                  id="new-name"
                  type="text"
                  value={newName}
                  onChange={(e) => setNewName(e.target.value)}
                  placeholder="Ela também poderá preencher ao abrir"
                  className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label htmlFor="new-role" className="block text-xs font-medium text-slate-700">
                    Função (opcional)
                  </label>
                  <input
                    id="new-role"
                    type="text"
                    value={newRole}
                    onChange={(e) => setNewRole(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
                <div className="space-y-1">
                  <label htmlFor="new-contact" className="block text-xs font-medium text-slate-700">
                    Contato (opcional)
                  </label>
                  <input
                    id="new-contact"
                    type="text"
                    value={newContact}
                    onChange={(e) => setNewContact(e.target.value)}
                    placeholder="WhatsApp / e-mail"
                    className="w-full px-3 py-2 text-sm border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-600"
                  />
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={creating}
                className="px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg disabled:opacity-60"
              >
                {creating ? 'Gerando...' : 'Gerar link compartilhável'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
