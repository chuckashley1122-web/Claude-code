---
name: cold-email-reporting
description: Report cold email campaign results from real EmailPal exports and pipeline logs - funnel, gate drop-offs, reply mix, and suppression adds - with no invented numbers. Use as stage 8 of the cold email pipeline, weekly or at campaign end.
---

# Cold Email: Reporting

Stage 8 of 8. Previous: [cold-email-reply-triage](../cold-email-reply-triage/SKILL.md).
Rules: [guardrails](../../../docs/cold-email-pipeline/reference/guardrails.md) (R9, R10). Schemas: [all](../../../docs/cold-email-pipeline/reference/data-schemas.md). Tools: [EmailPal](../../../docs/cold-email-pipeline/reference/tool-mapping.md#emailpal).

## Purpose

Give Chuck a one-page read on what happened and what to change next, using
only numbers that exist in an export or a pipeline log.

## When to use

- Weekly while a campaign is live, and once at the end.

## When not to use

- To forecast or promise results. Reports describe what happened.
- When no export exists yet. Say "no data yet" instead.

## Inputs

- EmailPal campaign export (metrics and format TODO/verify).
- Pipeline logs: list building drops, G1/G2/G3 logs, verification statuses,
  reply records, suppression adds.

## Outputs

- One-page report: funnel, gates, replies, suppression, 3 next actions.
- `bounce_hard` and `complaint` suppression entries from the export.

## Workflow

1. Pull the export. Note export time and campaign IDs.
2. Add hard bounces and complaints to suppression ([suppression.md](../../../docs/cold-email-pipeline/reference/suppression.md#adding-entries)).
3. Build the **pipeline funnel** from logs: companies found → G1 pass →
   prospects with published email → valid → G2 pass → approved → G3 pass → uploaded.
4. Build the **send funnel** from the export: sent, delivered, replies by
   category, bounces, unsubscribes. Use EmailPal's own metric definitions;
   if a metric isn't in the export, write "not available". Opens are
   unreliable; show them only if exported, labeled as such.
5. Compute rates only from those counts. Show the formula's numerator and denominator.
6. Note signal performance: replies by `signal_type` (small samples labeled "too small to call").
7. Write 3 next actions, each tied to a number in the report.

## Quality gates

- [ ] Every number traces to an export file or log.
- [ ] No estimates presented as data; missing = "not available".
- [ ] Bounce/complaint suppression adds done.
- [ ] No prospect personal data in a report that leaves the project.

## Failure modes

| Failure | Fix |
|---------|-----|
| Rate on a tiny base ("50% reply rate" on 2 sends) | Show counts; label "too small to call". |
| Mixing campaigns in one rate | Report per campaign, then total. |
| Using industry benchmarks as our results | Don't. Benchmarks only if cited and labeled. |
| Export metric names assumed | TODO/verify against EmailPal's export; label columns as exported. |

## Worked mini-example (fictional)

**CMP-0001 — week ending 2026-01-15 (export pulled 2026-01-15 17:00 UTC)**

| Pipeline | Count |
|---|---|
| Companies found | 40 |
| G1 pass | 37 |
| Published email found | 26 |
| Valid | 24 |
| G2 pass | 24 |
| G3 pass / uploaded | 23 |

| Send (from export) | Count |
|---|---|
| Sent | 23 |
| Hard bounces | 0 |
| Replies | 4 (interested 1, referral 1, unsubscribe 1, OOO 1) |
| Opens | not available |

Next actions: (1) 11 of 37 companies had no published email; test adding
licensing-board pages as a source. (2) Hiring signal produced 1 of 1
interested replies; too small to call, keep testing. (3) Follow up RP-0001 (draft awaiting CP4).
