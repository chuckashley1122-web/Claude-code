---
name: cold-email-copy
description: Draft cold email sequences and per-prospect openers that use only cited, dated signals, following Chuck's S.I.G.N.A.L. rules. Output is always a draft for Chuck's approval. Use as stage 5 of the cold email pipeline, after verification.
---

# Cold Email: Copy

Stage 5 of 8. Previous: [cold-email-verification](../cold-email-verification/SKILL.md).
Next: [cold-email-campaign-setup](../cold-email-campaign-setup/SKILL.md).
Rules: [guardrails](../../../docs/cold-email-pipeline/reference/guardrails.md) (R1, R2, R4, R5). Suppression: [G2](../../../docs/cold-email-pipeline/reference/suppression.md#the-three-mandatory-gates).
Voice/framework: the `cold-outreach-personalizer` skill (S.I.G.N.A.L.).

## Purpose

Write a short sequence and one personalized opener per prospect, where every
personal detail traces to a `signal` record with a URL and date.

## When to use

- Verified (`valid`) prospects are ready and you need campaign copy.

## When not to use

- Prospect has no `direct` signal. Either drop them or use a non-personalized
  template that makes **no** claim about them; ask Chuck which.
- A one-off email to a single named prospect outside a campaign: use
  `cold-outreach-personalizer` directly.

## Inputs

| Input | Required |
|-------|----------|
| `valid` prospects + their `direct` signals | yes |
| ICP pains and offer | yes |
| Current suppression list | yes (G2) |
| Sender: Chuck, 512-229-9199, chuck@ca-jconsulting.com | yes |

## Outputs

- Draft `campaign.sequence` (3–4 steps: subject, body template, delay).
- Per-prospect opener table: `prospect_id`, opener line, `signal_id`, `source_url`, `source_date`.
- `campaign.status: draft`.

## Workflow

1. **G2 suppression gate first.** Check email, domain, company. Suppressed = drop,
   no copy. List unavailable = stop.
2. For each prospect pick one `direct` signal inside freshness. None = drop or
   generic (Chuck's call).
3. Write the opener from the signal's `claim` only. No added adjectives,
   numbers, or assumptions ("Saw you're hiring two estimators" — not
   "Congrats on the huge growth").
4. Bridge to one ICP pain, then the offer outcome in one line.
5. Soft CTA ("Worth a look?" / "Open to a 2-line breakdown?").
6. Signature: Chuck, 512-229-9199, chuck@ca-jconsulting.com. Never 866-566-3445.
7. Follow-ups: shorter, new angle, no fake "bumping this" urgency, no new
   claims unless backed by another signal.
8. Self-check every line against the gates below, then send the draft to
   Chuck for **CP2**. Record approval text in `campaign.copy_approval`.

## Quality gates

- [ ] G2 ran on 100% of prospects, with log lines.
- [ ] Every personal fact maps to a `signal_id` with URL + date.
- [ ] No generic opener, no AI filler, sentences short.
- [ ] Soft CTA in step 1.
- [ ] Correct contact details; 866-566-3445 absent.
- [ ] Marked DRAFT until CP2. Nothing sent or scheduled.

## Failure modes

| Failure | Fix |
|---------|-----|
| Opener adds a detail not in the signal | Cut to the cited claim. |
| Stale signal (past freshness) | Drop the line or the prospect. |
| Same opener for 20 prospects | It's a template, not personalization. Label it as such. |
| Merge tags that would render empty | Remove or add a safe fallback that makes no claim. |
| Copy edited after CP2 | Approval is void. Re-submit for CP2. |

## Worked mini-example (fictional)

**Opener table**

| prospect_id | opener | signal_id | source |
|---|---|---|---|
| PR-0001 | Saw Placeholder Roofing is hiring two estimators. | SIG-0001 | placeholder-roofing.example/careers (observed 2026-01-03) |

**Step 1 (DRAFT — not approved)**

> Subject: two estimators
>
> Pat, saw Placeholder Roofing is hiring two estimators.
>
> More estimators usually means more estimates going out. The leak is the
> ones that never get a follow-up call.
>
> We set up an AI follow-up that texts and calls every open estimate until
> it books or says no.
>
> Worth a look?
>
> Chuck
> 512-229-9199 · chuck@ca-jconsulting.com
