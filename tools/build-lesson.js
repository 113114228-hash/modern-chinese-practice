// node tools/build-lesson.js 2          → writes data/book1/lesson2.js
// node tools/build-lesson.js 2 --todo   → lists sentences still missing English
//
// Builds a lesson file from the official teaching deck (parsed by
// tools/parse-deck.js) plus a small hand-written file
// tools/lesson-extra/b1lN.json with:
//   titleEn, titlePinyin            lesson title
//   en: { "<hanzi sentence>": "English", ... }   translations of slide sentences
//   models: { "<question>": "<model answer>" }   overrides for auto model answers
//   skip: ["<question>"]            practice questions not to use in talks
// Everything the learner reads in Chinese comes from the official slides;
// practice dialogues are built from the slides' A/B example pairs.
const fs = require("fs"), path = require("path");
const { parseDeck } = require("./parse-deck");
const ROOT = path.join(__dirname, "..");
const P = MC.pinyin;
const hanCount = (s) => (s.match(/[\u3400-\u9fff]/g) || []).length;

const n = +process.argv[2];
const extraFile = path.join(ROOT, "tools/lesson-extra", `b1l${n}.json`);
const extra = fs.existsSync(extraFile) ? JSON.parse(fs.readFileSync(extraFile, "utf8")) : {};
const EN = extra.en || {};
const D = parseDeck(n);
const todo = [];
const en = (hz) => { const k = hz.trim(); if (EN[k]) return EN[k]; todo.push(k); return ""; };

/* ---------- sanity check: does this pinyin really belong to this hanzi? ---------- */
// readings of the lesson's own words (reliable: one word, one slide)
const known = new Map();
D.vocabulary.forEach((v) => {
  const k = hanCount(v.hz);
  if (k !== v.hz.length || k > 4) return;
  const syl = P.split(v.py.split("/")[0], k);
  if (syl.length === k) [...v.hz].forEach((c, i) => { if (!known.has(c)) known.set(c, syl[i].syl); });
});
const { pinyin: pinyinPro } = require("pinyin-pro");
const norm = (x) => String(x).toLowerCase().replace(/[üv]/g, "u").replace(/[^a-z]/g, "");
const rcache = new Map();
function readingsOf(c) {
  if (!rcache.has(c)) {
    const r = new Set(pinyinPro(c, { multiple: true, toneType: "none", type: "array" }).map(norm));
    if (known.has(c)) r.add(norm(known.get(c)));
    if (c === "麼") r.add("me"); if (c === "們") r.add("men"); if (c === "個") r.add("ge");
    rcache.set(c, r);
  }
  return rcache.get(c);
}
let rejected = 0;
function plausible(hz, py) {
  if (!hz || !py || /^[(（]/.test(hz) || hanCount(hz) < 3) return false;
  const marksH = (hz.match(/[。？！?!]/g) || []).length, marksP = (py.match(/[.?!]/g) || []).length;
  if (marksH !== marksP) return false;
  const chars = [...hz].filter((c) => /[\u3400-\u9fff]/.test(c));
  const syl = P.split(py.replace(/[()（）]/g, " "), chars.length);
  if (syl.length !== chars.length) return false;
  // every character is checked against all its dictionary readings (pinyin-pro) plus the lesson's own words
  let ok = 0;
  chars.forEach((c, i) => { if (readingsOf(c).has(norm(syl[i].syl))) ok++; });
  return ok / chars.length >= 0.8;
}
function unrotate(hz, py) {
  // wrapped pinyin text boxes are sometimes extracted second-line-first: try rotations at punctuation
  const segs = py.trim().split(/(?<=[,.?!，])\s+/);
  for (let k = 1; k < segs.length; k++) {
    const cand = segs.slice(k).concat(segs.slice(0, k)).join(" ");
    if (/[,，]$/.test(cand) && /[。？！]$/.test(hz)) continue;
    if (plausible(hz, cand)) return cand;
  }
  return null;
}
let recovered = 0;
const keep = (e) => { if (!e) return null; if (plausible(e.hz, e.py)) return e;
  const fixed = e.hz && e.py ? unrotate(e.hz, e.py) : null; if (fixed) { recovered++; return Object.assign({}, e, { py: fixed }); }
  rejected++; if (process.env.SHOWDROP) console.error("DROP", e.hz, "|", e.py); return null; };
// A/B example pairs whose pinyin lines came out interleaved (B's pinyin, then A's, wrapped):
// pool both lines' syllables and find the rotation + split where each half matches its characters
const cap = (x) => x.charAt(0).toUpperCase() + x.slice(1);
function repairPair(a, b) {
  const toks = (a.py + " " + b.py).replace(/\([^)]*\)/g, " ").trim().split(/\s+/);
  const n2 = toks.length;
  for (let r = 0; r < n2; r++) {
    const rot = toks.slice(r).concat(toks.slice(0, r));
    for (let k = 1; k < n2; k++) {
      const pa = rot.slice(0, k).join(" "), pb = rot.slice(k).join(" ");
      if (plausible(a.hz, pa) && plausible(b.hz, pb)) return [cap(pa), cap(pb)];
    }
  }
  return null;
}
let pairFixed = 0;
function repairList(list) {
  for (let i = 0; i + 1 < list.length; i++) {
    const a = list[i], b = list[i + 1];
    if (!a || !b || !a.py || !b.py || plausible(a.hz, a.py) || plausible(b.hz, b.py)) continue;
    const r = repairPair(a, b);
    if (r) { list[i] = Object.assign({}, a, { py: r[0] }); list[i + 1] = Object.assign({}, b, { py: r[1] }); pairFixed++; i++; }
  }
}
D.grammar.forEach((g) => repairList(g.examples));
repairList(D.questions); repairList(D.practice);
D.vocabulary.forEach((v) => { const l = [v.ex, ...v.extra]; repairList(l); v.ex = l[0]; v.extra = l.slice(1); });
D.vocabulary.forEach((v) => { v.ex = keep(v.ex); v.extra = v.extra.map(keep).filter(Boolean); });
D.grammar.forEach((g) => { g.examples = g.examples.map(keep).filter(Boolean); });
D.questions = D.questions.map(keep).filter(Boolean);
D.practice = D.practice.map(keep).filter(Boolean);

