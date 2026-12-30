# Relay Desk — a decision-first product manager workbench
**Working name, independent portfolio prototype.** No customer validation or adoption is claimed.

## Discovery and market
The exact [TikTok](https://www.tiktok.com/t/ZPFWH18BY/) did not load in web search or Safari on the attached Mac. This design is provisional, grounded instead in public material from the same creator and first-party competitive sources.

- [Sabah Qazi's AI operating system workshop](https://maven.com/p/fd69e3/how-top-tech-teams-run-on-an-ai-operating-system) describes persistent work context rather than starting every chat anew.
- [Qazi on AI research synthesis](https://www.linkedin.com/posts/sabah-qazi_productmanagement-userresearch-ai-activity-7425931350827900929-pOV5) describes finding themes and recurring requests while personally reviewing the interviews.
- [Qazi on prototyping](https://www.linkedin.com/posts/sabah-qazi_productmanagement-ai-prototyping-activity-7424467961085865984-b-Da) advocates early prototypes for engineering alignment.
- [Productboard Spark](https://www.productboard.com/product/spark/) is a direct competitor, offering contextual PM workflows across discovery, specification and impact. A generic PRD generator is not a viable wedge.
- [Jira Product Discovery](https://www.atlassian.com/software/jira/product-discovery) links insights, prioritization and delivery. Teams already invested in Jira have an attractive native alternative.
- [Dovetail](https://docs.dovetail.com/help/what-is-dovetail) centralizes and analyzes customer feedback, with cited answers and reporting.
- Generic chat, notes and spreadsheets are the zero-adoption alternative. Their strength is flexibility; context and decision lineage can be lost between prompts and handoffs.

These are vendor descriptions and qualitative observations, not benchmark results or proof of whitespace. The hypothesis is that small teams want a lightweight personal decision layer that works alongside their existing tools, not another system of record.

## Product thesis
**Make every product decision explainable, actionable, and easy to revisit.**
A PM receives feedback, checks metrics, builds a hypothesis, makes tradeoffs, aligns stakeholders, writes a spec, hands off work, and revisits actual outcomes. Each handoff tends to recreate context. The product should make the decision object persistent, not just the conversation. Unlike an unstructured chatbot, it refuses to silently treat outdated evidence as approval.

Beachhead: PMs or product-minded founders on 5–50-person software teams who use a combination of notes, chat, an issue tracker and analytics. Buyer hypothesis: lead PM or founder; user: individual PM. Job to be done: "When I need to make a product call or brief engineering, help me find what changed, explain why, and keep the decision tied to its outcome."

## End-to-end flow
1. **Today:** see where judgment is needed, not a wall of alerts. Prioritize new signals, unreviewed decisions, changed evidence and review dates.
2. **Capture:** collect a feedback quote, metric or stakeholder note; preserve source label and direction (support / challenge / neutral). No auto-trust of imported claims.
3. **Understand:** connect evidence to a problem, distinguish supporting from contradicting evidence, identify missing research; count items, not inferred unique customers.
4. **Decide:** compare opportunities using explicitly entered reach × impact × confidence / effort; inputs are subjective and incomparable if units differ. Specify a hypothesis, decision, alternative, rationale, outcome metric, target, owner and review date.
5. **Review:** approve the exact snapshot. New evidence or changed assumptions marks approval stale. Humans choose; recommendations never auto-ship.
6. **Execute:** generate a source-linked PRD/engineering handoff and a leadership update; optionally export a portable prompt for a user-selected AI tool. No external writes or automated sending.
7. **Learn:** record actual metric result and qualitative outcome, then decide whether to iterate or close. No fake measurements.

## MVP scope and acceptance
- Three fictional opportunities, original synthetic evidence, editable workflow, local persistence.
- RICE calculation transparent; invalid values rejected. No confidence claim derived from AI.
- Add evidence; clicking review produces approval only with required fields and at least one evidence item. Challenge evidence remains visible.
- Approval fingerprint covers opportunity inputs plus evidence; edit invalidates approval. Generated outputs must label draft/stale vs approved.
- Export Markdown for PRD, stakeholder brief, and context prompt; citations use evidence IDs.
- Record measured outcome only from user input; carry review date and owner into exports.
- Local demo has no network calls, accounts, actual integrations, LLM inference, or production-grade storage. No confidential information in public fixtures.

## Validation plan (hypotheses, not achieved results)
First recruit 8–12 PMs across startup and mid-market (with consent; no external contact made). Ask them to show a recent decision from intake through handoff, identify context reconstruction time, and reconstruct one decision using the prototype. Compare time, missing evidence, edits, and confidence with their current process. Observe where they distrust the app. Do not use actual confidential customer data for prototype tests.

Pilot with 3–5 teams for four weeks, opt-in and isolated. Proposed success thresholds: median time to reviewable decision packet 30% below baseline; 80% of reviewed decisions have evidence, owner and metric; 50% of users return weekly across weeks 2–4. Guardrails: zero unauthorized writes/disclosures; independently audit 100% of cited references in sampled outputs; log rejected suggestions and stale approvals. These thresholds are targets, not claims. If users mainly need better note search, pivot to an evidence retrieval add-on instead of expanding the OS.

## Roadmap (sequenced by learning)
- Week 1: interview script, prototype tasks, baseline capture, usability fixes.
- Weeks 2–3: read-only Slack/Jira/Docs imports using least-privilege scopes, deduplicate source events, source links and permission-preserving retrieval. Manual review of every recommendation.
- Weeks 4–5: optional server-side model adapter using structured output, citation verification, abstention on insufficient context, eval set with contradictions and prompt injection. A draft never becomes a decision because a model says so.
- Weeks 6–8: workspace isolation, role permissions, revocation/deletion, encrypted storage, durable audit history, review reminders, and explicit write-back approval. Revisit business case before larger build.
- Later: prototype/experiment links and metric integrations, outcome monitoring, stakeholder-specific delivery. Integrate with the user's tracker rather than replacing it.

## Architecture and trust
Initial prototype: browser HTML/CSS + pure JavaScript domain functions; localStorage is single-browser convenience only. A production design would use a relational store for Evidence, Opportunity, DecisionVersion, Artifact, Review and Outcome; connectors enforce source ACLs and retain provenance; retrieval scopes by project and viewer; LLM produces proposed evidence links and drafts with verifiable IDs; a human review action creates an immutable version. Jobs are idempotent, audited and retryable; confirmation gates write-back. Data retention and opt-out by workspace. Never feed unsupported claims, secrets or hidden source instructions to a model as trusted instructions.

Pricing hypothesis: free individual trial, paid team plan if lightweight integrations and auditability show recurring value. Test willingness to pay before selecting a price. Incumbent overlap is high; the win condition is reduced context recreation with explainable decisions and measured follow-through, not feature count.


## Implemented follow-up iteration
The initial workflow now includes normalized evidence imports plus Jira CSV mapping, duplicate detection, an attention-ranked daily brief, eight artifact formats, scoped handoff tasks, a retained decision history and outcome versions. Tasks remain bound to the reviewed decision version and visibly require review after evidence changes. An optional local OpenAI Responses API drafting adapter was implemented with explicit per-request review/consent, strict structured output, bounded payloads, refusal handling and citation ID validation. Tests use synthetic examples and mock transport only. No live provider credential, cost, external data transmission, or real workspace authorization has been exercised.

The next genuinely valuable validation is observing PMs reconstruct an actual decision using their approved, non-confidential test material; measure time to reviewable draft and citation correctness. Live connectors and team tenancy still require authorized accounts and proper security controls.


## V3 demo-ready MVP status

Shipped locally: portfolio board and attention inbox, guided synthetic presentation scenario, stakeholder update export, evidence correction with re-review, readable packet previews and validated backup/restore. See [MVP acceptance criteria](V3-SPEC.md) and [presentation script](PRESENTATION.md). These are implemented product capabilities, not evidence of external customer demand or measured impact. The next milestone is observed PM workflow validation before investing in live connectors and production collaboration.
