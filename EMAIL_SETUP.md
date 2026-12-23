# Solus email setup plan

**Status: NOT CREATED, NOT CONFIGURED, NOT SENT.** No domain, mailbox, mail provider account, DNS record, SPF/DKIM/DMARC record, or Solus email address exists in this workspace. No purchase was made, no account was created, and no message was sent or scheduled. This document is the owner-approved plan to create a professional, strongly protected mailbox later.

**Requested goal:** a Solus email address that is credible, secure, and usable for team contact and opt-in beta questions. **Hard limit:** email infrastructure needs a real domain and provider paid for/owned by the team; an AI agent cannot truthfully create a live mailbox without those accounts and authorization. The legacy website finding and general security posture are in `SECURITY_REVIEW.md`.

## 1. Recommended design

| Choice | Recommendation | Why |
|---|---|---|
| Domain | A team-owned domain separate from `si.gov`, `doe.gov`, `orau.gov`, or any government-looking name; e.g. a neutral project domain chosen and checked by the owner | Avoids implying government affiliation or trademark conflict; lets the team keep the address if a provider changes |
| Mailbox | One primary mailbox `hello@<domain>` on a reputable business mail provider (for example Google Workspace, Microsoft 365, Zoho Mail, or Proton Mail for Business — compare current plans and prices) | Professional domain address, MFA/passkeys, audit and recovery controls, reliable deliverability |
| Aliases (optional) | `feedback@`, `security@`, `team@` as aliases into the same monitored mailbox (or separate labels), not extra unmonitored inboxes | Simple, no forgotten inboxes; only publish `hello@` initially |
| Website contact | Publish `hello@<domain>` only after the mailbox is tested; do not invent an address in advance | A published address that bounces damages trust |
| Human oversight | One named owner + one backup monitor; no shared password | Accountability and fast response if the owner is unavailable |
| Sending model | Transactional replies and small, consented, team-written messages only; no purchased lists and no unsolicited mass email | Protects reputation and complies with anti-spam expectations |

The mailbox is **not** an automated alert channel for the beta feedback backend (the beta server sends no email). Do not send files, logs, credentials, or sensitive personal data to `hello@`; publish that boundary alongside the address.

## 2. Domain and provider setup (owner action, after approval)

1. **Choose and register the domain** with a registrar that supports MFA, registrar lock, DNSSEC, and WHOIS privacy. Use a strong unique password in a password manager; enable MFA immediately. Do not buy a domain that looks like an official government domain or a misspelling of another organization.
2. **Choose the mail provider** after checking current pricing, storage, MFA/passkey support, admin roles, and whether it provides SPF/DKIM/DMARC guidance. Prefer an annual/business plan with support and no advertising scanning if the team wants a clean professional mailbox.
3. **Create the provider account** with an owner-controlled email (not the new mailbox itself), MFA, recovery codes stored offline, and least-privilege admin users. Do not create shared logins.
4. **Add the domain in the provider console** and copy its exact required verification/MX records. Do not guess provider-specific values.
5. **Publish DNS records** at the registrar/DNS provider in this order: provider domain verification TXT → MX → SPF → DKIM. Allow TTL propagation before testing.
6. **Create `hello@<domain>`** and the chosen aliases; set a display name `Solus Team` (or a named team member). Use a clear, non-misleading subject and signature.
7. **Enable MFA/passkeys** on the mailbox; disable SMS-only recovery if better options exist; store recovery codes in a password manager/offline safe; check active sessions and authorized apps.
8. **Disable unnecessary features:** open relay, catch-all, auto-forwarding to personal inboxes unless explicitly approved, POP/IMAP if not needed, third-party add-ons with broad scopes. Enable phishing/spoofing protection and quarantine notifications. Keep provider admin separate from the mailbox login where possible.
9. **Test before publishing:** send from and to the mailbox, reply, check SPF/DKIM/DMARC pass in Gmail/Yahoo/Outlook headers, confirm no mail goes to spam, confirm password reset and MFA recovery work.

## 3. DNS authentication records (templates — substitute provider values)

