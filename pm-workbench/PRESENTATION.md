# Relay Desk — 3-minute demonstration

**Opening (20 seconds).** "Product managers don't lack tools; they lack continuity between evidence, decisions, handoffs, and learning. Relay Desk links those steps without requiring another production integration. Every record you'll see is fictional."

## 1. Start on overview (30 seconds)
From the repository root run `python3 server.py` and open `http://127.0.0.1:8000/pm-workbench/`. A clean browser starts with the presentation scenario; if a previous workspace exists, use **Load presentation demo** after backing up any work you want to keep. Point out three live statuses: onboarding decision needs attention, permissions work in delivery, digest experiment has recorded learning.

## 2. Demonstrate why the system exists (45 seconds)
Click **Stale decision — Shorten workspace setup**. A new synthetic interview challenges the earlier conclusion that a checklist benefits everyone. Show the evidence ledger (two supports, two challenges), filter challenges, then open the decision canvas. Adjust the rationale to account for experienced admins; save and approve the reviewed snapshot. A new version appears, with the previous one retained.

## 3. Deliver the decision (45 seconds)
Open **Handoff** and change format from PRD to engineering ticket or stakeholder brief. The packet retains source IDs, scope, measurement target, and tradeoffs. Open **Deliver**. The old task is still explicitly held even though the decision was approved again. Review it against the current version; the task becomes Ready. This is a review gate, not an automated Jira update.

## 4. Close the loop (30 seconds)
Choose **Improve digest relevance** and open **Learn**. The fictional experiment result (+2 percentage points) missed its hypothetical target (+3 points); the lesson is to investigate segmentation before expansion. Show the version-specific history. Return to overview and download the stakeholder update.

## 5. Close (10 seconds)
"The differentiator is an evidence-to-decision lineage that follows a PM into delivery and outcome review. It makes changing your mind visible instead of silently rewriting history."

## What works / what comes next
- Works offline via the static front end; CSV imports, portfolio search, templates, version gates, local task tracker, outcomes, and portable workspace backups are functional.
- Optional AI adapter requires explicit local configuration and consent for each draft. No live API calls are needed in the demo; do not suggest the model validates claims by itself.
- Next validation: interview 5–8 PMs, observe real workflow handoffs with authorized non-confidential inputs, compare time-to-ready-artifact and traceability against their current tools. Then prioritize live connectors or collaboration based on recurring demand. Do not report hypothetical validation targets as measured outcomes.
