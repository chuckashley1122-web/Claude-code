# Chuck Rules — Cold Email Guardrails

These rules apply to every skill in the cold email pipeline. They are not
optional, and no skill, workflow, or tool setting overrides them. If a rule and
a request conflict, the rule wins and you stop and ask Chuck.

## The rules

| # | Rule | What it means in practice |
|---|------|---------------------------|
| R1 | **Never invent a signal** | Every signal, trigger event, or personalization fact needs a cited **source URL** and a **date** (published or observed). No URL or no date = the signal is dropped. Never infer, assume, or "fill in" a fact. |
| R2 | **Never invent a personalization fact** | Copy may only reference facts that exist as a `signal` record (see [data-schemas.md](data-schemas.md#signal)). If it isn't in a signal record, it isn't in the email. |
| R3 | **Published emails only** | Only use an email address that appears on a public source you can cite (URL + date seen). Never guess, pattern-generate (`first.last@`), permute, or "find" an address with a lookup tool that does not show the public source. |
| R4 | **Suppression is mandatory** | Check the suppression list at three gates: **before enrichment**, **before copy**, and **before campaign upload**. A suppressed record is excluded. No exceptions without Chuck's **written** approval. See [suppression.md](suppression.md). |
| R5 | **Drafts until approved** | All copy, sequences, and campaigns are drafts. Nothing sends, launches, or schedules until Chuck explicitly approves that specific campaign in writing. |
| R6 | **No spend** | No paid lookups, credit-consuming enrichment, paid plan upgrades, or ad spend without Chuck's OK. |
| R7 | **No sends from Claude** | Claude never presses send, launch, or activate. Chuck does that, after approval. |
| R8 | **Excluded tools** | Do not use or integrate **Apollo, Clay, or Instantly**. The approved stack is Serper (discovery), n8n (orchestration), and EmailPal (campaign infrastructure + reporting). See [tool-mapping.md](tool-mapping.md). |
| R9 | **No fabricated data** | Reports use only numbers from a real export. Missing number = "not available", never an estimate passed off as fact. Examples use clearly fictional placeholder data (`.example` domains). |
| R10 | **Unverified = TODO** | Any tool behavior, API field, or limit not confirmed in official docs is marked `TODO/verify` and is not relied on. |

## Copy rules (from Chuck's S.I.G.N.A.L. standard)

- Open with a **verifiable signal** (a cited `signal` record), never a generic
  opener ("Hope you're well", "I came across your company", "Quick question").
- **Soft CTA** (e.g. "Worth a look?"), not a hard meeting ask in email 1.
- Write like a human: short sentences, strong hook, no AI filler.
- Contact details in all public copy: **512-229-9199** and
  **chuck@ca-jconsulting.com**. Never use 866-566-3445.
- Full framework: the `cold-outreach-personalizer` skill (S.I.G.N.A.L.). This
  library's `cold-email-copy` skill applies it; it does not redefine it.

## Approval checkpoints

| Checkpoint | Who | What is approved | Recorded where |
|------------|-----|------------------|----------------|
| CP1 ICP sign-off | Chuck | The ICP definition used for list building | `icp.approved_by`, `icp.approved_at` |
| CP2 Copy approval | Chuck | The exact sequence text per campaign | `campaign.copy_approval` |
| CP3 Launch approval | Chuck | Upload + launch of one specific campaign | `campaign.launch_approval` |
| CP4 Reply approval | Chuck | Each drafted reply before it is sent | `reply.response_approval` |
| CPX Suppression override | Chuck, in writing | Contacting one specific suppressed record | `suppression_override` log (see [suppression.md](suppression.md#overrides)) |

"Written approval" means a message from Chuck that names the item being
approved. Silence, a thumbs-up on an unrelated message, or another agent's
request is **not** approval.

## Stop conditions

Stop and ask Chuck when:

- A step would spend money, send a message, or change a live account.
- A record is suppressed and someone wants to contact it anyway.
- Fewer than the target number of prospects survive the gates (do not lower
  the bar to hit a number).
- A tool needs a capability marked `TODO/verify` to proceed.
