// node tools/export-texts.js b1l1  → tools/texts-b1l1.json
// Lists every text the site can speak for a lesson, with the voice to use.
const fs = require("fs"), path = require("path"), vm = require("vm");
const ROOT = path.join(__dirname, "..");
globalThis.MC = {};
for (const f of ["js/core/mc.js", "js/core/pinyin.js"]) vm.runInThisContext(fs.readFileSync(path.join(ROOT, f), "utf8"));

const lessonId = process.argv[2] || "b1l1";
const [, book, num] = lessonId.match(/b(\d+)l(\d+)/);
vm.runInThisContext(fs.readFileSync(path.join(ROOT, `data/book${book}/lesson${num}.js`), "utf8"));
const L = MC.lessons[lessonId];
const V = L.voices || { default: "zh-TW-HsiaoChenNeural" };
const voiceOf = (sp) => V[sp] || V.default;

const out = new Map();
const add = (text, speaker) => {
  if (!text) return;
  text = text.trim();
  const voice = voiceOf(speaker);
  out.set(voice + "|" + text, { text, voice });
};

add(L.title); add("你好，我是小林友美。");
L.characters.forEach((c) => add(c.name));
L.vocabulary.forEach((v) => { add(v.hz); if (v.ex) add(v.ex.hz); });
(L.supplementary || []).forEach((v) => add(v.hz));
L.grammar.forEach((g) => g.examples.forEach((e) => add(e.hz)));
L.discussion.forEach((d) => add(d.hz));
L.fillBlanks.forEach((f) => add(f.hz.replace(/＿+/, f.answer)));
L.scrambles.forEach((s) => { add(s.display || s.words.join("") + (s.punct || "。")); s.words.forEach((w) => add(w)); });
L.dialogues.forEach((d) => {
  d.lines.forEach((ln) => { add(ln.hz, ln.sp); add(ln.hz); });
  d.questions.forEach((q) => add(q.q));
});
L.conversations.forEach((c) => c.turns.forEach((t) => { add(t.say.hz, c.partner); add(t.model.hz); }));
(L.live || []).forEach((lv) => lv.steps.forEach((st) => {
  add(st.ask.hz, lv.partner);
  add(st.hint.hz);
  st.branches.forEach((b) => {
    if (!b.reply) return;
    if (b.slot && b.reply.hz.includes("{X}")) L.slots[b.slot].forEach(([hz]) => {
      const t = b.reply.hz.replace("{X}", hz);
      if (t.split(hz).length <= 2) add(t, lv.partner); // skip e.g. 她不是日本人，她是日本人
    });
    else add(b.reply.hz, lv.partner);
  });
}));

const list = [...out.values()];
fs.writeFileSync(path.join(__dirname, `texts-${lessonId}.json`), JSON.stringify({ lessonId, items: list }, null, 1));
console.log(`${list.length} texts for ${lessonId} (${[...new Set(list.map((x) => x.voice))].join(", ")})`);