/* ---------- vocabulary ---------- */
const used = new Set();
const slug = (py) => {
  let s = py.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/ü/g, "v").replace(/[^a-z]/g, "") || "w";
  let k = s, i = 2;
  while (used.has(k)) k = s + i++;
  used.add(k);
  return k;
};
const vocabulary = D.vocabulary.map((v) => {
  const item = { id: slug(v.py), hz: v.hz, py: v.py, pos: v.pos, en: v.en, part: v.part };
  if (v.ex) item.ex = { hz: v.ex.hz, py: v.ex.py, en: en(v.ex.hz), src: "textbook" };
  return item;
});

/* ---------- earlier lessons as supplementary (pinyin lookup + review) ---------- */
const supplementary = [];
const priorPairs = [];
for (let k = 0; k < n; k++) {
  const f = path.join(ROOT, "data/book1", `lesson${k}.js`);
  if (!fs.existsSync(f)) continue;
  const before = Object.keys(MC.lessons || {});
  require(f);
  const id = `b1l${k}`;
  const L = MC.lessons[id];
  if (!L) continue;
  [...L.vocabulary, ...(L.supplementary || [])].forEach((v) => { if (!vocabulary.some((x) => x.hz === v.hz) && !supplementary.some((x) => x.hz === v.hz)) supplementary.push({ hz: v.hz, py: v.py, en: v.en }); });
  // their sentences also teach us character readings
  [...L.vocabulary.map((v) => v.ex), ...L.grammar.flatMap((g) => g.examples)].filter(Boolean).forEach((e) => priorPairs.push(e));
}

/* ---------- grammar ---------- */
const grammar = D.grammar.map((g, i) => ({
  id: "g" + (i + 1), part: g.part, title: g.title,
  pattern: g.pattern.length ? g.pattern : undefined,
  sample: g.sample && g.sample.length ? g.sample.join(" ") : undefined,
  explain: g.explain || "",
  examples: g.examples.map((e) => ({ hz: e.hz, py: e.py, en: en(e.hz), sp: e.speaker || undefined }))
})).filter((g) => g.examples.length);

