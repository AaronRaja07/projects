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

The demo intentionally uses manually entered observations and user-selected evidence relationships. It does not automatically infer themes, call an LLM, send messages, connect Jira/Slack, or run experiments. It formats structured context into Markdown; the optional prompt lets a PM take that context to an approved AI tool separately, after reviewing the input. LocalStorage is not an immutable audit system, secure store or multi-user system; exports are ordinary local files. Do not enter employer/customer confidential records.

## Design and research
See [PRODUCT-BRIEF.md](PRODUCT-BRIEF.md): jobs-to-be-done, market alternatives, differentiation hypothesis, product flow, acceptance criteria, privacy boundaries, validation targets and phased roadmap. The original short video could not be retrieved, so its contents are not represented as verified.

## Model and verification
- `model.js`: deterministic evidence ledger and scoring; approval compares a canonical JSON snapshot of current decision fields + linked source records. The latest approval is versioned; previous versions are not retained as an immutable log in this MVP. Outcome carries its source review version.
- `app.js`: local state and interaction; text is rendered with DOM textContent, not injected as HTML. No external network calls.
- `desk.css`: responsive desktop/mobile layout, labeled forms and visible focus.
- RICE = reach per month × impact (0–3) × confidence (% / 100) ÷ person-weeks. The score is for prioritization conversation, not scientific measurement.
- Tests: `node --test tests/test_pm_workbench.cjs` from repo root.

All default records are fictional and independently authored. No real user research or business impact is claimed. The product positioning and metric targets are hypotheses.
