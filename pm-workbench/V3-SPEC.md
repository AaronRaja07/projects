# V3 — from demo to daily workbench

## Goal
Reduce repeated navigation and manual stakeholder preparation while keeping the reviewed evidence and decision lineage intact.

## Acceptance criteria
- A cross-opportunity board shows Discovery, Ready to deliver, In delivery, Needs attention, and Learning recorded. Stale or overdue items take precedence. PM can filter or search and jump directly to an opportunity.
- A prioritized action inbox highlights stale judgments, blocked work, overdue tasks and due outcome reviews. Status derives from saved records, not guessed AI sentiment.
- A weekly stakeholder update is downloadable with ownership, review dates, actual outcomes and blockers. No automatic external communication.
- Correct evidence, including direction, without changing its ID; prior snapshots remain intact and associated approvals become stale. Do not silently mutate history.
- A portable JSON backup supports validated restore, with explicit replace confirmation. Invalid data must not replace the current workspace. Add a clean workspace option separate from the fictional seed. No network required.
- Focused section navigation and mobile layout retain all prior functions. Unsaved edits visibly block export and workflow actions that could imply review.
- Existing V1/V2 saved state remains readable; test all prior functionality and new behavior. No live providers, credentials or data transfer.