DNS names are relative to `<domain>`. Provider consoles sometimes combine or host these differently; follow the provider's exact values and do not publish duplicate SPF records.

### SPF (sender policy)

```dns
<domain>.        TXT   "v=spf1 include:<provider-spf-host> -all"
```

- Start with `~all` during rollout if provider guidance recommends it, then move to `-all` once all legitimate senders are listed and test mail passes.
- Keep all mechanisms in the **single** SPF TXT record; ten DNS lookups maximum. Do not add `+all`, do not include servers that never send for the domain.
- If the domain sends no mail at all, an alternative is `v=spf1 -all`.

### DKIM (message signing)

Publish the selector record(s) supplied by the provider, typically a CNAME or TXT such as:

```dns
<selector>._domainkey.<domain>.   CNAME   <provider-target>
# or, if the provider gives a TXT key:
<selector>._domainkey.<domain>.   TXT     "v=DKIM1; k=rsa; p=<provider-public-key>"
```

- Prefer 2048-bit RSA or provider-supported Ed25519; keep the private key only at the provider.
- Use the exact selector(s) from the provider, including any rotation selectors. Verify send test headers show `DKIM-Signature` with `d=<domain>` and `s=<selector>` and a passing result.

### DMARC (alignment and reporting)

Start in monitoring mode, then enforce:

```dns
_dmarc.<domain>.   TXT   "v=DMARC1; p=none; rua=mailto:dmarc-reports@<domain>; adkim=s; aspf=s; pct=100; fo=1"
```

After reviewing aggregate reports and confirming legitimate mail passes both SPF and DKIM alignment (1–2 weeks or longer if volume is low), move to quarantine and then reject:

```dns
_dmarc.<domain>.   TXT   "v=DMARC1; p=reject; sp=reject; rua=mailto:dmarc-reports@<domain>; adkim=s; aspf=s; pct=100; fo=1"
```

- `p=reject` is the strong end state for a domain that sends only through known providers; do not jump there before checking all legitimate senders (website forms, calendar invites, accounting tools, etc.).
- Keep `rua` reporting pointed at a mailbox the team actually monitors; parse reports or use a reporting tool if needed.
- Consider `ruf` only if the team can handle forensic reports and privacy implications; it is optional.

### Optional transport hardening

- **MTA-STS:** publish `_mta-sts.<domain>` TXT and an HTTPS policy endpoint (`https://mta-sts.<domain>/.well-known/mta-sts.txt`) once the provider's requirements are known; helps enforce TLS to the mail host.
- **TLS-RPT:** `_smtp._tls.<domain>` TXT `v=TLSRPTv1; rua=mailto:tls-reports@<domain>` for TLS failure reports.
- **BIMI:** not necessary; requires DMARC reject, brand asset verification, and usually a paid Verified Mark Certificate. Skip unless the team later wants it.
- **CAA:** if the domain uses web TLS, add a CAA record authorizing only the chosen CA(s); ensure it also allows the mail provider's web/ACME needs if applicable.

## 4. Mailbox security baseline

- MFA/passkey required for every user; no SMS-only 2FA; hardware security key for the owner where practical.
- Unique 20+ character passphrase in a password manager; no reuse; no password in documents, repos, chat, or email.
- Recovery codes and backup security key stored offline; owner-controlled recovery email/phone.
- Review active sessions, connected apps/OAuth grants, forwarding rules, filters, and delegate access monthly and after any staff change.
- Use SPF + DKIM + DMARC enforcement; registrar lock + DNSSEC; HTTPS-only webmail; no auto-forward to unmanaged addresses.
- Label and separate messages from visitors; never open unexpected attachments; never send credentials or admin links; verify unusual payment/credential requests out-of-band.
- Keep fewer than five people with admin access; remove access promptly when roles change.
- If compromise is suspected: reset password, revoke all sessions and app passwords, rotate recovery codes, check forwarding/filters, review sent mail, notify the team, and rotate DNS/provider credentials if DNS was touched.

## 5. Professional signature template

