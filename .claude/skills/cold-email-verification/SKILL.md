---
name: cold-email-verification
description: Verify that each prospect email is still published at its cited source, well-formed, and safe to use, marking it valid, risky, or invalid. Use as stage 4 of the cold email pipeline, after enrichment and before copy.
---

# Cold Email: Email Verification

Stage 4 of 8. Previous: [cold-email-enrichment](../cold-email-enrichment/SKILL.md).
Next: [cold-email-copy](../cold-email-copy/SKILL.md).
Rules: [guardrails](../../../docs/cold-email-pipeline/reference/guardrails.md) (R3, R6, R10). Schema: [`prospect`](../../../docs/cold-email-pipeline/reference/data-schemas.md#prospect).

## Purpose

Confirm every address is real, still published, and low-risk before anyone
writes copy for it. Verification never creates or "fixes" an address.

## When to use

- After enrichment, on every `verification_status: unverified` prospect.
- Again before upload if `email_seen_at` is older than 30 days.

## When not to use

- To discover or guess an address. Verification only checks addresses that
  already have a cited public source.
- With a paid verifier Chuck has not approved (R6).

## Inputs

- `prospect` records with `email`, `email_source_url`, `email_seen_at`.

## Outputs

- `verification_status` set to `valid`, `risky`, or `invalid`, with a reason.
- `role_or_risky` suppression entries for addresses that should never be
  contacted (e.g. published "no solicitation" addresses).

## Workflow

1. **Provenance check:** the record has a source URL and date. Missing = `invalid`.
2. **Still published:** re-open the source page. Address still present = pass.
   Gone = `risky` (reason `source_removed`).
3. **Syntax:** valid format, no spaces, no trailing punctuation from scraping.
4. **Domain match:** email domain matches the company domain, or the source
   page clearly ties the address to the company. Free-mail addresses
   (gmail etc.) are allowed only if published by the company as its contact.
5. **Role and risk flags:** `info@`, `office@` = allowed but marked `role`.
   `abuse@`, `postmaster@`, `noreply@`, `privacy@`, `legal@`, and any
   address the page says not to solicit = `invalid` + add `role_or_risky` suppression.
6. **Deliverability check (TODO/verify):** an MX/mailbox check is useful, but
   which tool does it (EmailPal or another approved tool) and its cost are not
   verified. Until confirmed, mark this step `not_run` and do not block on it.
   Never use Apollo/Clay/Instantly verifiers.
7. Set `valid` only when steps 1–5 pass. Only `valid` moves to copy.

## Quality gates

- [ ] Every record has a status and reason.
- [ ] No address was edited except whitespace/case normalization.
- [ ] `risky` and `invalid` do not move forward.
- [ ] Deliverability step recorded as `run` (with tool) or `not_run`.

## Failure modes

| Failure | Fix |
|---------|-----|
| "Correcting" a typo'd address | Don't. Mark `invalid`. |
| Treating a catch-all/accept-all domain as proof | It proves nothing about the person. Keep status from steps 1–5. |
| Source page down temporarily | Retry once later; still down = `risky`. |
| Verifier needs credits | Stop. Ask Chuck (R6). |

## Worked mini-example (fictional)

| prospect_id | email | still published | syntax | domain | role/risk | deliverability | status |
|---|---|---|---|---|---|---|---|
| PR-0001 | pat@placeholder-roofing.example | yes | ok | match | personal | not_run | **valid** |
| PR-0003 | office@sample-hvac.example | yes | ok | match | role | not_run | **valid** (role) |
| PR-0005 | jo@demo-plumbing.example | **no** (page updated) | ok | match | personal | not_run | **risky** |
| PR-0006 | privacy@test-electric.example | yes | ok | match | do-not-solicit | — | **invalid** + SUP added |
