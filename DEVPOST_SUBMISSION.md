# CiteGraph-IR Devpost submission

## Elevator pitch

CiteGraph-IR is a zero-dependency retrieval workbench that shows exactly how hybrid search, citation re-ranking, abstention, and evidence attribution behave on a 40-document scientific citation collection. It turns retrieval quality and refusal behavior into live, inspectable evidence rather than a single opaque score.

## Links

- Live demo: [https://aariv.xyz/citegraph-ir/](https://aariv.xyz/citegraph-ir/)
- Repository: [https://github.com/draarivpatel-ui/citegraph-ir](https://github.com/draarivpatel-ui/citegraph-ir)

## 60-second judge demo script

1. **0 to 10 seconds, Summary page:** Open the live demo. Point to the KPI cards for NDCG at 10, AUROC, coverage, false answer rate, ECE, and evaluation queries, then the stage table comparing Lexical BM25, Dense TF-IDF, Fused RRF, and Re-ranked PageRank.
2. **10 to 25 seconds, Retrieval lab:** Open **The retrieval lab**. The first **PageRank** example chip runs automatically. Point to the **ANSWER** badge, the abstention score, the **Ranked by stage** table, and the **Evidence attribution ledger** with covered and missing claim terms.
3. **25 to 35 seconds, Refusal behavior:** Click the **out of collection** example chip. The badge changes to **ABSTAIN**, and the leading evidence panel says **Refused, so no span is offered.** Move the **Abstention threshold** slider to show the decision rerun; use the **Score column** selector to switch between **Stage ranks**, **Stage scores**, and **Rank change, lexical to re-ranked**.
4. **35 to 45 seconds, Calibration sweep:** Open **Calibration sweep**. Drag **Inspect an operating point** or click a row in **Every threshold**. The readout reports threshold, coverage, false answers, accuracy, ECE, and AUROC, while the chart marks the chosen operating point.
5. **45 to 60 seconds, Cascade lab:** Open **The cascade lab**. Click **Retract primary source** and watch the evidence-state KPI cards and support graph update. In **Checksummed audit export**, click **Tamper check**; the page reports that the single digit edit was detected. Finish with **Run self tests** and the live pass count.

## Inspiration

Scientific search systems often look precise until a question falls outside the collection or a key source is retracted. The project was inspired by that gap: a retrieval demo should not only rank documents, it should show when it refuses to answer, which claim terms are unsupported, and how dependent conclusions are on fragile citation chains.

## What it does

CiteGraph-IR bundles a 40-document scientific citation collection and 41 hand-judged evaluation questions. It ranks documents with Okapi BM25 and character trigram TF-IDF, fuses the runs with Reciprocal Rank Fusion, and re-ranks them with personalized PageRank over the citation graph. An abstention head combines evidence coverage, top-two agreement, top confidence, and out-of-vocabulary ratio to decide whether a question should be answered.

The browser workbench has four linked pages: a summary dashboard, an interactive retrieval lab, a calibration sweep, and a cascade lab. The cascade lab treats citations as support structure, detects circular rings with exact strongly connected components, simulates retractions, counts independent support chains, and exports a checksummed audit report as JSON, CSV, or Markdown.

The summary page now opens with a 1-click **Run 30s Judge Demo** button. It reruns the real BM25, fusion and personalized PageRank pipeline on a bundled answerable question and an out of collection question, then shows a live proof card with citation-grounded evidence coverage, the abstention decision, the rank path and ECE/AUROC calibration over all 41 evaluation queries.

## How we built it

The engine is plain JavaScript ES modules with no runtime dependencies. The same modules power the browser pages, the Node test suite, and the report projection used by the Python command line driver. The interface is static HTML, SVG, and CSS, with a strict content security policy and no remote runtime assets. SHA-256, canonical JSON serialization, URL hash bookmarking, spreadsheet-safe CSV escaping, and a DOM-shimmed browser test harness are implemented in the repository.

## Challenges

The hardest problem was separating ranking quality from decision quality. A score can order answerable and unanswerable questions well while still being poorly calibrated in absolute terms, so the sweep reports AUROC and ECE side by side. Evidence attribution was also easy to overclaim; the implementation deliberately reports lexical, idf-weighted term coverage rather than semantic entailment. Finally, the cascade analysis needed exact graph algorithms while remaining fast enough to rerun interactively in a static page.

## Accomplishments

- The complete workbench runs as static files with no package install, build step, CDN, model service, or external API.
- Every dashboard number is computed in the browser from the same modules exercised by the local suite.
- The collection contains 40 documents and the evaluation set contains 41 queries: 36 answerable and 5 unanswerable.
- The published re-ranked stage reports NDCG at 10 of 0.9344, abstention AUROC of 0.9889, coverage of 88.9 percent at the chosen threshold, and a false answer rate of 0.0 percent on the bundled evaluation set.
- The cascade lab includes exact Tarjan components, vertex-disjoint chain counting, retraction monotonicity checks, deterministic audit exports, tamper detection, and in-page self tests.

## What we learned

A useful retrieval evaluation has to expose the operating point, not just a leaderboard metric. Small pipeline stages can have very different effects: fusion reorders much of the collection while citation re-ranking is a smaller perturbation in this bundled benchmark. We also learned that honest uncertainty language matters as much as the score itself, especially when a system refuses a question or when a citation chain is structurally rather than scientifically supportive.

## What's next

Next steps are importing larger corpora, learning a calibrated abstention model from labeled data, adding semantic evidence attribution alongside lexical coverage, strengthening audit signing beyond an unkeyed digest, and exposing more comparative baselines without giving up the zero-dependency browser workbench.

## AI assistance disclosure

AI-assisted coding and documentation support was used as an implementation aid. The author remains responsible for the design, validation, and submission text. All project behavior is reproducible from the source in this repository, and no external AI service is required at runtime.

## Local verification

Canonical test command:

```sh
npm test
```

Equivalent direct command:

```sh
node --experimental-vm-modules --test test/
```

The project has zero package dependencies, so no `npm install` step is required. Node.js 18 or newer is the documented runtime requirement.
