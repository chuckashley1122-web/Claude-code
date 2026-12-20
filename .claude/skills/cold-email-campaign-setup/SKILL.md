---
name: cold-email-campaign-setup
description: Prepare an approved cold email campaign for EmailPal - final suppression check, upload file, and a paused/draft campaign - without launching it. Use as stage 6 of the cold email pipeline, after Chuck approves the copy.
---

# Cold Email: Campaign Setup

Stage 6 of 8. Previous: [cold-email-copy](../cold-email-copy/SKILL.md).
Next: [cold-email-reply-triage](../cold-email-reply-triage/SKILL.md).
Rules: [guardrails](../../../docs/cold-email-pipeline/reference/guardrails.md) (R4, R5, R7). Schema: [`campaign`](../../../docs/cold-email-pipeline/reference/data-schemas.md#campaign).
Suppression: [G3](../../../docs/cold-email-pipeline/reference/suppression.md#the-three-mandatory-gates). Tools: [EmailPal + n8n](../../../docs/cold-email-pipeline/reference/tool-mapping.md#emailpal).

## Purpose

Package an approved campaign so Chuck can review and launch it in EmailPal.
This skill never launches, schedules, or sends.

## When to use

- `campaign.copy_approval` (CP2) is recorded.

## When not to use

- Copy is not approved, or was edited after approval.
- Someone asks to "just launch it". Launch is Chuck's manual action after CP3.

## Inputs

| Input | Required |
|-------|----------|
| `campaign` with `status: copy_approved` | yes |
| Approved prospect list | yes |
| **Freshly re-pulled** suppression list | yes (G3) |
| EmailPal import format | TODO/verify |

## Outputs

- G3 log and final prospect list.
- Upload CSV (columns TODO/verify against EmailPal's import).
- EmailPal campaign in a **non-sending** state, or, if that can't be confirmed,
  the upload file + setup checklist for Chuck to do by hand.
- `campaign.status: uploaded_paused` and a launch request to Chuck (**CP3**).

## Workflow

1. Confirm CP2 exists and copy hash matches what was approved.
2. **G3 suppression gate.** Re-pull the latest list. Check every email, domain,
   company. Remove matches. Record `suppression_list_version`. List unavailable = stop.
3. Confirm every remaining prospect is `valid` and was verified within 30 days.
4. Build the upload file. Personalization columns contain only approved text.
5. In EmailPal (TODO/verify capability): create the campaign as draft/paused,
   import the file, paste the approved sequence. If EmailPal cannot create a
   paused campaign safely, **stop at the file** and hand Chuck a manual checklist.
6. Pre-launch checklist for Chuck: sender mailbox, sending limits, unsubscribe
   handling, test email to Chuck only (TODO/verify feature).
7. Send Chuck the launch request: campaign name, prospect count, removed-at-G3
   count, link to the draft. Chuck launches. Record `launch_approval` (**CP3**).

## Quality gates

- [ ] G3 ran on the latest list at upload time.
- [ ] Prospect count in EmailPal = count in the G3-passed list.
- [ ] Sequence text in EmailPal matches approved copy exactly.
- [ ] Campaign is not live. Claude did not press launch/activate.
- [ ] No Apollo/Clay/Instantly in the path.

## Failure modes

| Failure | Fix |
|---------|-----|
| Old suppression list used | Re-run G3. |
| Import auto-starts campaign | Stop; Chuck pauses it. Switch to manual-only until EmailPal behavior is verified. |
| Extra rows in upload (header drift, duplicates) | Dedupe by email; recount. |
| Merge field mismatch | Fix mapping, re-check preview. |

## Worked mini-example (fictional)

```yaml
g3:
  list_version: SUPV-0009 (pulled 2026-01-08T16:00:00Z)
  checked: 24
  removed: 1   # PR-0011 matched SUP-0012 (unsubscribe from prior campaign)
  passed: 23
upload_file: CMP-0001_upload.csv   # columns TODO/verify
campaign:
  campaign_id: CMP-0001
  status: uploaded_paused
  copy_approval: {approved_by: Chuck, approved_at: 2026-01-07T18:20:00Z, approval_text: "Copy for CMP-0001 approved"}
  launch_approval: null    # waiting on Chuck (CP3)
launch_request: "CMP-0001 ready in EmailPal, paused. 23 prospects, 1 removed at G3. Launch is yours."
```
