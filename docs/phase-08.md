# Engineering copilot

Open AI copilot in the sidebar. Ask one question at a time or select a topic. Answers follow the current simulated shift until reset. Shift brief downloads a local text snapshot of all seven topics.

Try “Why is OEE low?”, “How reliable is quality?” or “Which machine has a warning?”. The browser uses a small multinomial Naive Bayes classifier built from seven lists of English example terms. A match selects a predefined calculation. Ambiguous phrasing can select the wrong topic. Topic buttons bypass the classifier. There is no LLM, external inference service, shift archive search or machinery control.

## Reading the results

The time breakdown allocates planned milliseconds to downtime, running time beyond ideal completed cycles, ideal time for rejects, and ideal time for accepted bottles. The last part is productive time. Incomplete cycles temporarily add to apparent speed losses. Downtime categories describe stop states and do not prove root causes.

Quality uses completed cycles. A single changed outcome moves yield by 100 divided by the number of cycles in percentage points. The short-run reminder below 100 cycles is a display heuristic. Injected defects do not estimate real-world defect rates.

Machine health shares the Phase 7 model. Its uncalibrated risk score and the absolute sensor alerts answer different questions. All energy and sensor values are simulated.

## Regression checks

Run from the repository root after installing dependencies.

    node tests/copilot.mjs
    node tests/health.mjs
    npm run build
