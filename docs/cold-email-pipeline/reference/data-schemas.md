# Data Schemas

Shared record shapes for the pipeline. Field names are the contract between
skills and n8n workflows. Types: `string`, `url`, `date` (ISO 8601),
`datetime` (ISO 8601 UTC), `enum`, `list`. **Required** fields are marked `*`.

All example values are fictional. Use `.example` domains and `000` numbers.

## company

| Field | Type | Notes |
|-------|------|-------|
| `company_id`* | string | `CO-0001` |
| `name`* | string | As shown on the company's own site |
| `domain`* | string | Normalized (see [suppression.md](suppression.md#normalization-before-every-match)) |
| `website_url`* | url | |
| `industry`* | string | Must match an ICP industry |
| `location` | string | City, state |
| `size_hint` | string | Only if cited (e.g. "team page lists 12 staff"), with `size_source_url` |
| `size_source_url` | url | Required if `size_hint` set |
| `discovered_via`* | string | Serper query ID or manual |
| `icp_id`* | string | ICP this company was qualified against |
| `icp_fit`* | enum | `strong` \| `partial` \| `reject` |
| `suppression_g1`* | enum | `pass` \| `suppressed` \| `review` |
| `signal_ids` | list | Links to `signal` records |
| `created_at`* | datetime | |

## prospect

| Field | Type | Notes |
|-------|------|-------|
| `prospect_id`* | string | `PR-0001` |
| `company_id`* | string | |
| `full_name`* | string | As published on the source |
| `role` | string | As published |
| `email`* | string | Published address only |
| `email_source_url`* | url | Public page where the address appears |
| `email_seen_at`* | date | Date the address was seen on that page |
| `email_type`* | enum | `personal_work` (named person) \| `role` (info@, office@) |
| `verification_status`* | enum | `unverified` \| `valid` \| `risky` \| `invalid` (see `cold-email-verification`) |
| `suppression_g2` | enum | `pass` \| `suppressed` \| `review` |
| `suppression_g3` | enum | `pass` \| `suppressed` \| `review` |
| `signal_ids` | list | Prospect-level signals |
| `status`* | enum | `new` \| `enriched` \| `verified` \| `drafted` \| `approved` \| `uploaded` \| `replied` \| `suppressed` \| `dropped` |
| `drop_reason` | string | Required when `status=dropped` |

A prospect without `email_source_url` and `email_seen_at` is invalid and must
be dropped (Rule R3).

## signal

| Field | Type | Notes |
|-------|------|-------|
| `signal_id`* | string | `SIG-0001` |
| `entity_type`* | enum | `company` \| `prospect` |
| `entity_id`* | string | |
| `signal_type`* | enum | `hiring`, `expansion`, `new_location`, `award`, `review_trend`, `website_change`, `license`, `funding_need_indicator`, `other` |
| `claim`* | string | One factual sentence, no interpretation |
| `quote` | string | Exact supporting text from the source, if short |
| `source_url`* | url | Public page that supports the claim |
| `source_date`* | date | Publish date, or date observed if no publish date |
| `date_kind`* | enum | `published` \| `observed` |
| `captured_at`* | datetime | When we recorded it |
| `freshness_days`* | integer | Days between `source_date` and use; ICP sets the max |
| `confidence`* | enum | `direct` (source states it) \| `indirect` (needs review). Only `direct` may be used in copy. |

**Drop rule:** no `source_url` or no `source_date` = signal is dropped. Not
stored as "pending", not used anywhere (Rule R1).

## campaign

| Field | Type | Notes |
|-------|------|-------|
| `campaign_id`* | string | `CMP-0001` |
| `name`* | string | |
| `business`* | enum | `ca-j-consulting` \| `ca-j-enterprises` |
| `icp_id`* | string | |
| `offer`* | string | One line |
| `sequence`* | list | Steps: `{step, delay_days, subject, body_template}` |
| `sender_mailbox` | string | TODO/verify: as configured in EmailPal |
| `prospect_ids`* | list | Only G3-passed, `valid` prospects |
| `status`* | enum | `draft` \| `copy_approved` \| `uploaded_paused` \| `launch_approved` \| `live` \| `paused` \| `completed` |
| `copy_approval` | object | `{approved_by, approved_at, approval_text}` (CP2) |
| `launch_approval` | object | `{approved_by, approved_at, approval_text}` (CP3) |
| `suppression_list_version`* | string | Version used at G3 |
| `emailpal_campaign_ref` | string | TODO/verify: EmailPal's identifier |

Status can only move to `live` after `launch_approval` is set, and only Chuck
performs that action.

## reply

| Field | Type | Notes |
|-------|------|-------|
| `reply_id`* | string | `RP-0001` |
| `campaign_id`* | string | |
| `prospect_id`* | string | |
| `received_at`* | datetime | |
| `raw_text`* | string | Stored as received |
| `category`* | enum | `interested`, `question`, `referral`, `not_now`, `not_interested`, `unsubscribe`, `out_of_office`, `bounce`, `complaint`, `wrong_person`, `other` |
| `category_confidence`* | enum | `high` \| `low` (low = Chuck reviews) |
| `suppression_action` | enum | `none` \| `added` (with `suppression_entry_id`) |
| `draft_response` | string | Draft only |
| `response_approval` | object | `{approved_by, approved_at}` (CP4) |
| `next_action`* | string | |

## suppression_entry

| Field | Type | Notes |
|-------|------|-------|
| `entry_id`* | string | `SUP-0001` |
| `match_type`* | enum | `email` \| `domain` \| `company` |
| `value`* | string | Normalized |
| `reason`* | enum | See [suppression.md](suppression.md#what-gets-suppressed) |
| `added_at`* | datetime | |
| `added_by`* | string | `chuck`, `reply-triage`, `reporting` |
| `source`* | string | Reply ID, bounce report, or Chuck's message |

## icp

| Field | Type | Notes |
|-------|------|-------|
| `icp_id`* | string | `ICP-0001` |
| `business`* | enum | `ca-j-consulting` \| `ca-j-enterprises` |
| `industries`* | list | |
| `geography`* | list | |
| `size_rules` | string | Only rules checkable from public sources |
| `target_roles`* | list | |
| `pain_points`* | list | |
| `qualifying_signals`* | list | Signal types that qualify, with `max_freshness_days` |
| `disqualifiers`* | list | |
| `serper_queries` | list | Query templates for list building |
| `approved_by` / `approved_at` | string / datetime | CP1 |
