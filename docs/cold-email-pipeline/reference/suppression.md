# Suppression List Handling

Suppression is mandatory. A record that matches the suppression list is
excluded from the pipeline. No exceptions without Chuck's written approval
(see [Overrides](#overrides)).

## What gets suppressed

| Reason code | Trigger | Scope |
|-------------|---------|-------|
| `unsubscribe` | Recipient asked to stop / clicked unsubscribe | email |
| `not_interested` | Clear "no" reply | email (and company if they say "anyone here") |
| `bounce_hard` | Hard bounce reported by EmailPal | email |
| `complaint` | Spam complaint / abuse report | email **and** domain |
| `do_not_contact` | Chuck adds manually (client, partner, competitor, personal contact) | email, domain, or company |
| `legal` | Legal request, cease-and-desist, regulator | email, domain, and company |
| `existing_client` | Active CA-J client | domain |
| `role_or_risky` | Address flagged unsafe at verification (see `cold-email-verification`) | email |

## Record format

See the `suppression_entry` schema in
[data-schemas.md](data-schemas.md#suppression_entry). Minimum fields:
`match_type` (`email` | `domain` | `company`), `value` (normalized), `reason`,
`added_at`, `added_by`, `source` (reply ID, bounce report, or Chuck's message).

## Normalization (before every match)

1. Lowercase and trim the value.
2. Email: strip surrounding `<>` and display names. Do **not** strip `+tags` or
   dots for matching; instead match both the raw address and the address with
   any `+tag` removed.
3. Domain: strip `www.`, protocol, path, and trailing dot.
4. Company: lowercase, strip legal suffixes (`llc`, `inc`, `co`, `ltd`),
   collapse whitespace. Treat company match as **review-required** (fuzzy names
   can collide); exact domain/email match is automatic exclusion.

## The three mandatory gates

| Gate | Runs in skill | Checked against | On match |
|------|--------------|-----------------|----------|
| G1 before enrichment | `cold-email-enrichment` (step 1) | company domain + company name | Drop the company and all its prospects. Do not enrich. |
| G2 before copy | `cold-email-copy` (step 1) | email, domain, company | Drop the prospect. Do not draft copy. |
| G3 before upload | `cold-email-campaign-setup` (step 1) | email, domain, company — using the **latest** list, re-pulled at upload time | Remove from the upload file. Log the removal. |

Each gate writes a log line per record checked:
`gate, record_id, result (pass|suppressed|review), matched_entry_id, checked_at, list_version`.

A gate that cannot load the suppression list **fails closed**: nothing passes
until the list is available.

## Adding entries

- `cold-email-reply-triage` adds `unsubscribe`, `not_interested`,
  `complaint`, and `legal` entries the same day the reply is triaged.
- `cold-email-reporting` adds `bounce_hard` and `complaint` entries from the
  EmailPal export.
- Chuck adds `do_not_contact` and `existing_client` entries directly.
- Entries are **never deleted**. To reverse one, Chuck adds an override.

## Overrides

Contacting a suppressed record requires Chuck's written approval that names
the specific email/domain/company. Log it as:

```yaml
suppression_override:
  entry_id: SUP-0000
  value: owner@placeholder-roofing.example
  approved_by: Chuck
  approved_at: 2026-01-01T00:00:00Z
  approval_text: "<quote of Chuck's message>"
  scope: one campaign (CMP-0000) | permanent
```

`complaint` and `legal` entries are never overridden by an agent proposal;
Chuck must raise it directly.

## Storage (TODO/verify)

The canonical list location is not yet decided. Options: an n8n-managed data
table or sheet, or EmailPal's own suppression/blocklist feature if it has one.
**TODO/verify:** whether EmailPal supports a suppression/blocklist and whether
it can be imported/exported. Until verified, keep the canonical list outside
EmailPal and treat any EmailPal list as a mirror, not the source of truth.
