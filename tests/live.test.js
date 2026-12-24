// node tests/live.test.js — does the live-talk partner understand answers and react correctly?
const fs = require("fs"), path = require("path"), vm = require("vm");
const MC = require("./load")();
globalThis.window = globalThis;
MC.ui = {}; MC.modules = {};
vm.runInThisContext(fs.readFileSync(path.join(__dirname, "../js/modules/live.js"), "utf8"));
const L = MC.lessons.b1l1, u = MC.modules._understand;
const Y = L.live[0].steps, Z = L.live[1].steps;
const cases = [
  // [step, recogniser alternatives, expected reply text (null = no reply, false = not understood)]
  [Y[0], ["妳好"], null],
  [Y[1], ["我叫大衛"], "你的名字很漂亮！"],
  [Y[1], ["嗯嗯"], false],
  [Y[2], ["我是美國人"], "喔，你是美國人。"],
  [Y[2], ["我是宏都拉斯人"], "喔，你是宏都拉斯人。"],
  [Y[2], ["我是日本人"], "你也是日本人！"],
  [Y[2], ["我是台灣人"], "喔，你是臺灣人。"],
  [Y[3], ["我不喜歡台灣"], "喔，你不喜歡臺灣。我很喜歡臺灣！"],
  [Y[3], ["我很喜歡臺灣"], "我也很喜歡臺灣！"],
  [Y[4], ["我愛喝珍珠奶茶"], "我也愛喝珍珠奶茶！"],
  [Y[4], ["我愛喝咖啡"], "喔，你愛喝咖啡。我愛喝珍珠奶茶！"],
  [Y[4], ["我愛喝奶茶"], "喔，你愛喝奶茶。我愛喝珍珠奶茶！"],
  [Y[5], ["我愛吃牛肉麵"], "喔，你愛吃牛肉麵。"],
  [Y[5], ["我愛吃水果"], "我也愛吃水果！"],
  [Y[6], ["不客氣"], null],
  [Y[7], ["晚安"], null],
  // second alternative understood when the first isn't
  [Y[2], ["我是每個人", "我是美國人"], "喔，你是美國人。"],
  [Z[0], ["她是新同學"], "很好！她是新同學，她叫小林友美。"],
  [Z[0], ["我不知道"], "她是新同學，她叫小林友美。"],
  [Z[1], ["她是韓國人"], "她不是韓國人，她是日本人。"],
  [Z[1], ["她是日本人"], "很好！她是日本人。"],
  [Z[2], ["她很可愛"], "對，她很可愛，也很漂亮！"],
  [Z[2], ["她不可愛"], "她不可愛嗎？我覺得她很可愛！"],
  [Z[4], ["我不喜歡喝茶"], "喔，你不喜歡喝茶。我很喜歡！"]
];
let bad = 0;
for (const [step, alts, want] of cases) {
  const got = u(L, step, alts);
  const val = got === null ? false : got.reply ? got.reply.hz : null;
  if (val !== want) { bad++; console.log("FAIL", step.ask.hz, alts, "→", val, "want", want); }
}
// every pre-built reply has an audio recording
vm.runInThisContext(fs.readFileSync(path.join(__dirname, "../data/book1/lesson1.audio.js"), "utf8"));
let missing = 0;
for (const [step, alts, want] of cases) if (want && !MC.audioMap[want]) { missing++; console.log("no native audio yet:", want); }
console.log(bad ? `${bad} failures` : `live talk tests passed (${cases.length} cases)` + (missing ? `, ${missing} replies without native audio` : ", all replies have native audio"));
process.exit(bad ? 1 : 0);
