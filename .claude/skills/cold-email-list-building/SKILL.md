---
name: cold-email-list-building
description: Build a cited list of ICP-fit companies and their dated signals using Serper search results, with every signal tied to a source URL and date. Use as stage 2 of the cold email pipeline after an ICP is approved.
---

# Cold Email: List Building

Stage 2 of 8. Previous: [cold-email-icp-definition](../cold-email-icp-definition/SKILL.md).
Next: [cold-email-enrichment](../cold-email-enrichment/SKILL.md).
Rules: [guardrails](../../../docs/cold-email-pipeline/reference/guardrails.md). Schemas: [`company`](../../../docs/cold-email-pipeline/reference/data-schemas.md#company),
[`signal`](../../../docs/cold-email-pipeline/reference/data-schemas.md#signal). Tools: [Serper + n8n](../../../docs/cold-email-pipeline/reference/tool-mapping.md).

## Purpose

Find companies that fit an approved ICP and record the public, dated evidence
(signals) that makes each one worth contacting now.

## When to use

- An ICP has CP1 approval and you need a company list.
- Refreshing signals on an existing list (signals past `max_freshness_days`).

## When not to use

- The ICP is not approved. Go back to stage 1.
- You need people or emails. That is enrichment (stage 3).
- The only available source is a paid database or Apollo/Clay/Instantly. Not allowed.

## Inputs

| Input | Required |
|-------|----------|
| Approved `icp` record (with `serper_queries`) | yes |
| Target list size and Serper query budget (set by Chuck) | yes |
| Current suppression list (for an early, optional pre-filter) | recommended |

## Outputs

- `company` records with `icp_fit` and `discovered_via`.
- `signal` records, each with `source_url`, `source_date`, `date_kind`, `confidence`.
- A drop log: companies rejected and why.

## Workflow

1. Confirm CP1 is set on the ICP. If not, stop.
2. n8n runs each `serper_queries` template through Serper (handoff H2/H3 in
   [tool-mapping.md](../../../docs/cold-email-pipeline/reference/tool-mapping.md#handoff-contracts)), staying inside the
   query budget. In design/test runs, use saved fictional fixtures, not live calls.
3. For each result, extract the company website and name. Dedupe by normalized domain.
4. Drop directories, aggregators, and listicles as companies (they can still be
   a signal source if they name the company and are dated).
5. Open the company's own site. Check ICP criteria and disqualifiers. Set `icp_fit`.
6. For each qualifying signal: confirm the claim on the source page, record the
   page URL, the date (published, or observed date with `date_kind: observed`),
   a one-sentence factual `claim`, and a short exact `quote`.
7. **Drop any signal without a URL or a date.** Do not store it as pending.
8. Mark signals `indirect` when the page implies but does not state the fact.
   Indirect signals never reach copy.
9. Keep companies with `icp_fit=strong` and at least one `direct`, fresh signal.
   `partial` goes to Chuck's review list, not forward.
10. Hand off to enrichment. G1 suppression runs there.

## Quality gates

- [ ] 100% of signals have `source_url` + `source_date`.
- [ ] Every `claim` is confirmed on the source page, not just the search snippet.
- [ ] No duplicate domains.
- [ ] Freshness within the ICP's `max_freshness_days`.
- [ ] Query budget not exceeded (R6).

## Failure modes

| Failure | Fix |
|---------|-----|
| Signal taken from a Serper snippet only | Open the page. Confirm or drop. |
| No date on the page | Use observed date with `date_kind: observed`. If the fact is clearly old or undated in a misleading way, drop. |
| Signal is an inference ("they must be growing") | Drop. Only stated facts. |
| List too short | Report the shortfall. Do not loosen the ICP without Chuck. |
| Same company under two domains | Keep the primary site domain; note the alias. |

## Worked mini-example (fictional)

```yaml
company:
  company_id: CO-0001
  name: Placeholder Roofing Co
  domain: placeholder-roofing.example
  website_url: https://placeholder-roofing.example
  industry: residential roofing
  location: Placeholder City, TX
  discovered_via: ICP-0001/q1
  icp_id: ICP-0001
  icp_fit: strong
  signal_ids: [SIG-0001]
signal:
  signal_id: SIG-0001
  entity_type: company
  entity_id: CO-0001
  signal_type: hiring
  claim: "Placeholder Roofing Co is hiring two roofing estimators."
  quote: "Now hiring: 2 Roofing Estimators"
  source_url: https://placeholder-roofing.example/careers
  source_date: 2026-01-03
  date_kind: observed
  confidence: direct
dropped:
  - {name: "Example Roofing Directory", reason: "aggregator, not a company"}
  - {signal: "'expanding fast' (blog, no date)", reason: "no date, inference"}
```
