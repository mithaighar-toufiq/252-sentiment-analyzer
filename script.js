"use strict";
/* 252 Sentiment Analyzer - local lexicon rule-based demo. No network, no ML model. */

var LEXICON = {
  excellent: 4, amazing: 4, fantastic: 4, wonderful: 4, brilliant: 4, superb: 4,
  outstanding: 4, perfect: 4, awesome: 4, incredible: 4, marvelous: 4, splendid: 4,
  great: 3, lovely: 3, beautiful: 3, happy: 3, glad: 3, pleased: 3, delighted: 3,
  joyful: 3, grateful: 3, impressive: 3, delicious: 3, friendly: 3, helpful: 3,
  enjoy: 3, enjoyed: 3, love: 3, loved: 3, best: 3, favorite: 3, favourite: 3,
  success: 3, successful: 3, win: 3, winner: 3, congratulations: 3, recommend: 3,
  good: 2, nice: 2, fine: 1, decent: 2, pleasant: 2, comfortable: 2, clean: 2,
  fast: 2, quick: 2, easy: 2, smooth: 2, reliable: 2, useful: 2, smart: 2,
  kind: 2, polite: 2, fresh: 2, bright: 2, strong: 2, safe: 2, affordable: 2,
  like: 2, liked: 2, thanks: 2, thank: 2, welcome: 2, hope: 2, hopeful: 2,
  better: 2, improve: 2, improved: 2, progress: 2, quality: 2, value: 1,
  ok: 1, okay: 1, acceptable: 1, fair: 1, calm: 2, peaceful: 3, cozy: 2,
  tasty: 3, yummy: 3, fun: 3, funny: 2, exciting: 3, excited: 3, proud: 3,
  terrible: -4, awful: -4, horrible: -4, dreadful: -4, disgusting: -4, worst: -4,
  hate: -4, hated: -4, furious: -4, pathetic: -4, disastrous: -4, appalling: -4,
  bad: -2, poor: -2, sad: -3, unhappy: -3, angry: -3, disappointed: -3,
  disappointing: -3, boring: -3, rude: -3, dirty: -3, broken: -3, useless: -3,
  stupid: -3, ugly: -3, painful: -3, annoying: -3, frustrating: -3, fail: -3,
  failed: -3, failure: -3, problem: -2, problems: -2, error: -2, errors: -2,
  slow: -2, late: -2, expensive: -2, difficult: -2, hard: -1, weak: -2,
  wrong: -2, sorry: -1, regret: -2, worry: -2, worried: -2, afraid: -3,
  fear: -3, danger: -3, dangerous: -3, hurt: -3, sick: -3, ill: -2,
  tired: -2, cold: -1, noisy: -2, crowded: -2, messy: -2, waste: -3,
  wasted: -3, scam: -4, fraud: -4, cheat: -3, lie: -3, lies: -3,
  crash: -3, crashed: -3, bug: -2, bugs: -2, glitch: -2, complaint: -2,
  complain: -2, refund: -1, cancel: -2, cancelled: -2, delay: -2, delayed: -2,
  lost: -2, lose: -2, loss: -2, damage: -3, damaged: -3, risk: -2,
  worstcase: -4, mediocre: -2, dull: -2, bland: -2, tasteless: -3, stale: -2,
  unfriendly: -3, unhelpful: -3, careless: -3, lazy: -2, greedy: -3
};

var NEGATIONS = {
  not: true, no: true, never: true, cannot: true, cant: true, "can't": true,
  dont: true, "don't": true, doesnt: true, "doesn't": true, didnt: true,
  "didn't": true, isnt: true, "isn't": true, arent: true, "aren't": true,
  wasnt: true, "wasn't": true, werent: true, "weren't": true, wont: true,
  "won't": true, wouldnt: true, "wouldn't": true, couldnt: true,
  "couldn't": true, shouldnt: true, "shouldn't": true, neither: true,
  nor: true, hardly: true, barely: true, scarcely: true, without: true
};

