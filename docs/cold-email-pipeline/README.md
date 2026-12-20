# Cold Email Pipeline — Skills Library

Eight Claude Code skills that take a cold email campaign from "who do we
target?" to "what happened?", built on **Serper** (discovery), **n8n**
(orchestration), and **EmailPal** (campaign infrastructure and reporting).
Apollo, Clay, and Instantly are not used.

**Read first:** [Chuck Rules / guardrails](reference/guardrails.md).

## The non-negotiables

1. **Never invent a signal, personalization fact, or email address.** Every
   signal needs a source URL and a date, or it is dropped.
2. **Suppression is mandatory**, checked before enrichment (G1), before copy
   (G2), and before campaign upload (G3). Suppressed = excluded. No exceptions
   without Chuck's written approval.
3. **Published emails only.** Cite the public page. Never guess or
   pattern-generate.
4. **Drafts until Chuck approves.** Nothing sends without explicit approval.
   Claude never launches or sends.
5. **No spend, no sends, no live external calls, no real prospect data** in
   this library or its examples.

## Pipeline

| # | Skill | Does | Gate / checkpoint |
|---|-------|------|-------------------|
| 1 | [cold-email-icp-definition](../../.claude/skills/cold-email-icp-definition/SKILL.md) | Defines checkable ICP + Serper queries | CP1 ICP sign-off |
| 2 | [cold-email-list-building](../../.claude/skills/cold-email-list-building/SKILL.md) | Companies + cited, dated signals via Serper | Signal drop rule |
| 3 | [cold-email-enrichment](../../.claude/skills/cold-email-enrichment/SKILL.md) | Named contacts + published emails | **G1** suppression |
| 4 | [cold-email-verification](../../.claude/skills/cold-email-verification/SKILL.md) | Still published, well-formed, safe | valid only |
| 5 | [cold-email-copy](../../.claude/skills/cold-email-copy/SKILL.md) | Signal-based S.I.G.N.A.L. drafts | **G2** suppression, CP2 copy approval |
| 6 | [cold-email-campaign-setup](../../.claude/skills/cold-email-campaign-setup/SKILL.md) | Upload file + paused EmailPal campaign | **G3** suppression, CP3 launch (Chuck) |
| 7 | [cold-email-reply-triage](../../.claude/skills/cold-email-reply-triage/SKILL.md) | Categorize, suppress, draft responses | CP4 per reply |
| 8 | [cold-email-reporting](../../.claude/skills/cold-email-reporting/SKILL.md) | Funnel + results from real exports | No invented numbers |

## Shared reference

| Doc | Covers |
|-----|--------|
| [reference/guardrails.md](reference/guardrails.md) | Chuck Rules R1–R10, copy rules, approval checkpoints, stop conditions |
| [reference/data-schemas.md](reference/data-schemas.md) | `company`, `prospect`, `signal`, `campaign`, `reply`, `suppression_entry`, `icp` |
| [reference/suppression.md](reference/suppression.md) | Reasons, normalization, G1/G2/G3, adding entries, overrides |
| [reference/tool-mapping.md](reference/tool-mapping.md) | Serper / n8n / EmailPal roles, handoffs H1–H13, TODO/verify list |

## How each skill is laid out

Every `SKILL.md` has: purpose, when to use / when not to use, inputs, outputs,
step-by-step workflow, quality gates, failure modes, and a worked mini-example
with fictional data (`.example` domains, placeholder names).

## Open TODOs (verify before building live workflows)

- EmailPal: API/auth, paused-campaign creation, import columns, suppression
  list support, reply access, export metrics. Until verified, EmailPal steps
  are manual by Chuck.
- Serper: endpoint fields, credit cost, result date field.
- n8n: hosting, approval pattern (Wait/form), where the canonical suppression
  list and records live.
- Email deliverability check tool (verification step 6) and its cost.

Full list: [tool-mapping.md](reference/tool-mapping.md).
