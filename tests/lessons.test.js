// Checks every Book 1 lesson file: pinyin matches the characters, English is present,
// quiz answers are valid, and the catalog lists each lesson.
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const MC = require("./load")();
const ROOT = path.join(__dirname, "..");
vm.runInThisContext(fs.readFileSync(path.join(ROOT, "data/catalog.js"), "utf8"));
const P = MC.pinyin;
const { pinyin: pinyinPro } = require("pinyin-pro");
const norm = (x) => String(x).toLowerCase().replace(/[üv]/g, "u").replace(/[^a-z]/g, "");
const EXTRA = { 麼: "me", 們: "men", 個: "ge", 嗎: "ma", 呢: "ne", 的: "de", 得: "de", 了: "le", 子: "zi", 頭: "tou" };
const readings = (c) => new Set([...pinyinPro(c, { multiple: true, toneType: "none", type: "array" }).map(norm), EXTRA[c]].filter(Boolean));
const han = (s) => [...(s || "")].filter((c) => /[\u3400-\u9fff]/.test(c)).length;
let fails = 0, checked = 0;
const bad = (id, msg) => { fails++; if (fails <= 40) console.log(`  ✗ ${id}: ${msg}`); };
function sentence(id, where, e, needEn = true) {
  checked++;
  if (!e || !e.hz) return bad(id, `${where}: empty`);
  const k = han(e.hz.replace(/[(（][^)）]*[)）]/g, ""));
  const syl = P.split(String(e.py || "").replace(/\([^)]*\)|（[^）]*）/g, " "), k);
  if (k && syl.length !== k) bad(id, `${where}: ${e.hz} has ${k} characters but pinyin "${e.py}" splits into ${syl.length}`);
  else if (k) {
    // the pinyin must really be this sentence's: most characters read as their syllable
    const chars = [...e.hz.replace(/[(（][^)）]*[)）]/g, "")].filter((c) => /[\u3400-\u9fff]/.test(c));
    const ok = chars.filter((c, i) => readings(c).has(norm(syl[i].syl))).length;
    if (ok / chars.length < 0.8) bad(id, `${where}: pinyin "${e.py}" does not read as ${e.hz} (${ok}/${chars.length} characters match)`);
  }
  if (needEn && !e.en) bad(id, `${where}: ${e.hz} has no English`);
}
const lessons = MC.catalog.books[0].lessons;
if (lessons.length !== 17) bad("catalog", `expected 17 lessons, found ${lessons.length}`);
for (const entry of lessons) {
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, entry.file), "utf8"), { filename: entry.file });
  const L = MC.lessons[entry.id];
  if (!L) { bad(entry.id, "did not register"); continue; }
  const id = entry.id;
  if (!L.vocabulary.length) bad(id, "no vocabulary");
  L.vocabulary.forEach((v) => {
    if (!v.en) bad(id, `word ${v.hz} has no English`);
    if (!v.id) bad(id, `word ${v.hz} has no id`);
    if (v.ex) sentence(id, "example of " + v.hz, v.ex);
  });
  const ids = L.vocabulary.map((v) => v.id);
  if (new Set(ids).size !== ids.length) bad(id, "duplicate vocabulary ids");
  (L.grammar || []).forEach((g) => { if (!g.examples.length) bad(id, `grammar ${g.title} has no examples`); g.examples.forEach((e) => sentence(id, "grammar " + g.id, e)); });
  (L.dialogues || []).forEach((d) => {
    d.lines.forEach((l) => { sentence(id, d.id, l); if (!L.characters.some((c) => c.short === l.sp || c.name === l.sp)) bad(id, `${d.id}: unknown speaker ${l.sp}`); });
    (d.questions || []).forEach((q) => { if (!(q.answer >= 0 && q.answer < q.options.length)) bad(id, `${d.id}: question ${q.q} answer index out of range`); });
  });
  (L.fillBlanks || []).forEach((f) => {
    if (!f.options.includes(f.answer)) bad(id, `blank ${f.hz}: answer not among options`);
    if (new Set(f.options).size !== f.options.length) bad(id, `blank ${f.hz}: duplicate options`);
  });
  (L.scrambles || []).forEach((s) => {
    if (s.words.length < 2) bad(id, `scramble ${s.words.join("")} too short`);
    if (s.display && s.display.replace(/[，。？！]/g, "") !== s.words.join("")) bad(id, `scramble display ${s.display} ≠ words ${s.words.join("")}`);
    if (!s.en) bad(id, `scramble ${s.words.join("")} has no English`);
  });
  (L.conversations || []).forEach((c) => c.turns.forEach((t) => {
    sentence(id, c.id + " prompt", t.say);
    if (t.model) sentence(id, c.id + " model", t.model, false);
    (t.accept || []).forEach((a) => { try { new RegExp(a); } catch (e) { bad(id, `bad accept regex ${a}`); } });
  }));
  (L.live || []).forEach((sc) => {
    if (!L.characters.some((c) => c.short === sc.partner || c.name === sc.partner)) bad(id, `live partner ${sc.partner} unknown`);
    sc.steps.forEach((s) => { sentence(id, sc.id, s.ask); (s.branches || []).forEach((b) => { if (b.when) try { new RegExp(b.when); } catch (e) { bad(id, `bad branch regex ${b.when}`); } }); });
  });
  console.log(`  ${id} ${L.title}: ${L.vocabulary.length} words, ${(L.grammar || []).length} grammar, ${(L.dialogues || []).length} dialogues, ${(L.conversations || []).reduce((a, c) => a + c.turns.length, 0)} talk turns`);
}
if (fails) { console.log(`lesson content: ${fails} problems in ${checked} sentences`); process.exit(1); }
console.log(`lesson content tests passed (17 lessons, ${checked} sentences checked)`);
