# Aaron Raja · Product × Engineering

Three independently authored, runnable portfolio prototypes connecting product judgment, software, and data operations. Every record is synthetic; every result describes a simulation. No production adoption, customer interviews, or business impact is claimed.

**Public portfolio:** [Open the public portfolio](https://aaronraja07.github.io/projects/)

- [Mission Control](https://aaronraja07.github.io/projects/mission-control/)
- [Launch Decision Lab](https://aaronraja07.github.io/projects/signal-lab/)
- [Relay Operations](https://aaronraja07.github.io/projects/pipeline-rescue/)
- [Relay Desk](https://aaronraja07.github.io/projects/pm-workbench/)
- [Rating Tracker](https://aaronraja07.github.io/projects/rating-tracker/)

No sign-in is required. Hosted demos use generated data and browser-local computation; Relay and Mission Control edits stay in each visitor’s browser.

## Run the portfolio

Requires Python 3.10+; no third-party packages, API keys, or cloud accounts.

```bash
git clone https://github.com/AaronRaja07/projects.git
cd projects
python3 server.py
```

Open **http://127.0.0.1:8000**. Use `python3 server.py --port 8001` if needed. Stop with Ctrl+C. Run from the repository root so all three demos share the same assets and server.

| Project | Decision it supports | Working capability | Start here |
| --- | --- | --- | --- |
| [Mission Control](mission-control/) | What should a delivery lead unblock, re-scope, or review? | Story-level rollups, capacity/scope changes, Monte Carlo forecast, dependency analysis, report export, editable reviews | [Guide](mission-control/README.md) |
| [Launch Decision Lab](signal-lab/) | Should a PM ship an onboarding change, and what fits next? | User-level synthetic experiments, intervals, assignment checks, guardrails, dependency-constrained roadmap | [Guide](signal-lab/README.md) |
| [Relay Operations](pipeline-rescue/) | Which data failures and shipment risks deserve intervention? | SQLite validation/quarantine, lineage, idempotent replay, disruption recovery, budget allocation | [Guide](pipeline-rescue/README.md) |

[Delivery dashboard case study](mission-control/CASE-STUDY.md) · [Portfolio design and role relevance](PORTFOLIO.md) · [Data provenance](DATA-PROVENANCE.md) · [Recruiter walkthrough](DEMO.md)

## Additional projects

- [Relay Desk — Product Workbench](pm-workbench/) connects research evidence to reviewed product decisions, handoff packets, and outcomes. [Research and MVP plan](pm-workbench/PRODUCT-BRIEF.md) · [Run guide](pm-workbench/README.md). The demo-ready MVP includes a live portfolio board, action inbox, evidence correction, CSV imports, review history, task gates, handoff previews, outcome review and portable JSON backups. [Three-minute demo](pm-workbench/PRESENTATION.md). An optional local-only AI drafting adapter is disabled by default.

- [Rating Tracker](rating-tracker/) records personal ratings and notes locally in the browser.
- [Argus](https://github.com/AaronRaja07/argus) detects service anomalies relative to traffic load and includes a fault-injection benchmark.

## Decision logs

Open **Decision log** in any of the four apps. Record a choice, its owner, a
review date, the alternatives considered, and what evidence would change
your mind. Each decision keeps a snapshot of the evidence shown when the
log was opened. Add the actual outcome at review time or export the log
as Markdown for a stakeholder update.

Mission Control captures the active delivery filters and progress. Launch
Decision Lab captures effect sizes, intervals, and run parameters. Relay
Operations captures the intervention budget and the comparison against its
first-due policy. Rating Tracker captures category counts and averages,
with titles and notes omitted from the evidence snapshot. Logs live in the
browser and are scoped to each app. Export a copy before clearing site data.

## Verification

```bash
python3 -m unittest discover -s tests -v
node --test tests/*.cjs  # optional Node.js 18+ for all hosted-adapter/export checks
```

Verified in this build: 70 Python tests and 62 JavaScript tests pass. Browser/Python metrics and dependency results match across 840 filter combinations. The tests exercise aggregation semantics, forecast behavior, experiment policies, roadmap constraints, pipeline replay, intervention budgets, and accessible exports. Signal inference matches the Python reference on 9,700 identical users; Relay matches full Python outputs across fault, repair, replay, and budget scenarios. See each guide for algorithm details and limitations.

## Architecture

`server.py` serves the portfolio and reference Python APIs under `/api/mission`, `/api/signal`, and `/api/pipeline`. The source retains a real SQLite implementation for Relay; its hosted adapter uses browser-local logical tables and localStorage. Signal’s interface uses its JavaScript engine, while the Python API remains available for reference and parity checks. Shared HTML/CSS/JavaScript keeps the interface coherent. Each project owns its domain logic and generated fixtures. Local SQLite/JSON state lives in ignored `.demo-state/`; hosted state stays in the visitor’s browser. Reset controls restore deterministic seeds.

The server binds to loopback and is intended for local demos. It is not a production multi-user service. Before internet deployment it would need authentication, authorization, tenancy, operational controls, and a deliberate persistence strategy.

## Public content boundary

Only original implementation, generated fixtures, and authored documentation belong here. Do not add employer source, screenshots, credentials, private records, original exports, or source archives. See [DATA-PROVENANCE.md](DATA-PROVENANCE.md).

## Scope

This is a focused portfolio, not a claim to replicate proprietary systems or distributed infrastructure. External production connectors, multi-user authentication, shared cloud persistence, and production scale are documented extension points. All three projects are hosted as browser-local sandboxes; backend/cloud scaling is described as a future extension, not claimed as a deployed capability.

## Rebuild the hosted Product Lab

The Site manifest and credentials stay in a separate registered Site checkout. `python3 tools/build-product-lab.py /absolute/path/to/site-checkout` packages only the public HTML, CSS, JavaScript, fixtures, and documentation. It includes both new demos and links to Mission Control. Source helper packaging/deployment follows the Sites workflow; no credential is stored in this repository.
