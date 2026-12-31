import test from "node:test";
import assert from "node:assert/strict";
import worker from "./index.mjs";

const SITE = "https://task-breaker.pages.dev";
const good = { id: "a1", app: "nxttask", kind: "problem", text: "The timer stops\nwhen I lock the phone", email: "", details: { version: "2.6.0", page: "/week", device: "iPhone · Safari 27" } };
const limit = success => ({ limit: async () => ({ success }) });
const env = (more = {}) => ({ RESEND_API_KEY: "test-key", FEEDBACK_TO: "dev@example.com", PER_VISITOR: limit(true), EVERYONE: limit(true), ...more });

/** Sends it to the Worker with a stand-in for Resend, and gives the answer and what Resend was asked. */
async function send(body, { origin = SITE, method = "POST", settings = {}, resend = () => Response.json({ id: "1" }) } = {}) {
    const mails = [], logs = [], real = globalThis.fetch, realError = console.error;
    globalThis.fetch = async (url, init) => { mails.push({ url, headers: init.headers, ...JSON.parse(init.body) }); return resend(); };
    console.error = line => logs.push(line);
    try {
        const response = await worker.fetch(new Request("https://worker.test/", {
            method, headers: origin ? { Origin: origin } : {}, body: method === "POST" ? typeof body === "string" ? body : JSON.stringify(body) : undefined
        }), env(settings));
        const text = await response.text();
        return { status: response.status, headers: response.headers, body: text.startsWith("{") ? JSON.parse(text) : text, mails, logs };
    } finally { globalThis.fetch = real; console.error = realError; }
}

test("a message is emailed with the app, a number and the details", async () => {
    const { status, body, mails: [mail], headers } = await send(good);
    assert.equal(status, 200);
    assert.match(body.number, /^[2-9A-HJ-NP-Z]{6}$/);
    assert.equal(headers.get("Access-Control-Allow-Origin"), SITE);
    assert.deepEqual(mail.to, ["dev@example.com"]);
    assert.equal(mail.subject, `[NxtTask] Problem ${body.number}: The timer stops when I lock the phone`);
    assert.ok(mail.text.startsWith(good.text));
    for (const line of ["Version: 2.6.0", "Page: /week", "Device: iPhone · Safari 27", "No address given"]) assert.ok(mail.text.includes(line), line);
    assert.equal("reply_to" in mail, false);
    assert.equal("html" in mail, false);
});

test("Reply goes to the person who left an address", async () => {
    const { mails: [mail] } = await send({ ...good, email: " sam@example.com " });
    assert.equal(mail.reply_to, "sam@example.com");
});

test("the same message sent again keeps its number and key, another one does not", async () => {
    const [a, b, c] = [await send(good), await send(good), await send({ ...good, id: "a2" })];
    assert.equal(a.body.number, b.body.number);
    assert.equal(a.mails[0].headers["Idempotency-Key"], b.mails[0].headers["Idempotency-Key"]);
    assert.notEqual(a.mails[0].headers["Idempotency-Key"], c.mails[0].headers["Idempotency-Key"]);
});

test("only the apps' own sites, each for itself", async () => {
    for (const origin of [null, "https://evil.example", "http://task-breaker.pages.dev", "https://task-breaker.pages.dev.evil.example"])
        assert.equal((await send(good, { origin })).status, 403);
    const other = await send(good, { origin: "https://syrian-radio.pages.dev" });
    assert.equal(other.status, 400);
    assert.equal(other.mails.length, 0);
});

test("the browser's question first, and no other methods", async () => {
    const asked = await send(null, { method: "OPTIONS" });
    assert.equal(asked.status, 204);
    assert.equal(asked.headers.get("Access-Control-Allow-Headers"), "Content-Type");
    assert.equal((await send(null, { method: "GET" })).status, 405);
});

test("what is not a proper message is refused and not emailed", async () => {
    const cases = [["{", 400], ["null", 400], ["[]", 400], [{ ...good, app: "constructor" }, 400], [{ ...good, app: ["nxttask"] }, 400], [{ ...good, kind: "toString" }, 400],
        [{ ...good, text: "  a " }, 400], [{ ...good, text: 5 }, 400], [{ ...good, text: "x".repeat(2001) }, 413], ["x".repeat(20_001), 413]];
    for (const email of ["nobody", "a@b", "a@b.c, d@e.f", "A <a@b.c>", "a@b.c\nBcc: d@e.f", `${"a".repeat(200)}@b.c`]) cases.push([{ ...good, email }, 400]);
    for (const [body, status] of cases) {
        const got = await send(body);
        assert.equal(got.status, status, JSON.stringify(body).slice(0, 80));
        assert.equal(got.mails.length, 0);
    }
});

test("line breaks can't add to the subject or the details, and unknown details are left out", async () => {
    const { mails: [mail] } = await send({ ...good, text: "Hi\r\nBcc: x@y.z", details: { version: "1\nReply to: x@y.z", secret: "abc", page: { a: 1 } } });
    assert.ok(!/[\r\n]/.test(mail.subject));
    assert.ok(mail.text.includes("Version: 1 Reply to: x@y.z"));
    assert.ok(!mail.text.includes("abc") && !mail.text.includes("Page:"));
});

test("a long first line is cut without breaking an emoji", async () => {
    const { mails: [mail] } = await send({ ...good, text: "😀".repeat(70) });
    assert.ok(mail.subject.endsWith(`: ${"😀".repeat(60)}…`));
});

test("a program that fills in the hidden field is not emailed", async () => {
    const got = await send({ ...good, website: "https://spam.example" });
    assert.equal(got.status, 200);
    assert.equal(got.mails.length, 0);
});

test("too many: from one visitor, from everyone, or for Resend", async () => {
    for (const options of [{ settings: { PER_VISITOR: limit(false) } }, { settings: { EVERYONE: limit(false) } }, { resend: () => Response.json({}, { status: 429 }) }])
        assert.equal((await send(good, options)).status, 429);
});

test("it never says sent when the email was not accepted, and logs no address", async () => {
    const refused = await send(good, { resend: () => Response.json({ name: "validation_error", message: "only to dev@example.com" }, { status: 403 }) });
    assert.equal(refused.status, 502);
    assert.deepEqual(refused.logs, ["Resend refused: 403 validation_error"]);
    assert.equal((await send(good, { resend: () => { throw new Error("down"); } })).status, 502);
    for (const name of ["RESEND_API_KEY", "FEEDBACK_TO"]) assert.equal((await send(good, { settings: { [name]: "" } })).status, 503);
});