Plain text (works in every client; no external images or tracking pixels):

```text
Solus Team
Evidence, not assurances.
hello@<domain> · https://<domain>/

Solus is a student-built, local-first public beta for separated media, file-integrity,
and defensive log evidence. Do not send sensitive files, logs, credentials, or personal
data by email. Beta information: https://<domain>/#/limits
```

Optional named variant once the website is verified live:

```text
Samuel Adeniyi & Ethan Birchenall
Solus — Evidence, not assurances.
Skyline High School · Solus public beta
hello@<domain> · https://<domain>/
```

Do not add government seals, “official,” “government-approved,” or agency logos. Do not claim “100% accurate,” real-world validation, or trial results. Do not send the signature until `https://<domain>/` is actually deployed and verified, or remove the website line before launch.

## 6. Test and verification checklist (after setup)

- [ ] `hello@<domain>` receives mail from external Gmail/Outlook accounts and replies successfully.
- [ ] Message headers show `SPF: PASS`, `DKIM: PASS` (with `d=<domain>`), and `DMARC: PASS` for the aligned domain.
- [ ] A spoofed/unauthorized sender from the domain fails or is quarantined/rejected (test only on a domain you control).
- [ ] DMARC aggregate reports arrive at the reporting mailbox; after review, policy is advanced to `p=quarantine` then `p=reject`.
- [ ] MFA/passcode and recovery codes tested on a second device; active sessions and authorized apps reviewed.
- [ ] Catch-all and unintended forwarding are off; SPF has a single TXT record with `-all` (or `~all` during rollout).
- [ ] Public contact page / README lists the verified address only, with the no-sensitive-data note.
- [ ] Privacy/operator wording names who monitors the mailbox and expected response time (if promised); no guaranteed 24/7 response unless true.

## 7. Outreach boundary (the “messages across the USA” request)

No USA-wide messages were sent, scheduled, or queued, and no recipient list exists. Unsolicited bulk email (spam) is not something this project should send, and using a domain without SPF/DKIM/DMARC and consent would quickly damage deliverability. If the team later wants outreach, do it **after** a verified public launch, from a properly authenticated mailbox, with:

- opt-in recipients only (people who asked for updates, school/club contacts with an existing relationship, or sign-ups with confirmation);
- truthful sender identity, subject, and physical postal address where required by law (for example CAN-SPAM in the U.S.); a working unsubscribe link honored promptly;
- no purchased/scraped lists, no government endorsement implications, and clear beta limits (BUILT NOT VALIDATED, no sensitive data uploads);
- small batches, monitoring of bounces/complaints, and an immediate stop on high complaint rates.

Draft launch note for **opt-in** recipients only — **NOT SENT**:

```text
Subject: Solus public beta — separate evidence, no single trust score

Hi [name],

You asked for updates about Solus, a student-built public beta for checking
media, file integrity, and authorized logs as separate evidence rather than
one trust score. The beta is now online at https://<domain>/ (verify before sending).

What it does: on-device media checks, signed file-integrity cards, defensive
log rules, and plain-language explanations. What it does not do: prove whether
content is true, validate all deepfakes, or replace human review. It is a beta
and remains BUILT NOT VALIDATED for media detection; see https://<domain>/#/limits.

If you try it, we welcome text-only feedback at https://<domain>/#/feedback
(no files or sensitive data). To stop receiving these occasional updates,
reply "unsubscribe" or use [opt-out link].

— The Solus team, Skyline High School
```

## 8. What remains blocked

| Item | Needed to unblock |
|---|---|
| Domain registration | Owner chooses a name, approves cost, and provides registrar access |
| Mail provider account | Owner chooses provider/plan, approves cost, creates account with MFA |
| DNS SPF/DKIM/DMARC records | Actual DNS access and provider-generated values |
| Publishing `hello@<domain>` on site/docs | Verified live mailbox and deployed website |
| Any outreach | Owner-approved opt-in list, authenticated mailbox, compliant content, and explicit send approval |

Nothing in this plan was purchased, created, configured, or sent by the agent.
