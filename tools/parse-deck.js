// node tools/parse-deck.js 2 [--json]
// Parses the text of an official teaching deck (tools/source-text/b1lN.txt,
// made by tools/extract-pptx.py) into structured lesson content:
//   vocabulary (hanzi, pinyin, part of speech, English, example sentence),
//   grammar points (title, explanation, pattern, examples),
//   comprehension questions per dialogue part.
// Every hanzi/pinyin pair is checked with the site's own pinyin engine
// (syllable count must match the number of characters), and pairs that do
// not line up are reported instead of being used.
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..");
globalThis.window = globalThis;
for (const f of ["js/core/mc.js", "js/core/pinyin.js"]) vm.runInThisContext(fs.readFileSync(path.join(ROOT, f), "utf8"));
const P = MC.pinyin;

const POS = /^(N|V|Vs|Vst|Vp|Vi|Vaux|V-sep|Vp-sep|Vs-sep|Vs-attr|Vs-pred|Vpt|Adv|M|Ptc|Prep|Conj|Det|Phrase|Ph|Nu|Prn|Pron|Num|Intj|Interj|N\/V|V\/Vaux|V\/N|Vs\/Adv|Adv\/Vs|Vst\/V|M\/N|N\/M|Det\/Adv|Vi\/V|V\/Vi)$/;
const HAN = /[\u3400-\u9fff]/;
const hanCount = (s) => (s.match(/[\u3400-\u9fff]/g) || []).length;
const isPinyin = (s) => /[a-zA-Zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]/.test(s) && !HAN.test(s);
const NOISE = /^(by .+|from Flaticon|Photo by .+|\d+|\d+歲|[A-Z]|S|O|N|Nu|V \(O\)|\(\d\)|[ⅠⅡⅢⅣ]|圖片來源.*)$/;
const WEEK = /^(星期[一二三四五六日天]|週[一二三四五六日])$/;

function slides(n) {
  const txt = fs.readFileSync(path.join(ROOT, "tools/source-text", `b1l${n}.txt`), "utf8");
  return txt.split(/^=== slide \d+ ===$/m).slice(1).map((s) => s.split(/\r?\n/).map((l) => l.trim()).filter(Boolean));
}

// split "我是老師，Wǒ shì lǎoshī," into hanzi and latin parts
function splitMixed(line) {
  const m = line.match(/^([^a-zA-Zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]*[\u3400-\u9fff][^a-zA-Zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]*?)\s*([A-ZĀÁǍÀĒÉĚÈŌÓǑÒa-z].*)$/);
  if (m && HAN.test(m[1]) && isPinyin(m[2])) return [m[1].trim(), m[2].trim()];
  return null;
}
const stripSpeaker = (s) => s.replace(/^[\d]+[.、．)]\s*/, "").replace(/^\(\d+\)\s*/, "").replace(/^[AB甲乙]\s*[:：]\s*/, "").replace(/^(老師|學生)\s*[:：]\s*/, (m) => m).trim();
const speakerOf = (s) => { const m = s.replace(/^[\d]+[.、．)]\s*/, "").match(/^([AB])\s*[:：]/); return m ? m[1] : null; };

