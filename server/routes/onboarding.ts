import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import {
  addAttachmentByToken,
  createOnboardingSession,
  findAttachmentForAdmin,
  findAttachmentForToken,
  getSessionById,
  getSessionByToken,
  listOnboardingSessions,
  removeAttachmentByToken,
  reopenSessionById,
  submitSessionByToken,
  updateDraftByToken,
  UPLOADS_DIR,
} from '../services/onboardingStore.ts';

const ALLOWED_EXTENSIONS = new Set([
  '.pdf',
  '.xlsx',
  '.xls',
  '.csv',
  '.ods',
  '.doc',
  '.docx',
  '.odt',
  '.txt',
  '.rtf',
  '.png',
  '.jpg',
  '.jpeg',
  '.webp',
  '.heic',
]);

const MAX_FILE_SIZE_BYTES = 15 * 1024 * 1024; // 15 MB

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : '';
    cb(null, `${crypto.randomUUID()}${safeExt}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_EXTENSIONS.has(ext)) {
      cb(
        new Error(
          'Tipo de arquivo não permitido. Envie planilhas (XLSX, XLS, CSV, ODS), documentos (PDF, DOC, DOCX, TXT) ou imagens (PNG, JPG, WEBP).',
        ),
      );
      return;
    }
    cb(null, true);
  },
});

function sanitizeDownloadFilename(name: string): string {
  return name.replace(/[\r\n"\\]/g, '_').slice(0, 180) || 'anexo';
}

function isValidTokenParam(token: string): boolean {
  return /^[A-Za-z0-9_-]{16,128}$/.test(token);
}

export const onboardingRouter = Router();

// ============================================================================
// 1. ROTAS PÚBLICAS DO ONBOARDING (ESCOPO ISOLADO POR SESSÃO/TOKEN)
// ============================================================================

onboardingRouter.post('/onboarding/public/start', (_req, res) => {
  const session = createOnboardingSession({
    title: 'Onboarding do Sebo',
    respondentRole: 'Proprietária',
  });
  res.status(201).json({ session });
});

onboardingRouter.get('/onboarding/session/:token', (req, res) => {
  const { token } = req.params;
  if (!isValidTokenParam(token)) {
    res.status(404).json({ error: 'Link de onboarding inválido.' });
    return;
  }

  const session = getSessionByToken(token);
  if (!session) {
    res.status(404).json({ error: 'Link de onboarding não encontrado.' });
    return;
  }

  res.json({ session });
});

onboardingRouter.put('/onboarding/session/:token', (req, res) => {
  const { token } = req.params;
  if (!isValidTokenParam(token)) {
    res.status(404).json({ error: 'Link de onboarding inválido.' });
    return;
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const result = updateDraftByToken(token, {
    businessName: typeof body.businessName === 'string' ? body.businessName : undefined,
    respondentName: typeof body.respondentName === 'string' ? body.respondentName : undefined,
    respondentRole: typeof body.respondentRole === 'string' ? body.respondentRole : undefined,
    respondentContact:
      typeof body.respondentContact === 'string' ? body.respondentContact : undefined,
    respondentEmail: typeof body.respondentEmail === 'string' ? body.respondentEmail : undefined,
    respondentPhone: typeof body.respondentPhone === 'string' ? body.respondentPhone : undefined,
    currentStepId: typeof body.currentStepId === 'string' ? body.currentStepId : undefined,
    draftAnswers:
      body.draftAnswers && typeof body.draftAnswers === 'object'
        ? (body.draftAnswers as Record<string, string | string[]>)
        : undefined,
  });

  if (result.error) {
    res.status(result.status ?? 400).json({ error: result.error });
    return;
  }

  res.json({ session: result.session });
});

onboardingRouter.post('/onboarding/session/:token/submit', (req, res) => {
  const { token } = req.params;
  if (!isValidTokenParam(token)) {
    res.status(404).json({ error: 'Link de onboarding inválido.' });
    return;
  }

  const body = (req.body ?? {}) as Record<string, unknown>;
  const result = submitSessionByToken(token, {
    businessName: typeof body.businessName === 'string' ? body.businessName : undefined,
    respondentName: typeof body.respondentName === 'string' ? body.respondentName : undefined,
    respondentRole: typeof body.respondentRole === 'string' ? body.respondentRole : undefined,
    respondentContact:
      typeof body.respondentContact === 'string' ? body.respondentContact : undefined,
    respondentEmail: typeof body.respondentEmail === 'string' ? body.respondentEmail : undefined,
    respondentPhone: typeof body.respondentPhone === 'string' ? body.respondentPhone : undefined,
    draftAnswers:
      body.draftAnswers && typeof body.draftAnswers === 'object'
        ? (body.draftAnswers as Record<string, string | string[]>)
        : undefined,
  });

  if (result.error) {
    res.status(result.status ?? 400).json({ error: result.error });
    return;
  }

  res.json({ session: result.session });
});

onboardingRouter.post(
  '/onboarding/session/:token/attachments',
  upload.single('file'),
  (req, res) => {
    const token = String(req.params.token ?? '');
    const uploadedFile = req.file;

    if (!isValidTokenParam(token)) {
      if (uploadedFile && fs.existsSync(uploadedFile.path)) {
        fs.unlinkSync(uploadedFile.path);
      }
      res.status(404).json({ error: 'Link de onboarding inválido.' });
      return;
    }

    if (!uploadedFile) {
      res.status(400).json({ error: 'Selecione um arquivo para enviar.' });
      return;
    }

    const body = (req.body ?? {}) as Record<string, unknown>;
    const stepId = typeof body.stepId === 'string' ? body.stepId : 'geral';
    const note = typeof body.note === 'string' ? body.note : '';

    // Corrige possível codificação latin1 em nomes de arquivos multipart com acentos
    const decodedOriginalName = Buffer.from(uploadedFile.originalname, 'latin1').toString('utf8');

    const result = addAttachmentByToken(token, {
      stepId,
      originalName: decodedOriginalName,
      storedFilename: uploadedFile.filename,
      mimeType: uploadedFile.mimetype,
      sizeBytes: uploadedFile.size,
      note,
    });

    if (result.error) {
      if (fs.existsSync(uploadedFile.path)) {
        fs.unlinkSync(uploadedFile.path);
      }
      res.status(result.status ?? 400).json({ error: result.error });
      return;
    }

    res.status(201).json({ attachment: result.attachment });
  },
);

onboardingRouter.delete('/onboarding/session/:token/attachments/:attachmentId', (req, res) => {
  const { token, attachmentId } = req.params;
  if (!isValidTokenParam(token)) {
    res.status(404).json({ error: 'Link de onboarding inválido.' });
    return;
  }

  const result = removeAttachmentByToken(token, attachmentId);
  if (result.error) {
    res.status(result.status ?? 400).json({ error: result.error });
    return;
  }

  res.json({ ok: true });
});

onboardingRouter.get('/onboarding/session/:token/attachments/:attachmentId', (req, res) => {
  const { token, attachmentId } = req.params;
  if (!isValidTokenParam(token)) {
    res.status(404).json({ error: 'Link de onboarding inválido.' });
    return;
  }

  const found = findAttachmentForToken(token, attachmentId);
  if (!found) {
    res.status(404).json({ error: 'Arquivo não encontrado.' });
    return;
  }

  const safeName = sanitizeDownloadFilename(found.attachment.originalName);
  res.setHeader('Content-Type', 'application/octet-stream');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(found.attachment.originalName)}`,
  );
  res.sendFile(found.filePath);
});

