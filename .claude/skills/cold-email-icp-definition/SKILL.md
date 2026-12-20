---
name: cold-email-icp-definition
description: Define an ideal customer profile (ICP) for a CA-J cold email campaign, with checkable criteria, qualifying signals, and Serper query templates. Use as stage 1 of the cold email pipeline, before any list building.
---

# Cold Email: ICP Definition

Stage 1 of 8. Next: [cold-email-list-building](../cold-email-list-building/SKILL.md).
Rules: [guardrails](../../../docs/cold-email-pipeline/reference/guardrails.md). Schema: [`icp`](../../../docs/cold-email-pipeline/reference/data-schemas.md#icp).

## Purpose

Turn a business goal into an ICP record that a list builder can apply without
guessing: industries, geography, roles, pains, signals that qualify a company,
disqualifiers, and search query templates.

## When to use

- Starting a new campaign or a new segment (new industry, new city, new offer).
- An existing ICP produces poor replies and needs a revision.

## When not to use

- You already have an approved ICP for this segment. Reuse it.
- You want to research a single named prospect. Use the
  `cold-outreach-personalizer` skill instead.

## Inputs

| Input | Required | Source |
|-------|----------|--------|
| Business (`ca-j-consulting` or `ca-j-enterprises`) | yes | Chuck |
| Offer (one line) | yes | Chuck |
| Target industries / geography | yes | Chuck or past wins |
| Past customer examples | optional | Chuck (internal; not published anywhere) |
| Exclusions (clients, competitors, partners) | optional | Chuck → also added to suppression |

## Outputs

- One `icp` record (status draft until CP1).
- A list of `do_not_contact` / `existing_client` suppression entries if Chuck
  named any ([suppression.md](../../../docs/cold-email-pipeline/reference/suppression.md#adding-entries)).

## Workflow

1. Confirm business and offer in one line each.
2. List 1–3 industries and the geography. Prefer narrow (one trade, one metro).
3. Write **size rules only if checkable from public pages** (e.g. "lists a
   physical location", "team page shows 5+ techs"). Drop anything that needs
   paid data.
4. List target roles (owner, GM, office manager) in order of preference.
5. List 3–5 pains in the buyer's words, tied to the offer.
6. Define `qualifying_signals`: signal types from the
   [signal schema](../../../docs/cold-email-pipeline/reference/data-schemas.md#signal), each with `max_freshness_days`
   (default 90) and the kind of public page that would show it.
7. Define disqualifiers (franchise HQ, national chains, no website, already a client).
8. Write 3–6 `serper_queries` templates using only ICP fields, e.g.
   `"{industry}" "{city}" hiring technician`. Mark result parameters
   TODO/verify per [tool-mapping.md](../../../docs/cold-email-pipeline/reference/tool-mapping.md#serper).
9. Present the ICP to Chuck. On explicit approval, set `approved_by` and
   `approved_at` (**CP1**).

## Quality gates

- [ ] Every criterion can be checked from a public page or a cited source.
- [ ] Each qualifying signal type names where its evidence would come from.
- [ ] No Apollo/Clay/Instantly filters or fields referenced.
- [ ] CP1 approval recorded before the ICP is used.

## Failure modes

| Failure | Fix |
|---------|-----|
| ICP too broad ("small businesses in Texas") | Narrow to one trade + metro. |
| Criteria need paid data (revenue, headcount) | Replace with public proxies or drop. |
| Signal types with no realistic public source | Remove them; they would force invention. |
| ICP used before CP1 | Stop. Get approval. Discard any list built from it. |

## Worked mini-example (fictional)

```yaml
icp_id: ICP-0001
business: ca-j-enterprises
offer: "AI follow-up system that books more jobs from existing leads"
industries: [residential roofing]
geography: ["Placeholder City, TX metro"]
size_rules: "Has a website with a service-area page; team or careers page exists"
target_roles: [owner, general manager, office manager]
pain_points:
  - "Leads go cold after the estimate"
  - "Missed calls after hours"
qualifying_signals:
  - {type: hiring, max_freshness_days: 60, evidence: "careers page or job post"}
  - {type: new_location, max_freshness_days: 120, evidence: "company news/blog page"}
disqualifiers: [national franchise HQ, no website, existing CA-J client]
serper_queries:
  - '"roofing" "Placeholder City" hiring estimator'
  - '"roofing company" "Placeholder City" new location'
approved_by: Chuck        # set only after Chuck's explicit OK
approved_at: 2026-01-05T15:00:00Z
```
