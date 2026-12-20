# Tool Mapping — Serper, n8n, EmailPal

The approved stack. **Apollo, Clay, and Instantly are not used or integrated**
(Rule R8). Anything below marked `TODO/verify` has not been confirmed against
the tool's official documentation and must be checked before a workflow
depends on it. Nothing in this library makes live calls; these are design
handoffs.

## Roles

| Tool | Role in pipeline | Used by skills |
|------|------------------|----------------|
| **Serper** | Web search API (Google results) for discovery and signal sourcing | `cold-email-list-building`, `cold-email-enrichment` |
| **n8n** | Orchestration: runs steps in order, holds state, runs suppression gates, pauses at approval checkpoints | All skills (as the runner) |
| **EmailPal** | Campaign setup, sending infrastructure, reply inbox, campaign reporting | `cold-email-campaign-setup`, `cold-email-reply-triage`, `cold-email-reporting` |

## Flow and handoffs

```
ICP (approved CP1)
   │  icp.serper_queries
   ▼
[Serper] search results ──▶ [n8n] list building: company + signal records
                                   │
                                   ▼
                          G1 suppression gate (n8n)
                                   │ pass only
                                   ▼
            [Serper] + company site pages ──▶ [n8n] enrichment: prospects
                                   │   (published emails only, cited)
                                   ▼
                          verification (n8n + TODO/verify tool)
                                   │ valid only
                                   ▼
                          G2 suppression gate (n8n)
                                   │
                                   ▼
                    Claude drafts copy ──▶ CP2 Chuck approves copy
                                   │
                                   ▼
                          G3 suppression gate (n8n, fresh list)
                                   │
                                   ▼
          [n8n] builds upload file ──▶ [EmailPal] campaign created PAUSED/DRAFT
                                   │
                                   ▼
                         CP3 Chuck approves + Chuck launches in EmailPal
                                   │
                                   ▼
        [EmailPal] replies/bounces ──▶ [n8n] reply triage ──▶ suppression adds
                                   │                      ──▶ CP4 reply drafts
                                   ▼
        [EmailPal] stats export ──▶ [n8n] reporting ──▶ report to Chuck
```

## Handoff contracts

| # | From → To | Payload | Format | Approval checkpoint |
|---|-----------|---------|--------|---------------------|
| H1 | ICP skill → n8n | `icp` record incl. `serper_queries` | JSON/YAML | CP1 must be set before n8n runs H2 |
| H2 | n8n → Serper | One query string per request + location/country params | HTTP request (see Serper section) | None (read-only search). Budget check — see R6 |
| H3 | Serper → n8n | Organic results: title, link, snippet, date if present | JSON | — |
| H4 | n8n → list building | Candidate `company` + `signal` records | JSON rows | — |
| H5 | n8n G1 → enrichment | `company` records with `suppression_g1=pass` | JSON rows | — |
| H6 | enrichment → verification | `prospect` records with source URL + date | JSON rows | — |
| H7 | verification → G2 → copy | `prospect` with `verification_status=valid` and `suppression_g2=pass`, plus their `signal` records | JSON rows | — |
| H8 | copy → Chuck | Draft sequence + per-prospect personalization lines with signal citations | Doc / table | **CP2** |
| H9 | n8n G3 → EmailPal | Upload file of approved prospects | CSV (columns TODO/verify against EmailPal import) | CP2 set; campaign created **not live** |
| H10 | Chuck → EmailPal | Launch | Manual action in EmailPal UI | **CP3** — Chuck only |
| H11 | EmailPal → n8n | Replies, bounces, unsubscribes | TODO/verify: webhook, API, or CSV export | — |
| H12 | reply triage → Chuck | Categorized replies + draft responses | Table | **CP4** per response |
| H13 | EmailPal → reporting | Campaign stats | TODO/verify: export format/fields | — |

## Serper

Known (from Serper's public site): Serper is a Google Search results API that
returns JSON. Requests are authenticated with an API key.

| Item | Status |
|------|--------|
| Search endpoint URL and request body fields (`q`, location, country, num) | **TODO/verify** in Serper docs before building the n8n node |
| Separate endpoints (news, places, etc.) and which are on our plan | **TODO/verify** |
| Credit cost per query and current balance | **TODO/verify** — every run must stay inside a cap Chuck sets (R6) |
| Result `date` field presence | **TODO/verify** — if absent, signal date must come from the source page itself |
| API key storage | n8n credential store only. Never in this repo. |

Rules: a Serper snippet is **not** a source. The signal's `source_url` is the
result's page, and the claim must be confirmed on that page (or the snippet
must quote it exactly, with the page URL and date).

## n8n

Known: n8n is a workflow automation tool with trigger nodes, HTTP Request
nodes, code nodes, credentials storage, and the ability to wait for manual
input before continuing.

| Item | Status |
|------|--------|
| Hosting (n8n cloud vs self-hosted) and URL | **TODO/verify** with Chuck |
| Where canonical suppression list and records live (data table, Google Sheet, DB) | **TODO/verify** — see [suppression.md](suppression.md#storage-todoverify) |
| Approval pattern (Wait node / form / manual trigger) | **TODO/verify** which is available on Chuck's n8n version |
| Existing lead-gen workflow on an unmerged repo branch | Reference only. It auto-sends and uses tools outside this stack; do **not** reuse its send steps. |

Workflow design rules:

- One workflow per stage, each with an explicit input and output schema from
  [data-schemas.md](data-schemas.md).
- Suppression gates are their own nodes and **fail closed**.
- No node may call a send/launch/activate endpoint. Approval checkpoints are
  hard stops that need a human action.
- Log every gate decision and every approval.

## EmailPal

Nothing about EmailPal's API, import format, or webhooks is assumed here.

| Item | Status |
|------|--------|
| Does EmailPal have an API, and what auth? | **TODO/verify** |
| Campaign creation as draft/paused (not auto-start) | **TODO/verify** — if it cannot create paused campaigns, n8n stops at "upload file ready" and Chuck creates the campaign by hand |
| Import CSV columns / custom fields for personalization | **TODO/verify** |
| Suppression / blocklist / unsubscribe handling | **TODO/verify** |
| Reply access (unified inbox, webhook, export) | **TODO/verify** |
| Reporting metrics and export (sent, delivered, opens, replies, bounces, unsubscribes) | **TODO/verify** which exist and how they are defined |
| Sending limits, warmup, mailbox setup | **TODO/verify**; out of scope for this library |

Until verified, treat every EmailPal step as **manual by Chuck**, with n8n
producing the files and checklists Chuck uses.

## Out of scope / not allowed

- Apollo, Clay, Instantly — not used, not integrated, not suggested as fallback.
- Email finder / pattern-guessing tools (R3).
- Any paid enrichment provider unless Chuck approves it (R6).