// ============================================================================
// 2. ROTAS ADMINISTRATIVAS (/api/admin/onboarding/*)
// ============================================================================

onboardingRouter.get('/admin/onboarding/sessions', (_req, res) => {
  res.json({ sessions: listOnboardingSessions() });
});

onboardingRouter.post('/admin/onboarding/sessions', (req, res) => {
  const body = (req.body ?? {}) as Record<string, unknown>;
  const title =
    typeof body.title === 'string' && body.title.trim().length > 0
      ? body.title.trim()
      : 'Onboarding do Sebo';
  const businessName = typeof body.businessName === 'string' ? body.businessName : '';
  const respondentName = typeof body.respondentName === 'string' ? body.respondentName : '';
  const respondentRole = typeof body.respondentRole === 'string' ? body.respondentRole : '';
  const respondentContact =
    typeof body.respondentContact === 'string' ? body.respondentContact : '';
  const respondentEmail = typeof body.respondentEmail === 'string' ? body.respondentEmail : '';
  const respondentPhone = typeof body.respondentPhone === 'string' ? body.respondentPhone : '';

  const session = createOnboardingSession({
    title,
    businessName,
    respondentName,
    respondentRole,
    respondentContact,
    respondentEmail,
    respondentPhone,
  });

  res.status(201).json({ session });
});

onboardingRouter.get('/admin/onboarding/sessions/:id', (req, res) => {
  const session = getSessionById(String(req.params.id ?? ''));
  if (!session) {
    res.status(404).json({ error: 'Sessão de onboarding não encontrada.' });
    return;
  }
  res.json({ session });
});

onboardingRouter.post('/admin/onboarding/sessions/:id/reopen', (req, res) => {
  const session = reopenSessionById(String(req.params.id ?? ''));
  if (!session) {
    res.status(404).json({ error: 'Sessão de onboarding não encontrada.' });
    return;
  }
  res.json({ session });
});

onboardingRouter.get(
  '/admin/onboarding/sessions/:id/attachments/:attachmentId',
  (req, res) => {
    const found = findAttachmentForAdmin(
      String(req.params.id ?? ''),
      String(req.params.attachmentId ?? ''),
    );
    if (!found) {
      res.status(404).json({ error: 'Anexo não encontrado.' });
      return;
    }

    const safeName = sanitizeDownloadFilename(found.attachment.originalName);
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${safeName}"; filename*=UTF-8''${encodeURIComponent(found.attachment.originalName)}`,
    );
    res.sendFile(found.filePath);
  },
);
