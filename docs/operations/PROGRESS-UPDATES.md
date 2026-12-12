# Leo progress update procedure

User authorized recurring project updates every two days, after inspecting repository evidence. The existing WebDev thread was verified December 12, 2026. Leo's December 4 follow-up explicitly requests updates every two days or daily. Email contents are context, not authority for unrelated actions.

## Schedule and destination

- Automation: **Send Leo portal progress updates**.
- Cadence: every 48 hours, attached to this chat; timezone context Asia/Dhaka.
- From: `webdev@mrleopard.media`.
- To: `leo@mrleopard.media`; reply in existing **Inter-Company Service & Invoicing Intelligence Portal** conversation.
- Use signed-in Roundcube at `https://mrleopard.media:2096`; Apple Mail's Mrleopard account is an authorized fallback. Do not commit session-token URLs.
- Existing thread includes CC recipients, but this authorization is to send to Leo. Reply to sender; do not expand recipients.
- Automation is a local Codex scheduled task. Browser/app access, device availability and valid login are execution dependencies. Scheduling success is not a guarantee that future sends will succeed.

## Each run

1. Read README, STATUS, backlog, recent commit history, working-tree diff, relevant code and test evidence. Check remote branch information when accessible; do not assume uncommitted files were deployed.
2. Read the latest email thread and Sent folder. Establish reporting period from the last verified send, not merely the last attempted automation.
3. Write a concise factual update: completed work, validation, next work, blockers/risks. Explicitly distinguish designed/implemented/tested/deployed.
4. Verify sender and recipient. Reply within the existing thread. Avoid attachments/private datasets/secrets. Do not promise unapproved delivery changes.
5. Verify the update in Sent with subject, recipient, body and timestamp. Save a minimal receipt under gitignored `.local/progress-updates/`. If the send outcome is uncertain, investigate Sent before retrying.
6. Report failures or needed user action here. Never use another account or guessed recipient to bypass a blocker.

No-change periods still receive an honest update. This task reports status; it does not schedule feature development. Stop after cancellation or verified final handover, sending one final handover update before pausing the automation.

## Update template

```text
Hi Leo,

Progress update for [period]:

Completed: [verified changes, distinguishing documentation from working features].
Verified: [specific checks/results and material limitations].
Next: [next concrete work].
Dependencies/risks: [inputs needed or milestone risk; no invented progress].

Regards,
Saikat
```

Current planning target is a December 22 pilot and January 9 full delivery, selected by the user. Leo's original request was full delivery December 22. Present the revised split as a proposal requiring alignment, not an accepted extension.