var INTENSIFIERS = {
  extremely: 2.0, incredibly: 1.9, absolutely: 1.8, totally: 1.7,
  completely: 1.7, very: 1.5, really: 1.4, so: 1.3, quite: 1.2,
  pretty: 1.15, fairly: 1.1, somewhat: 0.75, slightly: 0.5,
  mildly: 0.6, bit: 0.7, little: 0.7, rather: 1.1
};

var SAMPLES = [
  { label: "Glowing review", text: "The food was excellent, the staff were very friendly and the place was clean and cozy. I absolutely loved it and will recommend it to everyone." },
  { label: "Bad experience", text: "Terrible service. The food was cold and tasteless, the staff were rude, and we waited so long. A complete waste of money." },
  { label: "Negation test", text: "The movie was not good at all, but the ending was not bad either. Honestly it was not terrible, just boring." },
  { label: "Mixed feelings", text: "The hotel room was beautiful and comfortable, but the breakfast was poor and the wifi was slow and unreliable." },
  { label: "Neutral report", text: "The meeting is scheduled for Tuesday at ten in the morning in the main office building on the second floor." }
];

function escapeHtml(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
}

function tokenize(text) {
  var raw = String(text || "").match(/[A-Za-z]+(?:'[A-Za-z]+)?/g) || [];
  return raw.map(function (w) { return { raw: w, lower: w.toLowerCase() }; });
}

function analyzeSentiment(text) {
  var tokens = tokenize(text);
  var breakdown = [];
  var sum = 0, posCount = 0, negCount = 0, scoredCount = 0;
  var pendingNegation = 0;      /* words remaining in negation window */
  var pendingMultiplier = 1;    /* intensifier waiting for a scored word */
  var pendingMods = [];

  for (var i = 0; i < tokens.length; i++) {
    var tok = tokens[i];
    var word = tok.lower;
    if (NEGATIONS[word]) {
      pendingNegation = 3;
      pendingMods.push("negation: " + word);
      continue;
    }
    if (INTENSIFIERS[word] !== undefined) {
      pendingMultiplier *= INTENSIFIERS[word];
      pendingMods.push(word + " x" + INTENSIFIERS[word]);
      if (pendingNegation > 0) { pendingNegation--; }
      continue;
    }
    if (LEXICON[word] !== undefined) {
      var base = LEXICON[word];
      var mods = pendingMods.slice();
      var score = base * pendingMultiplier;
      var isCaps = tok.raw.length > 2 && tok.raw === tok.raw.toUpperCase();
      if (isCaps) { score *= 1.3; mods.push("ALL CAPS x1.3"); }
      if (pendingNegation > 0) {
        score = -score * 0.85;
        mods.push("sign flipped by negation x-0.85");
      }
      score = Math.round(score * 100) / 100;
      sum += score;
      scoredCount++;
      if (score > 0) { posCount++; } else if (score < 0) { negCount++; }
      breakdown.push({ word: tok.raw, base: base, modifiers: mods, final: score });
      pendingMultiplier = 1;
      pendingMods = [];
      pendingNegation = 0;
      continue;
    }
    if (pendingNegation > 0) {
      pendingNegation--;
      if (pendingNegation === 0) { pendingMods = pendingMods.filter(function (m) { return m.indexOf("negation") !== 0; }); }
    }
  }

  var exclamations = (String(text || "").match(/!/g) || []).length;
  var emphasis = 0;
  if (exclamations > 0 && sum !== 0) {
    emphasis = Math.min(exclamations, 3) * 0.15 * (sum > 0 ? 1 : -1);
    sum += emphasis;
  }
  sum = Math.round(sum * 100) / 100;
  var compound = sum / Math.sqrt(sum * sum + 15);
  compound = Math.round(compound * 1000) / 1000;
  var label = compound >= 0.05 ? "Positive" : (compound <= -0.05 ? "Negative" : "Neutral");
  return {
    text: String(text || ""),
    wordCount: tokens.length,
    scoredCount: scoredCount,
    posCount: posCount,
    negCount: negCount,
    neutralCount: tokens.length - scoredCount,
    sum: sum,
    compound: compound,
    label: label,
    emphasis: Math.round(emphasis * 100) / 100,
    breakdown: breakdown
  };
}

var HISTORY_KEY = "sentiment252History";
var memoryHistory = null; /* fallback when localStorage is blocked, e.g. some file:// setups */
function loadHistory() {
  try {
    var raw = localStorage.getItem(HISTORY_KEY);
    var arr = raw ? JSON.parse(raw) : [];
    if (Array.isArray(arr) && arr.length) { memoryHistory = arr; return arr; }
    return memoryHistory || (Array.isArray(arr) ? arr : []);
  } catch (e) { return memoryHistory || []; }
}
function saveHistory(arr) {
  memoryHistory = arr.slice(0, 20);
  try { localStorage.setItem(HISTORY_KEY, JSON.stringify(memoryHistory)); } catch (e) { /* in-memory only */ }
}

function $(id) { return document.getElementById(id); }

function renderHistory() {
  var history = loadHistory();
  var list = $("historyList");
  var chart = $("historyChart");
  list.innerHTML = "";
  chart.innerHTML = "";
  $("historyEmpty").hidden = history.length > 0;
  if (!history.length) { $("historyStats").textContent = ""; return; }
  var avg = history.reduce(function (a, h) { return a + h.compound; }, 0) / history.length;
  $("historyStats").textContent = history.length + " saved, average compound " + avg.toFixed(2);
  history.slice().reverse().forEach(function (h) {
    var bar = document.createElement("div");
    bar.className = "hBar";
    var pct = Math.max(6, Math.abs(h.compound) * 100);
    bar.style.height = pct + "%";
    bar.style.background = h.label === "Positive" ? "#22a35a" : (h.label === "Negative" ? "#d64545" : "#c9bfa5");
    bar.title = h.label + " " + h.compound.toFixed(2);
    chart.appendChild(bar);
  });
  history.forEach(function (h, idx) {
    var li = document.createElement("li");
    var cls = h.label.toLowerCase();
    li.innerHTML = '<span class="hTag ' + cls + '">' + escapeHtml(h.label) + "</span>" +
      '<span class="hText">' + escapeHtml(h.text) + "</span>" +
      '<span class="hScore">' + h.compound.toFixed(2) + "</span>" +
      '<button type="button" class="hDel" data-idx="' + idx + '">Delete</button>';
    li.addEventListener("click", function (ev) {
      if (ev.target && ev.target.className === "hDel") { return; }
      $("inputText").value = h.text;
      updateCharCount();
      runAnalysis();
    });
    list.appendChild(li);
  });
  var dels = list.querySelectorAll(".hDel");
  for (var i = 0; i < dels.length; i++) {
    dels[i].addEventListener("click", function (ev) {
      ev.stopPropagation();
      var h2 = loadHistory();
      h2.splice(Number(this.getAttribute("data-idx")), 1);
      saveHistory(h2);
      renderHistory();
    });
  }
}

function updateCharCount() {
  $("charCount").textContent = $("inputText").value.length + " / 5000 characters";
}

function showError(msg) {
  var e = $("errorMsg");
  e.textContent = msg;
  e.hidden = !msg;
}

function renderResult(r) {
  $("resultCard").hidden = false;
  var v = $("verdictLabel");
  v.textContent = r.label;
  v.className = "verdict " + r.label.toLowerCase();
  $("verdictScore").textContent = "Compound score " + r.compound.toFixed(3) + " (raw sum " + r.sum.toFixed(2) + ")";
  $("verdictNote").textContent = r.scoredCount === 0
    ? "No lexicon words found in this text."
    : r.scoredCount + " of " + r.wordCount + " words carried sentiment.";
  $("gaugeNeedle").style.left = ((r.compound + 1) / 2 * 100) + "%";
  var total = Math.max(1, r.wordCount);
  $("barPos").style.width = (r.posCount / total * 100) + "%";
  $("barNeg").style.width = (r.negCount / total * 100) + "%";
  $("barNeu").style.width = (r.neutralCount / total * 100) + "%";
  $("countPos").textContent = r.posCount;
  $("countNeg").textContent = r.negCount;
  $("countNeu").textContent = r.neutralCount;
  $("statsLine").textContent = "Words: " + r.wordCount + ". Scored words: " + r.scoredCount +
    ". Exclamation emphasis: " + (r.emphasis > 0 ? "+" : "") + r.emphasis.toFixed(2) + ".";
  var body = $("breakdownBody");
  body.innerHTML = "";
  r.breakdown.forEach(function (b) {
    var tr = document.createElement("tr");
    tr.innerHTML = "<td>" + escapeHtml(b.word) + "</td><td>" + b.base + "</td><td>" +
      escapeHtml(b.modifiers.length ? b.modifiers.join(", ") : "none") + '</td><td class="' +
      (b.final > 0 ? "scorePos" : "scoreNeg") + '">' + (b.final > 0 ? "+" : "") + b.final.toFixed(2) + "</td>";
    body.appendChild(tr);
  });
  $("breakdownEmpty").hidden = r.breakdown.length > 0;
  $("copyMsg").textContent = "";
}

function runAnalysis() {
  var text = $("inputText").value.trim();
  if (!text) {
    showError("Please enter some text first, or pick a sample above.");
    $("resultCard").hidden = true;
    return null;
  }
  if (text.length > 5000) {
    showError("Text is too long. Keep it under 5000 characters.");
    return null;
  }
  showError("");
  var r = analyzeSentiment(text);
  renderResult(r);
  var history = loadHistory();
  history.unshift({ text: text, label: r.label, compound: r.compound, sum: r.sum, at: Date.now() });
  saveHistory(history);
  renderHistory();
  return r;
}

function init() {
  var samples = $("samples");
  SAMPLES.forEach(function (s) {
    var b = document.createElement("button");
    b.type = "button";
    b.className = "sampleBtn";
    b.textContent = s.label;
    b.addEventListener("click", function () {
      $("inputText").value = s.text;
      updateCharCount();
      runAnalysis();
    });
    samples.appendChild(b);
  });
  $("btnAnalyze").addEventListener("click", runAnalysis);
  $("btnClear").addEventListener("click", function () {
    $("inputText").value = "";
    updateCharCount();
    showError("");
    $("resultCard").hidden = true;
    $("inputText").focus();
  });
  $("inputText").addEventListener("input", updateCharCount);
  $("inputText").addEventListener("keydown", function (ev) {
    if ((ev.ctrlKey || ev.metaKey) && ev.key === "Enter") { runAnalysis(); }
  });
  $("btnClearHistory").addEventListener("click", function () {
    saveHistory([]);
    renderHistory();
  });
  $("btnCopy").addEventListener("click", function () {
    var text = $("inputText").value.trim();
    if (!text) { return; }
    var r = analyzeSentiment(text);
    var summary = "Sentiment: " + r.label + " (compound " + r.compound.toFixed(3) +
      ", raw sum " + r.sum.toFixed(2) + ", " + r.posCount + " positive words, " +
      r.negCount + " negative words) - local lexicon demo, project 252";
    function done() { $("copyMsg").textContent = "Copied."; }
    function fail() { $("copyMsg").textContent = "Copy not available in this browser. Summary: " + summary; }
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(summary).then(done, fail);
      } else { fail(); }
    } catch (e) { fail(); }
  });
  updateCharCount();
  renderHistory();
}

if (typeof document !== "undefined" && document.getElementById("inputText")) { init(); }

var api252 = { analyzeSentiment: analyzeSentiment, tokenize: tokenize, escapeHtml: escapeHtml, LEXICON: LEXICON, SAMPLES: SAMPLES };
if (typeof window !== "undefined") { window.Sentiment252 = api252; }
if (typeof module !== "undefined" && module.exports) { module.exports = api252; }