/* Pair hanzi sentences with pinyin text using syllable counts. */
function pairSentences(hzLines, pyLines) {
  // join hanzi fragments into sentences (a sentence ends with 。？！ or a speaker change)
  const sents = [];
  let cur = "";
  for (const l of hzLines) {
    const sp = speakerOf(l);
    if (sp && cur) { sents.push(cur); cur = ""; }
    cur += l;
    if (/[。？！?!]$/.test(l)) { sents.push(cur); cur = ""; }
  }
  if (cur) sents.push(cur);
  // pinyin words in order, stripped of speaker labels
  const words = pyLines.map((l) => l.replace(/^[\d]+[.、．)]\s*/, "").replace(/^[AB]\s*[:：]\s*/, "").replace(/^(Lǎoshī|Xuéshēng)\s*[:：]\s*/, ""))
    .join(" ").split(/\s+/).filter(Boolean);
  const out = [], problems = [];
  let w = 0;
  for (const s of sents) {
    const hz = stripSpeaker(s).replace(/^(老師|學生)[:：]\s*/, "");
    const need = hanCount(hz);
    if (!need) continue;
    let got = 0, start = w;
    const take = [];
    while (w < words.length && got < need) {
      const syl = P.split(words[w]).length || 1;
      got += syl; take.push(words[w]); w++;
    }
    const py = take.join(" ");
    if (!take.length && !words.length) continue; // a label with no pinyin on the slide (e.g. 三點鐘 under a clock)
    if (got === need && P.split(py, need).length === need) out.push({
      hz: hz.replace(/([。？！，])\s*[AB]\s*[:：]\s*/g, "$1").replace(/\s+/g, ""),
      py: py.replace(/\s+([,.?!，。？！])/g, "$1").replace(/([.?!,])\s*[AB]\s*[:：]\s*/g, "$1 ").replace(/\s{2,}/g, " "),
      speaker: speakerOf(s) });
    else { problems.push({ hz, py, need, got }); w = start + take.length; }
  }
  return { pairs: out, problems };
}

function parseVocab(lines) {
  const pi = lines.findIndex((l) => POS.test(l));
  if (pi < 2 || pi > 8) return null;
  const hz = lines[0], py = lines[1];
  if (!HAN.test(hz) || hanCount(hz) > 6 || /[。？！，]/.test(hz.replace(/[。？！]$/, "")) || !isPinyin(py)) return null;
  const en = lines[pi + 1];
  if (!en || HAN.test(en)) return null;
  const rest = lines.filter((_, i) => i !== 0 && i !== 1 && i !== pi && i !== pi + 1);
  const hzL = [], pyL = [];
  for (const l of rest) {
    if (NOISE.test(l) || WEEK.test(l)) continue;
    const mx = splitMixed(l);
    if (mx) { hzL.push(mx[0]); pyL.push(mx[1]); continue; }
    if (HAN.test(l) && (hanCount(l) >= 3 || /[。？！，]/.test(l))) hzL.push(l);
    else if (isPinyin(l) && /\s|[.?!,]$/.test(l)) pyL.push(l);
  }
  const { pairs, problems } = pairSentences(hzL, pyL);
  const word = hz.replace(/[（(].*?[)）]/g, "").replace(/[。？！]/g, "");
  const ex = pairs.find((p) => p.hz.includes(word.replace(/\.\.\./g, ""))) || pairs[0] || null;
  const wordPy = py.replace(/\s*\/\s*/g, "/");
  const isPhrase = /[。？！.]$/.test(hz) || /[.?!]$/.test(py);
  return { hz: word, py: wordPy, pos: lines[pi], en, ex, extra: pairs.filter((p) => p !== ex), problems, isPhrase };
}

