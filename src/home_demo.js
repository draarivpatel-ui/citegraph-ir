/**
 * home_demo.js - one click proof that the shipped engine can both answer with
 * evidence and refuse a question outside the collection.
 *
 * The module writes only through textContent and classList. It reuses the same
 * BM25, fusion, PageRank, attribution and calibration functions as the test
 * suite, so no verdict on the home page is a stored screenshot or a hard coded
 * demo value.
 */

import { buildEngine, evaluateAbstention, runAllStages } from "./benchmark.js";
import { ANSWERABLE, UNANSWERABLE } from "./evaluation_set.js";
import { abstentionScore, shouldAnswer } from "./ir_engine.js";
import { attributeRunEvidence } from "./provenance.js";

const $ = (id) => typeof document === "undefined" ? null : document.getElementById(id);
const els = {
  run: $("judge-demo-run"),
  status: $("judge-demo-status"),
  proof: $("judge-proof"),
  badge: $("judge-badge"),
  verdict: $("judge-verdict"),
  answer: $("judge-answer-proof"),
  refusal: $("judge-refusal-proof"),
  ranks: $("judge-rank-proof"),
  calibration: $("judge-calibration-proof"),
  evidence: $("judge-evidence")
};

const READY = "Ready: BM25, fusion, PageRank, evidence coverage and abstention will rerun live.";

function fixed(value, digits = 4) {
  return Number.isFinite(value) ? value.toFixed(digits) : "n/a";
}

function percent(value) {
  return Number.isFinite(value) ? `${(value * 100).toFixed(1)}%` : "n/a";
}

function rankOf(run, id) {
  const index = run.findIndex((entry) => entry.id === id);
  return index === -1 ? null : index + 1;
}

function clip(text, limit = 230) {
  if (typeof text !== "string" || text.length === 0) return "No evidence span was produced.";
  return text.length <= limit ? text : `${text.slice(0, limit - 3)}...`;
}

function setProofState(pass) {
  els.badge.textContent = pass ? "PASS" : "REVIEW";
  els.badge.classList.toggle("badge-good", pass);
  els.badge.classList.toggle("badge-review", !pass);
}

function evaluateDemo() {
  const engine = buildEngine();
  const calibration = evaluateAbstention(engine);
  const signals = {
    idf: engine.index.idf,
    docFrequency: engine.index.docFrequency
  };
  const answerQuery = ANSWERABLE.find((query) => query.id === "q-bm25-saturation") ?? ANSWERABLE[0];
  const refusalQuery = UNANSWERABLE.find((query) => query.id === "u-hopping") ?? UNANSWERABLE[0];

  const answerRuns = runAllStages(engine, answerQuery.text);
  const refusalRuns = runAllStages(engine, refusalQuery.text);
  const answerRun = answerRuns.reranked;
  const refusalRun = refusalRuns.reranked;
  const canonical = answerQuery.relevant[0];
  const topAnswer = answerRun[0] ?? null;
  const answerScore = abstentionScore(answerRun, answerQuery.text, engine.bodiesById, signals);
  const refusalScore = abstentionScore(refusalRun, refusalQuery.text, engine.bodiesById, signals);
  const attribution = attributeRunEvidence(answerRun, answerQuery.text, engine.bodiesById, engine.index.idf, { topN: 4 });

  const threshold = calibration.threshold;
  const answerDecision = shouldAnswer(answerScore, threshold);
  const refusalDecision = shouldAnswer(refusalScore, threshold);
  const canonicalPass = topAnswer?.id === canonical;
  const groundingPass = canonicalPass && answerDecision && attribution.topCoverage >= 0.8;
  const refusalPass = !refusalDecision && refusalScore < threshold;
  const calibrationPass = Number.isFinite(calibration.ece) &&
    calibration.ece >= 0 && calibration.ece <= 1 && calibration.auroc >= 0.85;
  const proofPass = groundingPass && refusalPass && calibrationPass;

  const bm25Rank = rankOf(answerRuns.lexical, canonical);
  const fusedRank = rankOf(answerRuns.fused, canonical);
  const pageRankRank = rankOf(answerRun, canonical);
  const authority = topAnswer && Number.isFinite(topAnswer.authority) ? `, authority ${fixed(topAnswer.authority)}` : "";
  const firstSpan = attribution.perDocument[0]?.spans?.[0]?.sentence ?? null;

  return {
    proofPass,
    threshold,
    answerQuery,
    refusalQuery,
    canonical,
    topAnswer,
    answerScore,
    refusalScore,
    answerDecision,
    refusalDecision,
    attribution,
    calibration,
    bm25Rank,
    fusedRank,
    pageRankRank,
    authority,
    firstSpan
  };
}

function renderDemo(result) {
  els.proof.hidden = false;
  setProofState(result.proofPass);

  els.verdict.textContent = result.proofPass
    ? "PASS: one live run answers the grounded question and refuses the out of collection question, with calibration evidence attached."
    : "REVIEW: at least one grounding, abstention or calibration check did not meet the live proof bar.";

  els.answer.textContent = `${result.answerDecision ? "ANSWER" : "ABSTAIN"} ${result.topAnswer?.id ?? "none"}, coverage ${percent(result.attribution.topCoverage)}, score ${fixed(result.answerScore)}`;
  els.refusal.textContent = `${result.refusalDecision ? "ANSWER" : "ABSTAIN"} ${result.refusalQuery.id}, score ${fixed(result.refusalScore)} against threshold ${fixed(result.threshold, 2)}`;
  els.ranks.textContent = `${result.canonical}: BM25 rank ${result.bm25Rank ?? "n/a"}, fused rank ${result.fusedRank ?? "n/a"}, PageRank rank ${result.pageRankRank ?? "n/a"}${result.authority}`;
  els.calibration.textContent = `ECE ${fixed(result.calibration.ece)}, AUROC ${fixed(result.calibration.auroc)}, ${result.calibration.items.length} evaluation queries`;
  els.evidence.textContent = `Evidence span: ${clip(result.firstSpan)}`;
}

async function runJudgeDemo() {
  els.run.disabled = true;
  els.status.textContent = "Running live BM25, fusion, PageRank and calibration proof...";
  await new Promise((resolve) => setTimeout(resolve, 20));
  try {
    const result = evaluateDemo();
    renderDemo(result);
    els.status.textContent = result.proofPass
      ? `Demo complete: ${result.answerQuery.id} was answered with evidence and ${result.refusalQuery.id} was refused.`
      : "Demo complete with a review verdict; inspect the proof card values.";
  } catch (error) {
    els.proof.hidden = false;
    setProofState(false);
    els.verdict.textContent = `REVIEW: the live demo could not finish: ${error.message}`;
    els.status.textContent = "Demo failed before the proof card could be completed.";
  } finally {
    els.run.disabled = false;
  }
}

if (Object.values(els).every(Boolean)) {
  els.status.textContent = READY;
  els.run.addEventListener("click", () => {
    void runJudgeDemo();
  });
}
