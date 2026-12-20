---
name: cold-email-reply-triage
description: Categorize replies to a cold email campaign, add unsubscribes and refusals to suppression the same day, and draft responses for Chuck's approval. Use as stage 7 of the cold email pipeline once a campaign is live.
---

# Cold Email: Reply Triage

Stage 7 of 8. Previous: [cold-email-campaign-setup](../cold-email-campaign-setup/SKILL.md).
Next: [cold-email-reporting](../cold-email-reporting/SKILL.md).
Rules: [guardrails](../../../docs/cold-email-pipeline/reference/guardrails.md) (R4, R5, R7). Schema: [`reply`](../../../docs/cold-email-pipeline/reference/data-schemas.md#reply).
Suppression: [adding entries](../../../docs/cold-email-pipeline/reference/suppression.md#adding-entries).

## Purpose

Turn the reply inbox into a short action list: who is interested, who must be
suppressed, and a draft answer for each reply that needs one.

## When to use

- A campaign is live and replies, bounces, or unsubscribes have come in.

## When not to use

- To send replies. Drafts only; Chuck sends after CP4.
- For inbound leads that didn't come from a campaign.

## Inputs

- Replies, bounces, unsubscribes from EmailPal (access method TODO/verify:
  inbox, webhook, or export — see [tool-mapping.md](../../../docs/cold-email-pipeline/reference/tool-mapping.md#handoff-contracts) H11).
- `campaign`, `prospect`, and `signal` records.

## Outputs

- `reply` records with `category`, confidence, next action.
- Suppression entries for `unsubscribe`, `not_interested`, `complaint`,
  `legal`, `bounce` (hard).
- Draft responses for `interested`, `question`, `referral`, `not_now`.
- Summary for Chuck, hot replies first.

## Workflow

1. Pull new replies. Match each to `campaign_id` and `prospect_id`.
2. Categorize using the [reply schema](../../../docs/cold-email-pipeline/reference/data-schemas.md#reply) categories.
   Unclear = `category_confidence: low` and Chuck decides.
3. **Suppress first:** unsubscribe, not interested, complaint, legal, hard
   bounce → add a suppression entry now. Any doubt whether it's a "stop" = treat as stop.
4. Make sure the prospect is removed/paused in the live EmailPal sequence
   (TODO/verify how; until verified, list them for Chuck to remove by hand).
5. Draft responses:
   - `interested`: answer, propose next step, Chuck's phone 512-229-9199.
   - `question`: answer only with facts Chuck has given; unknown = "[Chuck to fill]".
   - `referral`: thank them; the referred person is a new prospect who still
     needs a published email + all gates. Don't email them from the reply.
   - `not_now`: short thanks; note the date they gave.
   - `out_of_office`: no draft; note return date.
6. Submit drafts to Chuck. Record **CP4** per reply. Nothing sends without it.

## Quality gates

- [ ] Every stop-type reply has a suppression entry the same day.
- [ ] No draft promises pricing, terms, or results Chuck hasn't stated.
- [ ] Every draft marked DRAFT, none sent.
- [ ] Low-confidence categories flagged for Chuck.

## Failure modes

| Failure | Fix |
|---------|-----|
| "Not right now, take me off" filed as `not_now` | It's a stop. Suppress. |
| Auto-reply treated as interest | Categorize `out_of_office`. |
| Referral contact emailed using an address from the reply signature without consent | Treat as a new prospect; follow published-email rule. |
| Reply text quoted in reports | Keep raw text internal. |

## Worked mini-example (fictional)

| reply_id | prospect | text (abridged) | category | suppression | draft |
|---|---|---|---|---|---|
| RP-0001 | PR-0001 | "Yes, send me how it works." | interested | none | Yes, DRAFT for CP4 |
| RP-0002 | PR-0003 | "Please remove us." | unsubscribe | SUP-0020 added | none |
| RP-0003 | PR-0007 | "Talk to our office mgr, Sam." | referral | none | Thank-you DRAFT; Sam needs enrichment |
| RP-0004 | PR-0009 | "Out until Jan 20." | out_of_office | none | none |
