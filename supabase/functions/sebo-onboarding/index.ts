const BUCKET = "sebo-onboarding-attachments";
const MAX_FILE = 15 * 1024 * 1024;
const ALLOWED = new Set([".pdf",".xlsx",".xls",".csv",".ods",".doc",".docx",".odt",".txt",".rtf",".png",".jpg",".jpeg",".webp",".heic"]);
const SUPABASE_URL = Deno.env.get("SUPABASE_URL") || "";
function getKey() {
  const legacy = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (legacy) return legacy;
  const raw = Deno.env.get("SUPABASE_SECRET_KEYS");
  if (raw) { try { const keys = JSON.parse(raw); if (keys.default) return keys.default; } catch {} }
  throw new Error("Chave administrativa do Supabase não configurada.");
}
const API_KEY = getKey();
function authHeaders(extra = {}) {
  const h = new Headers({ apikey: API_KEY, ...extra });
  if (API_KEY.startsWith("eyJ")) h.set("Authorization", "Bearer " + API_KEY);
  return h;
}
async function db(table, method, query = "", body, prefer = "") {
  const response = await fetch(SUPABASE_URL + "/rest/v1/" + table + (query ? "?" + query : ""), {
    method, headers: authHeaders({ "Content-Type": "application/json", ...(prefer ? { Prefer: prefer } : {}) }),
    body: body === undefined ? undefined : JSON.stringify(body)
  });
  const raw = await response.text();
  let data = null;
  try { data = raw ? JSON.parse(raw) : null; } catch { data = raw; }
  if (!response.ok) throw new Error((data && (data.message || data.error)) || raw || ("Supabase REST " + response.status));
  return data;
}
function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" } });
}
function fail(message, status = 400) { return json({ error: message }, status); }
function token() {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}
function validToken(value) {
  if (typeof value !== "string" || value.length < 16 || value.length > 128) return false;
  for (const c of value) if (!(/[A-Za-z0-9_-]/.test(c))) return false;
  return true;
}
function safeStep(value) {
  if (typeof value !== "string" || value.length < 1 || value.length > 50) return false;
  for (const c of value) if (!(/[a-z0-9_-]/.test(c))) return false;
  return true;
}
function countAnswered(answers) {
  let count = 0;
  for (const value of Object.values(answers || {})) {
    if (typeof value === "string" && value.trim()) count++;
    else if (Array.isArray(value) && value.some((v) => typeof v === "string" && v.trim())) count++;
  }
  return count;
}
function sanitizeAnswers(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return {};
  const clean = {};
  for (const [key, value] of Object.entries(input)) {
    if (!/^[a-z0-9_]{1,80}$/.test(key)) continue;
    if (typeof value === "string") clean[key] = value.slice(0, 12000);
    else if (Array.isArray(value)) clean[key] = value.filter((v) => typeof v === "string").slice(0, 40).map((v) => v.slice(0, 300));
  }
  return clean;
}
function mapAttachment(row) {
  return { id: row.id, sessionId: row.session_id, stepId: row.step_id, originalName: row.original_filename,
    mimeType: row.mime_type, sizeBytes: Number(row.size_bytes), note: row.note || "",
    uploadedAt: row.uploaded_at, lockedInOriginal: row.is_in_original_submission };
}
async function attachmentsFor(sessionId) {
  return (await db("onboarding_attachments", "GET", "session_id=eq." + sessionId + "&select=*&order=uploaded_at.asc")) || [];
}
function mapSession(row, attachmentRows = []) {
  return { id: row.id, shareToken: row.share_token, title: row.title, businessName: row.business_name || "", respondentName: row.respondent_name || "",
    respondentRole: row.respondent_role || "", respondentContact: row.respondent_contact || "", respondentEmail: row.respondent_email || "", respondentPhone: row.respondent_phone || row.respondent_contact || "", status: row.status,
    currentStepId: row.current_step_id, draftAnswers: row.draft_answers || {}, attachments: attachmentRows.map(mapAttachment),
    originalSubmission: row.original_submission || null, createdAt: row.created_at, updatedAt: row.updated_at, submittedAt: row.submitted_at };
}
async function getByToken(value) {
  const rows = await db("onboarding_sessions", "GET", "share_token=eq." + encodeURIComponent(value) + "&select=*&limit=1");
  return rows && rows[0] ? mapSession(rows[0], await attachmentsFor(rows[0].id)) : null;
}
async function getById(value) {
  const rows = await db("onboarding_sessions", "GET", "id=eq." + encodeURIComponent(value) + "&select=*&limit=1");
  return rows && rows[0] ? mapSession(rows[0], await attachmentsFor(rows[0].id)) : null;
}
async function createSession(input) {
  const now = new Date().toISOString();
  const rows = await db("onboarding_sessions", "POST", "select=*", {
    share_token: token(), title: String(input.title || "Onboarding do Sebo").trim().slice(0, 160),
    business_name: String(input.businessName || "").trim().slice(0, 180),
    respondent_email: String(input.respondentEmail || "").trim().slice(0, 180),
    respondent_phone: String(input.respondentPhone || "").trim().slice(0, 40),
    respondent_name: String(input.respondentName || "").trim().slice(0, 160),
    respondent_role: String(input.respondentRole || "").trim().slice(0, 120),
    respondent_contact: String(input.respondentContact || "").trim().slice(0, 160),
    current_step_id: "aquisicao", draft_answers: {}, status: "em_andamento", created_at: now, updated_at: now
  }, "return=representation");
  return mapSession(rows[0], []);
}
async function updateDraft(value, body) {
  const existing = await getByToken(value);
  if (!existing) return fail("Link de onboarding não encontrado.", 404);
  if (existing.status === "concluido") return fail("Este onboarding já foi concluído e enviado. As respostas originais estão preservadas.", 409);
  const patch = { updated_at: new Date().toISOString() };
  if (typeof body.businessName === "string") patch.business_name = body.businessName.trim().slice(0, 180);
  if (typeof body.respondentEmail === "string") patch.respondent_email = body.respondentEmail.trim().slice(0, 180);
  if (typeof body.respondentPhone === "string") patch.respondent_phone = body.respondentPhone.trim().slice(0, 40);
  if (typeof body.businessName === "string") patch.business_name = body.businessName.trim().slice(0, 180);
  if (typeof body.respondentEmail === "string") patch.respondent_email = body.respondentEmail.trim().slice(0, 180);
  if (typeof body.respondentPhone === "string") patch.respondent_phone = body.respondentPhone.trim().slice(0, 40);
  if (typeof body.respondentName === "string") patch.respondent_name = body.respondentName.trim().slice(0, 160);
  if (typeof body.respondentRole === "string") patch.respondent_role = body.respondentRole.trim().slice(0, 120);
  if (typeof body.respondentContact === "string") patch.respondent_contact = body.respondentContact.trim().slice(0, 160);
  if (safeStep(body.currentStepId)) patch.current_step_id = body.currentStepId;
  if (body.draftAnswers && typeof body.draftAnswers === "object") patch.draft_answers = { ...existing.draftAnswers, ...sanitizeAnswers(body.draftAnswers) };
  const rows = await db("onboarding_sessions", "PATCH", "share_token=eq." + encodeURIComponent(value) + "&select=*", patch, "return=representation");
  return json({ session: mapSession(rows[0], await attachmentsFor(rows[0].id)) });
}
async function submit(value, body) {
  const existing = await getByToken(value);
  if (!existing) return fail("Link de onboarding não encontrado.", 404);
  if (existing.status === "concluido") return json({ session: existing });
  const patch = {};
  if (typeof body.respondentName === "string") patch.respondent_name = body.respondentName.trim().slice(0, 160);
  if (typeof body.respondentRole === "string") patch.respondent_role = body.respondentRole.trim().slice(0, 120);
  if (typeof body.respondentContact === "string") patch.respondent_contact = body.respondentContact.trim().slice(0, 160);
  const answers = body.draftAnswers && typeof body.draftAnswers === "object" ? { ...existing.draftAnswers, ...sanitizeAnswers(body.draftAnswers) } : existing.draftAnswers;
  const now = new Date().toISOString();
  const original = { submittedAt: now, businessName: patch.business_name ?? existing.businessName,
    respondentName: patch.respondent_name ?? existing.respondentName,
    respondentRole: patch.respondent_role ?? existing.respondentRole,
    respondentContact: patch.respondent_contact ?? existing.respondentContact,
    respondentEmail: patch.respondent_email ?? existing.respondentEmail,
    respondentPhone: patch.respondent_phone ?? existing.respondentPhone,
    answers, attachments: existing.attachments.map((a) => ({ ...a, lockedInOriginal: true })) };
  await db("onboarding_attachments", "PATCH", "session_id=eq." + existing.id, { is_in_original_submission: true }, "return=minimal");
  Object.assign(patch, { draft_answers: answers, status: "concluido", submitted_at: now, original_submission: original, updated_at: now });
  const rows = await db("onboarding_sessions", "PATCH", "share_token=eq." + encodeURIComponent(value) + "&select=*", patch, "return=representation");
  return json({ session: mapSession(rows[0], await attachmentsFor(rows[0].id)) });
}
async function storageUpload(path, file) {
  const r = await fetch(SUPABASE_URL + "/storage/v1/object/" + BUCKET + "/" + path.split("/").map(encodeURIComponent).join("/"), {
    method: "POST", headers: authHeaders({ "Content-Type": file.type || "application/octet-stream", "x-upsert": "false" }), body: await file.arrayBuffer()
  });
  if (!r.ok) throw new Error("Falha ao armazenar arquivo: " + await r.text());
}
async function storageDelete(path) {
  const r = await fetch(SUPABASE_URL + "/storage/v1/object/" + BUCKET, {
    method: "DELETE", headers: authHeaders({ "Content-Type": "application/json" }), body: JSON.stringify({ prefixes: [path] })
  });
  if (!r.ok) throw new Error("Falha ao remover arquivo: " + await r.text());
}
async function storageDownload(path) {
  const r = await fetch(SUPABASE_URL + "/storage/v1/object/authenticated/" + BUCKET + "/" + path.split("/").map(encodeURIComponent).join("/"), { headers: authHeaders() });
  if (!r.ok) throw new Error("Arquivo não encontrado.");
  return r;
}
function safeName(name) {
  return String(name || "anexo").split("\r").join("_").split("\n").join("_").split('"').join("_").split("\\").join("_").slice(0, 180) || "anexo";
}
async function handleUpload(req, value) {
  if (!validToken(value)) return fail("Link de onboarding inválido.", 404);
  const session = await getByToken(value);
  if (!session) return fail("Link de onboarding não encontrado.", 404);
  if (session.status === "concluido") return fail("Este onboarding já foi concluído. Não é possível adicionar novos anexos.", 409);
  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File)) return fail("Selecione um arquivo para enviar.");
  if (file.size < 1 || file.size > MAX_FILE) return fail("Arquivo inválido ou maior que 15 MB.", 413);
  const originalName = file.name.slice(0, 200);
  const dot = originalName.lastIndexOf(".");
  const ext = dot >= 0 ? originalName.slice(dot).toLowerCase() : "";
  if (!ALLOWED.has(ext)) return fail("Tipo de arquivo não permitido.", 400);
  const stepRaw = String(form.get("stepId") || "geral");
  const stepId = safeStep(stepRaw) ? stepRaw : "geral";
  const note = String(form.get("note") || "").trim().slice(0, 400);
  const path = session.id + "/" + crypto.randomUUID() + ext;
  await storageUpload(path, file);
  try {
    const rows = await db("onboarding_attachments", "POST", "select=*", { session_id: session.id, step_id: stepId,
      original_filename: originalName, mime_type: file.type || "application/octet-stream", size_bytes: file.size,
      storage_path: path, note, is_in_original_submission: false }, "return=representation");
    await db("onboarding_sessions", "PATCH", "id=eq." + session.id, { updated_at: new Date().toISOString() }, "return=minimal");
    return json({ attachment: mapAttachment(rows[0]) }, 201);
  } catch (error) { await storageDelete(path).catch(() => {}); throw error; }
}
async function removeAttachment(value, attachmentId) {
  const session = await getByToken(value);
  if (!session) return fail("Link de onboarding não encontrado.", 404);
  if (session.status === "concluido") return fail("Onboarding concluído não permite remoção de anexos.", 409);
  const rows = await db("onboarding_attachments", "GET", "id=eq." + encodeURIComponent(attachmentId) + "&session_id=eq." + session.id + "&select=*&limit=1");
  const row = rows && rows[0];
  if (!row) return fail("Anexo não encontrado.", 404);
  if (row.is_in_original_submission) return fail("Este arquivo faz parte do envio original preservado e não pode ser removido.", 409);
  await storageDelete(row.storage_path);
  await db("onboarding_attachments", "DELETE", "id=eq." + row.id, undefined, "return=minimal");
  await db("onboarding_sessions", "PATCH", "id=eq." + session.id, { updated_at: new Date().toISOString() }, "return=minimal");
  return json({ ok: true });
}
async function downloadAttachment(row) {
  const stored = await storageDownload(row.storage_path);
  return new Response(await stored.arrayBuffer(), { status: 200, headers: {
    "Content-Type": "application/octet-stream", "X-Content-Type-Options": "nosniff",
    "Content-Disposition": "attachment; filename=\"" + safeName(row.original_filename) + "\"; filename*=UTF-8''" + encodeURIComponent(row.original_filename),
    "Cache-Control": "private, no-store"
  }});
}
async function listAdminSessions() {
  const sessions = await db("onboarding_sessions", "GET", "select=*&order=updated_at.desc");
  const all = await db("onboarding_attachments", "GET", "select=session_id");
  const counts = {};
  for (const item of all || []) counts[item.session_id] = (counts[item.session_id] || 0) + 1;
  return (sessions || []).map((s) => {
    const answers = s.status === "concluido" && s.original_submission ? s.original_submission.answers : s.draft_answers;
    return { id: s.id, shareToken: s.share_token, title: s.title, businessName: s.business_name || "", respondentName: s.respondent_name || "",
      respondentRole: s.respondent_role || "", respondentContact: s.respondent_contact || "", respondentEmail: s.respondent_email || "", respondentPhone: s.respondent_phone || s.respondent_contact || "", status: s.status,
      currentStepId: s.current_step_id, answeredCount: countAnswered(answers), attachmentCount: counts[s.id] || 0,
      hasOriginalSnapshot: !!s.original_submission, createdAt: s.created_at, updatedAt: s.updated_at, submittedAt: s.submitted_at };
  });
}
Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type", "Access-Control-Allow-Methods": "GET,POST,PUT,DELETE,OPTIONS" } });
  try {
    const url = new URL(req.url);
    const prefix = "/functions/v1/sebo-onboarding";
    const routeOverride = url.searchParams.get("route");
    let path = routeOverride || (url.pathname.startsWith(prefix) ? url.pathname.slice(prefix.length) : url.pathname);
    while (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
    const parts = path.split("/").filter(Boolean);
    const method = req.method;
    if (path === "/onboarding/public/start" && method === "POST") {
      const session = await createSession({ title: "Onboarding do Sebo", respondentRole: "Proprietária" });
      return json({ session }, 201);
    }
    if (parts[0] === "onboarding" && parts[1] === "session" && parts[2]) {
      const value = parts[2];
      if (!validToken(value)) return fail("Link de onboarding inválido.", 404);
      if (parts.length === 3 && method === "GET") {
        const session = await getByToken(value);
        return session ? json({ session }) : fail("Link de onboarding não encontrado.", 404);
      }
      if (parts.length === 3 && method === "PUT") return await updateDraft(value, await req.json().catch(() => ({})));
      if (parts[3] === "submit" && method === "POST") return await submit(value, await req.json().catch(() => ({})));
      if (parts[3] === "attachments" && parts.length === 4 && method === "POST") return await handleUpload(req, value);
      if (parts[3] === "attachments" && parts[4] && method === "DELETE") return await removeAttachment(value, parts[4]);
      if (parts[3] === "attachments" && parts[4] && method === "GET") {
        const session = await getByToken(value);
        if (!session) return fail("Link de onboarding não encontrado.", 404);
        const rows = await db("onboarding_attachments", "GET", "id=eq." + encodeURIComponent(parts[4]) + "&session_id=eq." + session.id + "&select=*&limit=1");
        return rows && rows[0] ? await downloadAttachment(rows[0]) : fail("Arquivo não encontrado.", 404);
      }
    }
    if (parts[0] === "admin" && parts[1] === "onboarding" && parts[2] === "sessions") {
      if (parts.length === 3 && method === "GET") return json({ sessions: await listAdminSessions() });
      if (parts.length === 3 && method === "POST") {
        const body = await req.json().catch(() => ({}));
        const title = typeof body.title === "string" && body.title.trim() ? body.title.trim() : "Onboarding do Sebo";
        const session = await createSession({ title, businessName: body.businessName, respondentName: body.respondentName, respondentRole: body.respondentRole, respondentContact: body.respondentContact, respondentEmail: body.respondentEmail, respondentPhone: body.respondentPhone });
        return json({ session }, 201);
      }
      if (parts[3] && parts.length === 4 && method === "GET") {
        const session = await getById(parts[3]);
        return session ? json({ session }) : fail("Sessão de onboarding não encontrada.", 404);
      }
      if (parts[3] && parts[4] === "reopen" && method === "POST") {
        const rows = await db("onboarding_sessions", "PATCH", "id=eq." + encodeURIComponent(parts[3]) + "&select=*", { status: "em_andamento", updated_at: new Date().toISOString() }, "return=representation");
        return rows && rows[0] ? json({ session: await getById(rows[0].id) }) : fail("Sessão de onboarding não encontrada.", 404);
      }
      if (parts[3] && parts[4] === "attachments" && parts[5] && method === "GET") {
        const rows = await db("onboarding_attachments", "GET", "id=eq." + encodeURIComponent(parts[5]) + "&session_id=eq." + encodeURIComponent(parts[3]) + "&select=*&limit=1");
        return rows && rows[0] ? await downloadAttachment(rows[0]) : fail("Anexo não encontrado.", 404);
      }
    }
    return fail("Endpoint não encontrado.", 404);
  } catch (error) {
    console.error("sebo-onboarding error:", error);
    return fail(error instanceof Error ? error.message : "Erro interno inesperado no servidor.", 500);
  }
});
