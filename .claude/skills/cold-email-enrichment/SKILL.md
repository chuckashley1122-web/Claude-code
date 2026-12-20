---
name: cold-email-enrichment
description: Find named decision-makers and their published email addresses for suppression-cleared companies, citing the public page and date for every address. Use as stage 3 of the cold email pipeline, after list building.
---

# Cold Email: Enrichment

Stage 3 of 8. Previous: [cold-email-list-building](../cold-email-list-building/SKILL.md).
Next: [cold-email-verification](../cold-email-verification/SKILL.md).
Rules: [guardrails](../../../docs/cold-email-pipeline/reference/guardrails.md) (R1, R3, R4). Schema: [`prospect`](../../../docs/cold-email-pipeline/reference/data-schemas.md#prospect).
Suppression: [G1](../../../docs/cold-email-pipeline/reference/suppression.md#the-three-mandatory-gates).

## Purpose

For each qualified company, find the right person and an email address that
is **published on a public page you can cite**. Nothing guessed.

## When to use

- After list building, for `icp_fit=strong` companies.

## When not to use

- Company failed or has not run G1 suppression.
- The only way to get an address is a finder tool, pattern guess
  (`first@domain`), or a paid lookup. Not allowed (R3, R6).

## Inputs

| Input | Required |
|-------|----------|
| `company` records from list building | yes |
| Current suppression list | yes (G1) |
| ICP `target_roles` | yes |

## Outputs

- `company.suppression_g1` set on every company.
- `prospect` records with `email_source_url`, `email_seen_at`, `email_type`,
  `verification_status: unverified`.
- Drop log with reasons (`suppressed_g1`, `no_published_email`, `no_named_contact`).

## Workflow

1. **G1 suppression gate first.** Check each company's domain and name against the
   [suppression list](../../../docs/cold-email-pipeline/reference/suppression.md). Suppressed = drop the company and do not
   look further. `review` (fuzzy name match) = hold for Chuck. List unavailable = stop (fail closed).
2. For passing companies, check the company's own pages: contact, about, team,
   footer, careers. Then public sources found via Serper (chamber listings,
   licensing boards, press releases, the person's own public profile pages).
3. Identify the best `target_roles` match by name and role **as published**.
4. Record an email only if it appears verbatim on a public page. Save the
   page URL and the date you saw it.
5. If only a role address is published (`office@`), record it with
   `email_type: role`. It may be used, but copy must not pretend it reaches a named person.
6. If no address is published, drop the prospect with `no_published_email`.
   Do not guess, permute, or "verify a guess".
7. Attach any prospect-level signals using the same URL+date rule as list building.
8. Hand off to verification.

## Quality gates

- [ ] G1 ran on 100% of companies, with log lines.
- [ ] 100% of emails have `email_source_url` + `email_seen_at`.
- [ ] Address on the record matches the source page character for character.
- [ ] No finder/pattern/paid tools used.

## Failure modes

| Failure | Fix |
|---------|-----|
| Address built from a pattern seen elsewhere at the company | Delete it. Drop the prospect. |
| Email from an obfuscated page ("name [at] domain") | Allowed if published; record the source as-is and normalize. |
| Person named but no email | Drop or use a published role address; never infer. |
| Source page later removed | Keep the record but re-check at verification; if gone, flag `risky`. |
| Suppression list not loaded | Stop. Fail closed. |

## Worked mini-example (fictional)

```yaml
g1_log: {gate: G1, record_id: CO-0001, result: pass, list_version: SUPV-0007, checked_at: 2026-01-06T14:00:00Z}
prospect:
  prospect_id: PR-0001
  company_id: CO-0001
  full_name: Pat Placeholder
  role: Owner
  email: pat@placeholder-roofing.example
  email_source_url: https://placeholder-roofing.example/about
  email_seen_at: 2026-01-06
  email_type: personal_work
  verification_status: unverified
  status: enriched
dropped:
  - {company_id: CO-0002, reason: suppressed_g1, matched_entry: SUP-0003}
  - {company_id: CO-0004, reason: no_published_email}
```