/* ---------- questions ---------- */
const discussion = D.questions.map((q) => ({ hz: q.hz, py: q.py, en: en(q.hz), part: q.part }));

/* ---------- practice dialogues from A/B pairs ---------- */
const pairs = [];
grammar.forEach((g) => g.examples.forEach((e, i) => {
  const nx = g.examples[i + 1];
  const content = (x) => new Set([...x.hz].filter((c) => /[\u3400-\u9fff]/.test(c) && !"你我他她們的了嗎呢吧啊是不很".includes(c)));
  if (e.sp === "A" && nx && nx.sp === "B") {
    const A = content(e), B = content(nx), common = [...A].filter((c) => B.has(c)).length;
    if (common / Math.max(1, Math.min(A.size, B.size)) >= 0.25) pairs.push({ a: e, b: nx, g: g.id });
  }
}));
const SPK = [["宜文", "友美"], ["中明", "宜文"], ["友美", "中明"]];
const dialogues = [];
for (let i = 0; i < pairs.length; i += 3) {
  const chunk = pairs.slice(i, i + 3);
  const [sa, sb] = SPK[dialogues.length % SPK.length];
  const lines = chunk.flatMap((p) => [
    { sp: sa, hz: p.a.hz, py: p.a.py, en: p.a.en },
    { sp: sb, hz: p.b.hz, py: p.b.py, en: p.b.en }]);
  const allB = pairs.map((p) => p.b);
  const questions = chunk.map((p) => {
    const others = allB.filter((b) => b !== p.b && b.hz !== p.b.hz);
    const opts = [p.b, ...pick(others, 2, p.b.hz)];
    const order = shuffleSeeded(opts.map((_, k) => k), p.a.hz);
    return { q: p.a.hz, qpy: p.a.py, en: "Which reply fits? — " + (p.a.en || ""), options: order.map((k) => opts[k].hz), answer: order.indexOf(0) };
  });
  dialogues.push({ id: "d" + (dialogues.length + 1), title: `練習對話 ${dialogues.length + 1} Practice dialogue ${dialogues.length + 1}`, src: "textbook", lines, questions });
}
function seeded(str) { let h = 2166136261; for (const c of str) h = Math.imul(h ^ c.codePointAt(0), 16777619); return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) >>> 0) / 4294967296); }
function shuffleSeeded(a, key) { const r = seeded(key); const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [b[i], b[j]] = [b[j], b[i]]; } return b; }
function pick(arr, k, key) { return shuffleSeeded(arr.map((_, i) => i), key).slice(0, k).map((i) => arr[i]); }

/* ---------- fill in the blank (vocabulary examples) ---------- */
function sylString(hz, py) {
  const n2 = hanCount(hz);
  const syl = P.split(py, n2);
  return syl.length === n2 ? syl.map((s) => P.markTone(s.syl, s.tone)) : null;
}
const fillBlanks = [];
vocabulary.forEach((v) => {
  if (!v.ex || hanCount(v.hz) < 1 || !v.ex.hz.includes(v.hz) || v.ex.hz.split(v.hz).length !== 2) return;
  const syl = sylString(v.ex.hz, v.ex.py);
  if (!syl) return;
  const chars = [...v.ex.hz].filter((c) => /[\u3400-\u9fff]/.test(c));
  const at = [...v.ex.hz.slice(0, v.ex.hz.indexOf(v.hz))].filter((c) => /[\u3400-\u9fff]/.test(c)).length;
  const k = hanCount(v.hz);
  const py = [...syl.slice(0, at), "___", ...syl.slice(at + k)].join(" ");
  const same = vocabulary.filter((x) => x !== v && x.pos === v.pos && hanCount(x.hz) === k && !v.ex.hz.includes(x.hz));
  const pool = same.length >= 3 ? same : vocabulary.filter((x) => x !== v && hanCount(x.hz) === k && !v.ex.hz.includes(x.hz));
  if (pool.length < 3) return;
  const opts = [v.hz, ...pick(pool, 3, v.ex.hz).map((x) => x.hz)];
  fillBlanks.push({ hz: v.ex.hz.replace(v.hz, "＿＿"), py, answer: v.hz, options: shuffleSeeded(opts, v.hz), en: v.ex.en });
});

