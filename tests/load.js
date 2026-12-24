// Loads the browser scripts into Node for testing (they attach to globalThis.MC).
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const ROOT = path.join(__dirname, "..");
function load(rel) {
  vm.runInThisContext(fs.readFileSync(path.join(ROOT, rel), "utf8"), { filename: rel });
}
module.exports = function loadAll() {
  ["js/core/mc.js", "js/core/pinyin.js", "js/core/pitch.js", "data/tone-model.js", "js/core/evaluator.js", "data/book1/lesson1.js"].forEach((f) => {
    if (fs.existsSync(path.join(ROOT, f))) load(f);
  });
  return globalThis.MC;
};