const ROMAN = /^(I|II|III|IV|V|VI|VII|VIII)\s*[.．]\s*(.+)$/;
const INSTR = /^(Answer|Change|Complete|Look|Make|Fill|Use|Rewrite|Practice|Combine|Describe|Ask|Talk|Choose|Read|Translate|Arrange|Please)\b/i;
const TONED = /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/;
// a grammar heading: "II. Placement of Time Words", or (later lessons) an
// English heading line directly followed by an English explanation sentence
function grammarTitleIndex(lines) {
  const r = lines.findIndex((l) => ROMAN.test(l));
  if (r >= 0) return r;
  return lines.findIndex((l, i) => {
    const nx = lines[i + 1] || "";
    return /^[A-Z“"]/.test(l) && !TONED.test(l) && !INSTR.test(l) && l.length < 80 && !/[.。]$/.test(l) && l.split(/\s+/).length >= 2 &&
      /^[A-Z(“"]/.test(nx) && !TONED.test(nx) && /[.。]$/.test(nx) && nx.split(/\s+/).length >= 6 && !INSTR.test(nx);
  });
}
function parseGrammar(lines) {
  const ti = grammarTitleIndex(lines);
  if (ti < 0) return null;
  const title = (lines[ti].match(ROMAN) ? lines[ti].match(ROMAN)[2] : lines[ti]).trim();
  // explanation: English sentence lines (not pinyin with tone marks, long)
  const explain = lines.filter((l, i) => i !== ti && !INSTR.test(l) && /^[A-Za-z(“"]/.test(l) && !/[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(l) && l.split(" ").length >= 6).join(" ");
  const hzL = [], pyL = [];
  for (const l of lines) {
    if (l === lines[ti] || NOISE.test(l)) continue;
    const mx = splitMixed(l);
    if (mx && (/[。？！，]/.test(mx[0]) || hanCount(mx[0]) >= 3)) { hzL.push(mx[0]); pyL.push(mx[1]); continue; }
    if ((/^[\d(（]|^[AB]\s*[:：]/.test(l) || hanCount(l) >= 5) && HAN.test(l) && /[。？！?!]$/.test(l) && !/[＿_]/.test(l)) hzL.push(l);
    else if (isPinyin(l) && /[āáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜ]/.test(l)) pyL.push(l);
  }
  // pattern: the slide starts with formula slots followed by a sample
  // sentence of the same length, e.g. [S, 有/沒有, O, 她, 有, 台灣朋友。]
  const pre = [];
  for (const l of lines) {
    if (/^[\d(（]|^[AB]\s*[:：]/.test(l) || ROMAN.test(l) || l.length > 16 || /[。？！]$/.test(l) && hanCount(l) >= 5) break;
    pre.push(l.replace(/[a-zāáǎàēéěèīíǐìōóǒòūúǔùǖǘǚǜü]+$/i, (m) => (HAN.test(l) ? "" : m)));
  }
  let pattern = [], sample = [];
  if (pre.length >= 2 && pre.length % 2 === 0) { pattern = pre.slice(0, pre.length / 2); sample = pre.slice(pre.length / 2); }
  else pattern = pre.filter((l) => !HAN.test(l) || l.length <= 6).slice(0, 6);
  const { pairs, problems } = pairSentences(hzL, pyL);
  return { title, explain, pattern, sample, examples: pairs, problems };
}

// comprehension questions about the 課文 (numbered questions, no blanks), or
// practice prompts (A asks, B：＿＿ for the learner) — kind "practice"
function parseQuestions(lines) {
  const qs = lines.filter((l) => /^\d+\s*[.．]\s*(A\s*[:：]\s*)?\S/.test(l) && HAN.test(l) && /[？?]$/.test(l) && !/[＿_]/.test(l));
  if (!qs.length || grammarTitleIndex(lines) >= 0) return null;
  const practice = lines.some((l) => /^B\s*[:：]\s*[＿_]/.test(l) || /[＿_]{3,}/.test(l));
  if (!practice && qs.length < 2) return null;
  const pyL = lines.filter((l) => isPinyin(l) && /[?？]$/.test(l));
  const { pairs } = pairSentences(qs, pyL);
  return pairs.length ? { kind: practice ? "practice" : "comprehension", pairs } : null;
}

function parseDeck(n) {
  const S = slides(n);
  const head = S[0] || [];
  const m = (head[0] || "").match(/^第.+?課\s*(.+)$/);
  const lesson = { n, title: m ? m[1].trim() : head[0], titlePinyin: (head[1] || "").replace(/^Dì\s+\S+\s+kè\s+/, "").replace(/\s{2,}/g, " ").trim(), vocabulary: [], grammar: [], questions: [], practice: [], problems: [] };
  let part = 0;
  const gmap = new Map();
  S.slice(1).forEach((lines, idx) => {
    if (lines.some((l) => /^對話[一二三四]$/.test(l)) || (parseQuestions(lines) && !lesson.vocabulary.length) ) { /* part marker handled below */ }
    let q = parseQuestions(lines);
    // an A/B example slide that follows a grammar slide (heading not repeated) belongs to that grammar point
    if (lesson._lastG && !parseGrammar(lines) && lines.some((l) => /^(\d+[.、]\s*)?A\s*[:：]/.test(l)) && lines.some((l) => /^B\s*[:：]/.test(l))) {
      const g2 = parseGrammar(["I. " + lesson._lastG.title, "Examples of this pattern.", ...lines]);
      if (g2 && g2.examples.length) {
        g2.examples.forEach((e) => { if (!lesson._lastG.examples.some((x) => x.hz === e.hz)) lesson._lastG.examples.push(e); });
        return;
      }
    }
    if (q && q.kind === "practice") { q.pairs.forEach((x) => lesson.practice.push(Object.assign({ part: Math.max(1, part) }, x))); lesson._lastWasQ = false; return; }
    if (q) {
      // a question slide right after another question slide continues the same part
      if (!lesson._lastWasQ) part++;
      lesson._lastWasQ = true;
      q.pairs.forEach((x) => lesson.questions.push(Object.assign({ part }, x)));
      return;
    }
    lesson._lastWasQ = false;
    const g = parseGrammar(lines);
    if (!g) lesson._lastG = null;
    if (g) {
      const key = g.title.replace(/\s*[(（][^)）]*[)）]\s*$/, "").replace(/[^\p{L}\p{N}]/gu, "").toLowerCase();
      g.title = g.title.replace(/\s*([(（])\s*/g, " $1").replace(/\s*([)）])/g, "$1").replace(/([a-z])([\u3400-\u9fff])/gi, "$1 $2").replace(/([\u3400-\u9fff])([(a-z])/gi, "$1 $2").replace(/\s{2,}/g, " ").trim();
      if (!gmap.has(key)) { gmap.set(key, { title: g.title, explain: g.explain, pattern: g.pattern, sample: g.sample, examples: [], part: Math.max(1, part) }); lesson.grammar.push(gmap.get(key)); }
      const G = gmap.get(key);
      if (!G.explain && g.explain) G.explain = g.explain;
      g.examples.forEach((e) => { if (!G.examples.some((x) => x.hz === e.hz)) G.examples.push(e); });
      g.problems.forEach((p) => lesson.problems.push({ slide: idx + 2, kind: "grammar", ...p }));
      lesson._lastG = G;
      return;
    }
    const v = parseVocab(lines);
    if (v) {
      if (!lesson.vocabulary.some((x) => x.hz === v.hz)) lesson.vocabulary.push(Object.assign({ part: Math.max(1, part), slide: idx + 2 }, v));
      v.problems.forEach((p) => lesson.problems.push({ slide: idx + 2, kind: "vocab " + v.hz, ...p }));
      // validate the word itself
      if (!v.isPhrase && P.split(v.py.split("/")[0], hanCount(v.hz)).length !== hanCount(v.hz)) lesson.problems.push({ slide: idx + 2, kind: "word", hz: v.hz, py: v.py });
    }
  });
  delete lesson._lastWasQ; delete lesson._lastG;
  return lesson;
}

module.exports = { parseDeck, pairSentences, parseGrammar, slides };
if (require.main === module) {
  const n = +process.argv[2];
  const L = parseDeck(n);
  if (process.argv.includes("--json")) { console.log(JSON.stringify(L, null, 1)); return; }
  console.log(`L${n} ${L.title} (${L.titlePinyin})  vocab ${L.vocabulary.length}, with example ${L.vocabulary.filter((v) => v.ex).length}; grammar ${L.grammar.length} (${L.grammar.map((g) => g.examples.length).join("/")} ex); questions ${L.questions.length}; practice ${L.practice.length}; problems ${L.problems.length}`);
  if (process.argv.includes("-v")) {
    L.vocabulary.forEach((v) => console.log(`  [${v.part}] ${v.hz} ${v.py} ${v.pos} ${v.en}${v.ex ? "  | " + v.ex.hz + " " + v.ex.py : ""}`));
    L.grammar.forEach((g) => { console.log(`  G ${g.title} :: ${g.explain.slice(0, 60)} :: ${g.pattern.join(" | ")} => ${g.sample.join("")}`); g.examples.forEach((e) => console.log(`    E ${e.speaker || "-"} ${e.hz} ${e.py}`)); });
    L.questions.forEach((q) => console.log(`  Q[${q.part}] ${q.hz} ${q.py}`));
    L.practice.forEach((q) => console.log(`  P[${q.part}] ${q.hz} ${q.py}`));
    L.problems.forEach((p) => console.log("  !", JSON.stringify(p)));
  }
}