/* ---------- word order (short example sentences) ---------- */
const dict = new Set([...vocabulary, ...supplementary].map((v) => v.hz).filter((w) => hanCount(w) === w.length));
function segment(s) {
  const out = [];
  for (let i = 0; i < s.length;) {
    let w = s[i];
    for (let L = 4; L >= 2; L--) if (dict.has(s.slice(i, i + L))) { w = s.slice(i, i + L); break; }
    out.push(w); i += w.length;
  }
  return out;
}
const scrambles = [];
const seenS = new Set();
[...grammar.flatMap((g) => g.examples), ...vocabulary.filter((v) => v.ex).map((v) => v.ex)].forEach((e) => {
  if (!/^[\u3400-\u9fff，]+[。！？]$/.test(e.hz) || (e.hz.match(/，/g) || []).length > 1) return;
  const core = e.hz.slice(0, -1).replace(/，/g, "");
  if (core.length < 4 || core.length > 15 || seenS.has(core)) return;
  const words = segment(core);
  if (words.length < 3 || words.length > 9) return;
  seenS.add(core);
  const s = { words, py: e.py, en: e.en };
  if (e.hz.slice(-1) !== "。") s.punct = e.hz.slice(-1);
  if (/，/.test(e.hz)) s.display = e.hz;
  scrambles.push(s);
});

