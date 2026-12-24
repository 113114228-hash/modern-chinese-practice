// node tests/conversation.test.js — answer matching for the role-play conversations
const fs = require("fs"), path = require("path"), vm = require("vm");
const MC = require("./load")();
globalThis.window = globalThis;
MC.ui = {}; MC.modules = {};
vm.runInThisContext(fs.readFileSync(path.join(__dirname, "../js/modules/conversation.js"), "utf8"));
const L = MC.lessons.b1l1, m = MC.modules._matches, T = (c, t) => L.conversations[c].turns[t];
const cases = [
  [0, 0, "妳好", 1], [0, 1, "我叫大衛。", 1], [0, 1, "大衛", 0], [0, 2, "我是美國人", 1], [0, 2, "美國", 0],
  [0, 3, "我很喜歡台灣", 1], [0, 3, "我不喜歡臺灣。", 1], [0, 4, "我愛喝奶茶", 1], [0, 5, "不客氣！", 1],
  [1, 2, "他不是日本人，他是印尼人", 1], [1, 2, "他是日本人", 0], [1, 1, "他姓李。", 1],
  [2, 0, "請問你叫什麼名字？", 1], [2, 1, "你是哪國人", 1], [2, 2, "我是英國人，你喜歡台灣嗎？", 1], [2, 4, "晚安", 1]
];
let bad = 0;
for (const [c, t, s, want] of cases) {
  const got = m(T(c, t), s) ? 1 : 0;
  if (got !== want) { bad++; console.log("FAIL", c, t, s, "got", got); }
}
console.log(bad ? bad + " failures" : `conversation tests passed (${cases.length} cases)`);
process.exit(bad ? 1 : 0);
