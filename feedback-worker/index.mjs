// Emails the feedback that people send from the apps to the developer, with Resend. It keeps and logs nothing.

const APPS = {
    makdous: { name: "Makdous", sites: ["https://meal-planner-af799.web.app", "https://meal-planner-af799.firebaseapp.com"] },
    nxttask: { name: "NxtTask", sites: ["https://task-breaker.pages.dev"] },
    radio: { name: "Syrian Radio", sites: ["https://syrian-radio.pages.dev"] },
    matmoura: { name: "Matmoura", sites: ["https://matm0ura.github.io"] },
    safha: { name: "Safha", sites: ["https://ramialkhateeb.github.io"] }
};
const SITES = new Set(Object.values(APPS).flatMap(app => app.sites));
const KINDS = { problem: "Problem", idea: "Idea", other: "Message" };
const DETAILS = { version: "Version", page: "Page", device: "Device", screen: "Screen", language: "Language" };

const MAX_BODY = 20_000, MAX_TEXT = 2000;
// One address only: no spaces, commas or brackets, so nobody else can be put into Reply-To.
const EMAIL = /^[^\s@,;:<>()"[\]\\]+@[^\s@,;:<>()"[\]\\]+\.[^\s@,;:<>()"[\]\\]+$/;
// Without letters and digits that are easily mixed up.
const LETTERS = "23456789ABCDEFGHJKMNPQRSTUVWXYZ";

const oneLine = (value, max) => (typeof value === "string" ? value : "").replace(/[\p{Cc}\p{Cf}\u2028\u2029]+/gu, " ").trim().slice(0, max);

export default {
    async fetch(request, env) {
        const origin = request.headers.get("Origin");
        if (!SITES.has(origin)) return new Response("Not allowed", { status: 403 });
        const headers = {
            "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "POST", "Access-Control-Allow-Headers": "Content-Type",
            "Access-Control-Max-Age": "86400", "Vary": "Origin", "Cache-Control": "no-store"
        };
        const answer = (status, body) => Response.json(body, { status, headers });

        if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
        if (request.method !== "POST") return answer(405, { error: "method" });

        const visitor = request.headers.get("CF-Connecting-IP") ?? "unknown";
        if (!(await env.PER_VISITOR.limit({ key: visitor })).success) return answer(429, { error: "too_many" });

        if (Number(request.headers.get("Content-Length")) > MAX_BODY) return answer(413, { error: "too_long" });
        const raw = await request.text();
        if (raw.length > MAX_BODY) return answer(413, { error: "too_long" });
        let sent;
        try { sent = JSON.parse(raw); } catch { return answer(400, { error: "json" }); }

        const app = typeof sent?.app === "string" && Object.hasOwn(APPS, sent.app) ? APPS[sent.app] : null;
        if (!app?.sites.includes(origin)) return answer(400, { error: "app" });
        const kind = typeof sent.kind === "string" && Object.hasOwn(KINDS, sent.kind) ? KINDS[sent.kind] : null;
        if (!kind) return answer(400, { error: "kind" });
        const text = typeof sent.text === "string" ? sent.text.replace(/\r\n?/g, "\n").trim() : "";
        if (text.length < 3) return answer(400, { error: "text" });
        if (text.length > MAX_TEXT) return answer(413, { error: "too_long" });
        const email = typeof sent.email === "string" ? sent.email.trim() : "";
        if (email && (email.length > 200 || !EMAIL.test(email))) return answer(400, { error: "email" });

        // The same message sent again (the answer got lost on the way) has the same number, and Resend sends it only once.
        const id = oneLine(sent.id, 60);
        const hash = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(JSON.stringify([id, sent.app, kind, text, email]))));
        const number = Array.from(hash.slice(0, 6), byte => LETTERS[byte % LETTERS.length]).join("");
        const key = Array.from(hash, byte => byte.toString(16).padStart(2, "0")).join("");

        // A field people don't see. Only a program fills it in, and it is told that all went well.
        if (sent.website) return answer(200, { number });

        if (!(await env.EVERYONE.limit({ key: "all" })).success) return answer(429, { error: "too_many" });
        if (!env.RESEND_API_KEY || !env.FEEDBACK_TO) {
            console.error("The secrets RESEND_API_KEY and FEEDBACK_TO are not both set");
            return answer(503, { error: "not_set_up" });
        }

        const about = [["App", app.name]];
        for (const [name, title] of Object.entries(DETAILS)) {
            const value = oneLine(sent.details?.[name], 150);
            if (value) about.push([title, value]);
        }
        const start = oneLine(text, 1000), title = [...start].slice(0, 60).join("");
        const mail = {
            from: `${app.name} feedback <${env.FEEDBACK_FROM || "onboarding@resend.dev"}>`,
            to: [env.FEEDBACK_TO],
            subject: `[${app.name}] ${kind} ${number}: ${title}${title.length < start.length ? "…" : ""}`,
            text: `${text}\n\n----------\n${about.map(([name, value]) => `${name}: ${value}`).join("\n")}\nNumber: ${number}\n${email ? `Reply to: ${email}` : "No address given, so this can't be answered."}`,
            ...(email && { reply_to: email })
        };
        let response;
        try {
            response = await fetch("https://api.resend.com/emails", {
                method: "POST",
                headers: { "Authorization": `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json", "Idempotency-Key": key },
                body: JSON.stringify(mail),
                signal: AbortSignal.timeout(12_000)
            });
        } catch {
            console.error("Resend did not answer");
            return answer(502, { error: "email" });
        }
        if (response.ok) return answer(200, { number });
        // Only the kind of error: Resend's own words can hold the address.
        const problem = await response.json().catch(() => null);
        console.error(`Resend refused: ${response.status} ${oneLine(problem?.name, 60)}`);
        return response.status === 429 ? answer(429, { error: "too_many" }) : answer(502, { error: "email" });
    }
};