/* ---------- personal questions → conversation & live talk ---------- */
const SUBS = [
  [/幾點幾分/, "八點十分"], [/幾點鐘/, "八點鐘"], [/幾點/, "八點"], [/星期幾/, "星期三"], [/幾月幾號/, "五月六號"], [/幾月/, "五月"], [/幾號/, "六號"],
  [/幾歲/, "二十歲"], [/多少錢/, "一百塊錢"], [/幾個/, "兩個"], [/幾/, "兩"], [/哪國/, "美國"]
];
function modelAnswer(q) {
  if (extra.models && extra.models[q]) return extra.models[q];
  let s = q.replace(/[？?]$/, "");
  if (!/^你/.test(s) || /還是|多少(?!錢)|什麼時候|為什麼|怎麼樣|怎麼/.test(s)) return null;
  s = s.replace(/你/g, "\u0001").replace(/我/g, "你").replace(/\u0001/g, "我");
  // positive–negative questions: 有沒有 → 有, 要不要 → 要; at the end 好不好 → 很好
  s = s.replace(/有沒有/, "有");
  s = s.replace(/([\u3400-\u9fff])不\1$/, "很$1");
  s = s.replace(/([\u3400-\u9fff]{1,2})不\1/, "$1");
  s = s.replace(/([\u3400-\u9fff])\(?[\u3400-\u9fff]?\)?不\1[\u3400-\u9fff]/, (m) => m);
  let wh = false;
  for (const [re, val] of SUBS) if (re.test(s)) { s = s.replace(re, val); wh = true; break; }
  if (/嗎$/.test(s)) s = s.replace(/嗎$/, "");
  else if (!wh && /什麼|誰|怎麼|哪/.test(s)) return null;   // open questions need a hand-written model
  if (/什麼|誰|怎麼|哪|呢/.test(s)) return null;
  return s + "。";
}
function acceptFor(q) {
  if (/幾點/.test(q)) return ["點"];
  if (/星期幾/.test(q)) return ["星期|週"];
  if (/幾月|幾號/.test(q)) return ["月|號|日"];
  if (/幾歲/.test(q)) return ["歲"];
  if (/多少錢/.test(q)) return ["塊|元|錢"];
  if (/[幾多少]/.test(q)) return ["[一二兩三四五六七八九十百千0-9]"];
  if (/哪裡|哪兒/.test(q)) return [".{2,}"];
  return [".{2,}"];
}
// character readings learnt from every hanzi/pinyin pair we have
const charPy = new Map();
function learn(hz, py) {
  const chars = [...hz].filter((c) => /[\u3400-\u9fff]/.test(c));
  const syl = P.split(py.replace(/[()（）]/g, " "), chars.length);
  if (syl.length !== chars.length) return;
  chars.forEach((c, i) => { const m = P.markTone(syl[i].syl, syl[i].tone); if (!charPy.has(c)) charPy.set(c, m); });
}
const NUMS = { 一: "yī", 二: "èr", 兩: "liǎng", 三: "sān", 四: "sì", 五: "wǔ", 六: "liù", 七: "qī", 八: "bā", 九: "jiǔ", 十: "shí", 百: "bǎi", 塊: "kuài", 錢: "qián", 點: "diǎn", 分: "fēn", 號: "hào", 月: "yuè", 歲: "suì", 個: "ge", 我: "wǒ", 們: "men", 星: "xīng", 期: "qí", 明: "míng", 天: "tiān", 學: "xué", 校: "xiào", 美: "Měi", 國: "guó", 鐘: "zhōng" };
const wordPy = new Map();
const allDeckWords = [];
for (let k = 0; k <= 16; k++) { try { parseDeck(k).vocabulary.forEach((v) => allDeckWords.push(v)); } catch (e) { /* deck text missing */ } }
[...vocabulary, ...supplementary, ...allDeckWords].forEach((v) => {
  const k = hanCount(v.hz);
  if (k !== v.hz.length) return;
  const syl = P.split(v.py.split("/")[0], k);
  if (syl.length === k) wordPy.set(v.hz, v.py.split("/")[0].trim().replace(/[.?!。？！]+$/, ""));
});
function pyOf(hz, q) {
  const local = new Map();
  if (q) { const chars = [...q.hz].filter((c) => /[\u3400-\u9fff]/.test(c)); const syl = P.split(q.py.replace(/[()（）]/g, " "), chars.length); if (syl.length === chars.length) chars.forEach((c, i) => local.set(c, P.markTone(syl[i].syl, syl[i].tone))); }
  const out = [];
  for (let i = 0; i < hz.length;) {
    const c = hz[i];
    if (!/[\u3400-\u9fff]/.test(c)) { if (out.length) out[out.length - 1] += c === "。" ? "." : c === "，" ? "," : c === "！" ? "!" : ""; i++; continue; }
    let w = null;
    for (let L = 4; L >= 2 && !w; L--) if (wordPy.has(hz.slice(i, i + L))) w = [L, wordPy.get(hz.slice(i, i + L))];
    if (!w) { const r = local.get(c) || NUMS[c] || charPy.get(c); if (!r) return ""; w = [1, r]; }
    out.push(w[1]); i += w[0];
  }
  // regroup syllables into the question's own pinyin words (keeps 手機 = shǒujī, Rìběn capitalised)
  let toks = out.map((t) => ({ t, raw: t.replace(/[.,!?]$/, ""), punct: (t.match(/[.,!?]$/) || [""])[0] }));
  const low = (x) => x.normalize("NFC").toLowerCase();
  const qWords = q ? q.py.replace(/[()（）]/g, " ").split(/\s+/).map((w) => w.replace(/[.,!?，。？！]+$/, "")).filter(Boolean)
    .map((w, i) => (i === 0 && !/^(Měi|Yīng|Rì|Tái|Zhōng|Fǎ|Dé|Hán)/.test(w) ? w.charAt(0).toLowerCase() + w.slice(1) : w)) : [];
  for (const W of qWords) {
    const syl = P.split(W).map((x) => P.markTone(x.syl, x.tone));
    if (!syl.length) continue;
    toks.forEach((x, i) => { if (low(x.raw) === low(syl.join(""))) toks[i] = { t: W + x.punct, raw: W, punct: x.punct }; });
    for (let i = 0; i + syl.length <= toks.length; i++) {
      const run = toks.slice(i, i + syl.length).map((x) => x.raw).join("");
      if (low(run) === low(syl.join("")) && !toks.slice(i, i + syl.length - 1).some((x) => x.punct)) {
        const punct = toks[i + syl.length - 1].punct;
        const keepCase = i === 0 ? W : W;
        toks.splice(i, syl.length, { t: keepCase + punct, raw: keepCase, punct });
      }
    }
  }
  const s = toks.map((x) => x.t).join(" ").replace(/^(\S)/, (m) => m.toUpperCase());
  return s;
}
[...priorPairs, ...D.vocabulary.flatMap((v) => [v.ex, ...v.extra]).filter(Boolean), ...D.grammar.flatMap((g) => g.examples), ...D.questions, ...D.practice].forEach((e) => learn(e.hz, e.py));
const personal = [...D.practice, ...D.questions, ...D.grammar.flatMap((g) => g.examples).filter((e) => /[？?]$/.test(e.hz)), ...vocabulary.filter((v) => v.ex).map((v) => v.ex).filter((e) => /[？?]$/.test(e.hz))]
  .filter((q) => /^你/.test(q.hz) && !(extra.skip || []).includes(q.hz) && !/[（(]/.test(q.hz) && /[？?]$/.test(q.hz));
const turns = [];
const addTurn = (q, m, mpy) => {
  if (!m || turns.some((t) => t.say.hz === q.hz)) return;
  turns.push({ say: { hz: q.hz, py: q.py, en: en(q.hz) }, task: "Answer about yourself.", accept: acceptFor(q.hz), model: { hz: m, py: mpy || (extra.modelPy || {})[m] || pyOf(m, q) } });
};
// 1) textbook A/B pairs: 「你…？」 answered by 「我…。」 — the model answer is the textbook's own
pairs.filter((p) => /^你/.test(p.a.hz) && /^(我|會|有|是|不|沒|對|好)/.test(p.b.hz) && !(extra.skip || []).includes(p.a.hz)).forEach((p) => addTurn(p.a, (extra.models || {})[p.a.hz] || p.b.hz, (extra.models || {})[p.a.hz] ? "" : p.b.py));
// 2) practice / vocabulary questions with an automatic or hand-written model
for (const q of personal) addTurn(q, modelAnswer(q.hz));
// 3) hand-written extra turns for lessons whose slides have few personal questions
for (const t of extra.talk || []) { if (t.en) EN[t.q] = t.en; addTurn({ hz: t.q, py: t.qpy }, t.a, t.apy); }
// lessons whose slides give few A/B pairs get listening dialogues from the question → answer turns
if (dialogues.length < 2 && turns.length >= 3) {
  const qa = turns.map((t) => ({ a: { hz: t.say.hz, py: t.say.py, en: t.say.en }, b: { hz: t.model.hz, py: t.model.py, en: en(t.model.hz) } }));
  for (let i = 0; i + 2 < qa.length + 2 && i < qa.length && dialogues.length < 2; i += 3) {
    const chunk = qa.slice(i, i + 3);
    if (chunk.length < 2) break;
    const [sa, sb] = SPK[dialogues.length % SPK.length];
    const lines = chunk.flatMap((p) => [{ sp: sa, hz: p.a.hz, py: p.a.py, en: p.a.en }, { sp: sb, hz: p.b.hz, py: p.b.py, en: p.b.en }]);
    const questions = chunk.map((p) => {
      const others = qa.map((x) => x.b).filter((b) => b.hz !== p.b.hz);
      const opts = [p.b, ...pick(others, 2, p.b.hz)];
      const order = shuffleSeeded(opts.map((_, k) => k), p.a.hz);
      return { q: p.a.hz, qpy: p.a.py, en: "Which reply fits? — " + (p.a.en || ""), options: order.map((k) => opts[k].hz), answer: order.indexOf(0) };
    });
    dialogues.push({ id: "d" + (dialogues.length + 1), title: `問答對話 ${dialogues.length + 1} Q&A dialogue ${dialogues.length + 1}`, src: "practice", lines, questions });
  }
}
const partners = ["友美", "宜文", "中明"];
const partner = partners[n % 3];
const conversations = turns.length ? [{
  id: "c1", title: "聊一聊 Let's chat", partner, intro: `${partner} asks you questions from this lesson. Answer about yourself.`,
  turns: turns.slice(0, 8).map((t) => Object.assign({}, t, { feedbackHint: "Answer with a full sentence, e.g. " + t.model.hz }))
}] : [];
const faceOf = { 友美: "youmei", 宜文: "yiwen", 中明: "zhongming" };
const live = turns.length >= 3 ? [{
  id: `live-b1l${n}`, partner, title: `跟${partner}聊天 Chat with ${partner}`,
  intro: `A short chat using Lesson ${n}'s words and grammar. ${partner} asks, you answer out loud.`,
  steps: [
    { ask: { hz: "你好！", py: "Nǐ hǎo!", en: "Hello!" }, task: "Greet back.", hint: { hz: "你好！", py: "Nǐ hǎo!" }, branches: [{ when: "好|安|嗨|哈囉", reply: null }] },
    ...turns.slice(0, 6).map((t) => ({ ask: t.say, task: t.task, hint: t.model, branches: [{ when: t.accept[0], echo: true }] })),
    { ask: { hz: "謝謝你！再見！", py: "Xièxie nǐ! Zàijiàn!", en: "Thank you! Goodbye!" }, task: "Say goodbye.", hint: { hz: "再見！", py: "Zàijiàn!" }, branches: [{ when: "再見|拜拜|謝謝|不客氣|明天見", reply: null }] }
  ]
}] : [];

const lesson = {
  id: `b1l${n}`, book: 1, lesson: n,
  title: D.title.replace(/[？?！!]$/, (m) => m), titlePinyin: extra.titlePinyin || D.titlePinyin, titleEn: extra.titleEn || "",
  source: "Official 時代華語 Book 1 teaching slides (Chinese Language Center, Tamkang University)",
  characters: [
    { name: "小林友美", short: "友美", face: "youmei", pinyin: "Xiǎolín Yǒuměi" },
    { name: "李中明", short: "中明", face: "zhongming", pinyin: "Lǐ Zhōngmíng" },
    { name: "王宜文", short: "宜文", face: "yiwen", pinyin: "Wáng Yíwén" }],
  voices: { default: "zh-TW-HsiaoChenNeural", 友美: "zh-TW-HsiaoYuNeural", 宜文: "zh-TW-HsiaoChenNeural", 中明: "zh-TW-YunJheNeural" },
  vocabulary, supplementary, grammar, fillBlanks, scrambles, discussion, dialogues, conversations, slots: {}, live
};

if (process.argv.includes("--todo")) {
  const uniq = [...new Set(todo)];
  const open = personal.filter((q) => !turns.some((t) => t.say.hz === q.hz)).map((q) => q.hz);
  if (process.argv.includes("--plain")) {
    console.log("TITLE " + D.title + " | " + (extra.titlePinyin || D.titlePinyin) + "   (dropped " + rejected + " mismatched pairs)");
    uniq.forEach((x) => console.log("EN " + x));
    turns.forEach((t) => console.log("MODEL " + t.say.hz + " => " + t.model.hz + " | " + t.model.py));
    [...new Set(open)].forEach((x) => console.log("OPEN " + x));
    process.exit(0);
  }
  console.log(JSON.stringify({ missingEnglish: uniq, models: turns.map((t) => [t.say.hz, t.model.hz, t.model.py]), open }, null, 1));
  process.exit(0);
}
const out = `/* Book 1 Lesson ${n} — generated by tools/build-lesson.js from the official teaching slides.
   Edit tools/lesson-extra/b1l${n}.json (translations, model answers) and rebuild; do not edit by hand. */
MC.registerLesson(${JSON.stringify(lesson, (k, v) => (v === undefined ? undefined : v), 1)});
`;
fs.writeFileSync(path.join(ROOT, "data/book1", `lesson${n}.js`), out);
console.log(`b1l${n} ${lesson.title}: ${vocabulary.length} words, ${grammar.length} grammar, ${dialogues.length} dialogues, ${fillBlanks.length} blanks, ${scrambles.length} scrambles, ${turns.length} talk turns; ${[...new Set(todo)].length} sentences without English; ${rejected} mismatched pairs dropped, ${recovered + pairFixed} recovered`);
