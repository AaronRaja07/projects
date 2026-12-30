# Relay Desk — product manager workbench

A standalone, dependency-free research-to-decision workflow. Evidence, tradeoffs, approval, handoff and outcome live on the same opportunity instead of being reconstructed across separate chats, docs and trackers.

## Run
From the repository root:

```sh
python3 server.py
```

Open http://127.0.0.1:8000/pm-workbench/. If port 8000 is occupied, pass `--port 8769`. The app also works as a static site; no credentials or dependencies required.

## Try the five-minute walkthrough

1. Read the decision queue and select **Shorten workspace setup**. It includes supporting signals and a challenge from a solo user.
2. Add a fictional observation via **Log a signal**. Notice the evidence appears in the handoff with an ID and original text.
3. Edit the RICE inputs and write the decision (e.g. prototype a skippable setup checklist), alternative, rationale, success metric, target, owner, and review date. Save and approve the snapshot after checking both supporting and challenging evidence.
4. Switch the handoff format to PRD, stakeholder brief or portable AI context prompt. Copy or download Markdown. New evidence or changed decision inputs mark the prior approval **Needs re-review**, even if the new evidence is supportive.
5. Enter a fictional measured result and learning while the current decision is approved. The outcome identifies the approval version. Revisit the decision or add an opportunity; the state persists when you refresh.

The default demo uses manually entered observations or reviewed CSV imports and user-selected evidence relationships. It formats structured context into Markdown. A separate opt-in local API adapter can request structured cited drafts; it cannot approve, send stakeholder messages, update Jira/Slack, or run experiments. LocalStorage is not an immutable audit system, secure store or multi-user system; exports are ordinary local files. Do not enter employer/customer confidential records.

## Design and research
See [PRODUCT-BRIEF.md](PRODUCT-BRIEF.md): jobs-to-be-done, market alternatives, differentiation hypothesis, product flow, acceptance criteria, privacy boundaries, validation targets and phased roadmap. The original short video could not be retrieved, so its contents are not represented as verified.

## Model and verification
- `model.js`: deterministic evidence ledger and scoring; approval compares a canonical JSON snapshot of current decision fields + linked source records. Each new review retains its canonical snapshot and outcome; the latest approval is compared against live evidence. Delivery tasks retain their decision version and require explicit re-review when it changes. Local history is editable browser state, not an immutable audit log.
- `app.js`: local state and interaction; text is rendered with DOM textContent, not injected as HTML. No external network calls in the default/static workflow; optional AI sends only reviewed context through the localhost adapter.
- `desk.css`: responsive desktop/mobile layout, labeled forms and visible focus.
- RICE = reach per month × impact (0–3) × confidence (% / 100) ÷ person-weeks. The score is for prioritization conversation, not scientific measurement.
- Tests: `node --test tests/test_pm_workbench.cjs` from repo root.

All default records are fictional and independently authored. No real user research or business impact is claimed. The product positioning and metric targets are hypotheses.


## Workflow expansion

- **Daily brief:** prioritizes stale approvals and overdue outcome reviews before drafts; exports a Markdown digest with reviewed delivery tasks.
- **Bulk evidence:** paste normalized CSV with `kind,source,direction,text` (kinds Interview, Support, Metric, Stakeholder, Research; directions support, challenge, neutral). Preview before importing; malformed rows abort the entire import, identical rows are deduplicated. Jira issue CSV accepts `Issue key,Summary` and optional `Description,Status` and marks imported issue context neutral. No live account access.
- **Artifact studio:** PRD and engineering handoff, research synthesis, experiment plan, stakeholder brief, meeting preparation, ticket draft, launch readiness, and portable AI context prompt, all traceable to the same records. Optional fields set explicit scope, criteria, dependencies, and guardrails. Missing inputs remain marked.
- **Delivery and reviews:** approve a version, create local tasks with owners/dates, set Ready/In progress/Blocked/Done. A changed decision freezes task status until explicit rebind to a reviewed version; prior version IDs remain. Inspect version snapshots and outcomes in Review history.
- **Outcome loop:** a newer approval requires its own measured outcome. A prior version remains available and is not mistaken for new results.

### Optional AI provider (local only; disabled by default)

The Python server exposes a narrowly scoped `GET /api/relay/status` and same-origin `POST /api/relay/draft`. Enable intentionally by setting these environment variables in your local shell or secret manager before starting the server:

```sh
export RELAY_DESK_AI_ENABLED=1
export RELAY_DESK_AI_MODEL=<your-supported-structured-output-model>
# Set OPENAI_API_KEY securely outside files and shell history.
python3 server.py
```

The UI shows the exact selected opportunity and evidence JSON; check consent for each request and click Generate cited draft. The adapter uses the [OpenAI Responses API structured outputs](https://developers.openai.com/api/docs/guides/structured-outputs?api-mode=responses), fixed HTTPS destination, `store: false`, bounded context and output, no tool calls, explicit refusal handling, schema checks, and validates every finding's evidence IDs. ID validation is not fact checking: a human must verify attribution and claims. The model returns only a draft, never a decision or system mutation. Selected records leave the browser only on opt-in; API costs and provider retention policies still apply. Do not use confidential materials without authorization. No keys or environment values are committed or exposed to the browser. No live provider call has been made in testing; mock transport covers parsing, configuration, refusals, invalid citations and request construction.

## Verification (expanded workflow)

- Pure JavaScript tests for prioritization, evidence imports and deduplication, provenance, approval, version history, tasks, stale gates, output types and persistence.
- Python tests verify the opt-in adapter with a mocked transport and existing server boundaries.
- Manual Chromium run: bulk preview/import, exact duplicate skip, review v1, create task, add evidence, task and decision held, review v2, explicit task rebind, retained version snapshots. No external provider or Jira requests.
- Run all repository tests: `python3 -m unittest discover -s tests -v` and `node --test tests/*.cjs`.
- Known limits: one browser origin and single-user state, no automated live Slack/Jira/Docs OAuth, no server persistence, no production access controls, no background notifications. Build those only after validating recurring workflow demand.

## V3 — demo-ready MVP

The first visit now starts with an illustrative, fully populated product portfolio. A returning browser retains its prior workspace. Use **Load presentation demo** to reset to the complete fictional scenario; export a backup first if keeping prior work.

- **Portfolio overview:** status lanes derive from actual approvals, delivery tasks and outcomes; filter and search without opening every opportunity.
- **Action inbox:** stale decisions, overdue reviews, blocked or overdue work and tasks tied to an old approval are highlighted. Open an item directly in the relevant section.
- **Evidence correction:** retain the original source ID, correct source/text/direction, and re-review the affected decision. Prior reviewed snapshots remain intact.
- **Handoff preview:** read the generated packet in the interface, switch to raw Markdown, or download the source document. Templates remain deterministic; AI is optional.
- **Stakeholder update:** download an across-portfolio digest containing decision status, owners, review dates, blockers, task progress and measured outcomes.
- **Workspace portability:** export a JSON backup, validate and restore with explicit confirmation, or start a clean workspace. The file contains private local notes; do not share it casually. Invalid restores do not replace the current state.

[Three-minute recruiter/demo script](PRESENTATION.md) · [MVP acceptance criteria](V3-SPEC.md).

**Verified:** 70 Python tests, 62 JavaScript tests (including the new portfolio, backup, approval, evidence correction and presentation fixture tests). Chromium manual verification of portfolio search, inbox navigation, review v2, explicit task rebind, evidence correction invalidation, packet preview, and 390px phone / 1200px desktop widths. No live AI request or third-party ticket update was made. This is a single-user, local-first MVP, not a production collaboration service.
