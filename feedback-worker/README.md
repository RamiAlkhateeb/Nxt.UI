# Feedback Worker

Emails what people send from the apps to the developer. One Cloudflare Worker for Makdous, NxtTask, Syrian Radio, Matmoura and Safha, at `https://nxt-feedback.rami13195.workers.dev/` (`FeedbackClient.Address`, and `ADDRESS` in Safha's `src/state/feedback.ts`).

`POST /` with
```json
{ "id": "a1b2", "app": "nxttask", "kind": "problem", "text": "…", "email": "", "details": { "version": "…", "page": "…", "device": "…", "screen": "…", "language": "…" } }
```
`kind` is `problem`, `idea` or `other`; `email` and `details` can be left out. It answers `{ "number": "K7M4Q2" }` once Resend has accepted the email, and the same number is in the subject: `[NxtTask] Problem K7M4Q2: …`. Otherwise `{ "error": … }`: 400 `text`, `email`, `app`, `kind` or `json`, 413 `too_long` (2,000 characters), 429 `too_many`, 502 `email`, 503 `not_set_up`.

- Only from the apps' own addresses (`APPS` in `index.mjs`). A program can fake that, so there are also limits: 5 messages a minute from one visitor and 20 from everyone, and Resend's own daily limit.
- The same message sent again keeps its number and is emailed once (`id`, and Resend's `Idempotency-Key`).
- It stores nothing, and logs no message or address.

## Set-up
Two secrets: `RESEND_API_KEY` (a key with "Sending access" only) and `FEEDBACK_TO`. Without a domain at Resend, `FEEDBACK_TO` has to be the address of the Resend account. With one, set the variable `FEEDBACK_FROM` to an address on it.
```powershell
npx.cmd wrangler@4 deploy
npx.cmd wrangler@4 secret put RESEND_API_KEY
npx.cmd wrangler@4 secret put FEEDBACK_TO
```

## Another app
Add it to `APPS`, deploy, then use `NxtFeedbackSection` or `NxtFeedback` in the app.

Tests: `node --test index.test.mjs`.
