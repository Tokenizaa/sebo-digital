export default async function handler(req: any, res: any) {
  const projectUrl = "https://ftcwbdupqxejjgdvnhcy.supabase.co";
  const incoming = new URL(req.url || "/", "https://sebo-digital-eta.vercel.app");
  const path = incoming.pathname.replace(/^\/api\/?/, "");
  const target = projectUrl + "/functions/v1/sebo-onboarding/" + path + incoming.search;
  try {
    const chunks: Uint8Array[] = [];
    if (req.method !== "GET" && req.method !== "HEAD") {
      for await (const chunk of req) chunks.push(typeof chunk === "string" ? Buffer.from(chunk) : chunk);
    }
    const body = chunks.length ? Buffer.concat(chunks) : undefined;
    const headers: Record<string, string> = {};
    if (req.headers["content-type"]) headers["content-type"] = req.headers["content-type"];
    if (req.headers["accept"]) headers["accept"] = req.headers["accept"];
    const upstream = await fetch(target, {
      method: req.method,
      headers,
      body,
      redirect: "manual"
    });
    res.statusCode = upstream.status;
    upstream.headers.forEach((value, key) => {
      if (["content-type", "content-disposition", "cache-control", "x-content-type-options"].includes(key.toLowerCase())) {
        res.setHeader(key, value);
      }
    });
    const bytes = Buffer.from(await upstream.arrayBuffer());
    res.end(bytes);
  } catch (error) {
    console.error("Supabase onboarding proxy error:", error);
    res.status(502).json({ error: "Não foi possível conectar ao serviço de onboarding." });
  }
}
