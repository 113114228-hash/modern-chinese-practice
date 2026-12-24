// node tests/native-debug.js 臺灣 我叫王宜文。 — print segmentation & features of native recordings
const fs = require("fs"), path = require("path"), vm = require("vm");
const MC = require("./load")();
const ROOT = path.join(__dirname, "..");
vm.runInThisContext(fs.readFileSync(path.join(ROOT, "data/book1/lesson1.audio.js"), "utf8"));
const L = MC.lessons.b1l1;
const find = (hz) => {
  for (const v of L.vocabulary) { if (v.hz === hz) return v; if (v.ex && v.ex.hz === hz) return v.ex; }
  for (const g of L.grammar) for (const e of g.examples) if (e.hz === hz) return e;
  return null;
};
(async () => {
  const { MPEGDecoder } = await import("mpg123-decoder");
  for (const hz of process.argv.slice(2)) {
    const it = find(hz);
    const f = MC.audioMap[hz][L.voices.default];
    const d = new MPEGDecoder(); await d.ready;
    const r = d.decode(new Uint8Array(fs.readFileSync(path.join(ROOT, f)))); d.free();
    const exp = MC.pinyin.expected(hz, it.py);
    const res = MC.pitch.analyze(r.channelData[0], r.sampleRate, exp.map((e) => ({ surfaceTone: e.surfaceTone, half3: e.half3 })), { useProfile: false });
    console.log(`\n${hz} ${it.py}  ref=${res.ref.toFixed(0)}Hz dur=${res.duration.toFixed(2)}s`);
    // voiced map
    console.log("  voicing:", res.frames.map((x) => (x.voiced ? "#" : ".")).join("").replace(/(.{100})/g, "$1\n           "));
    res.syllables.forEach((s, i) => {
      const f2 = s.features, e = exp[i];
      const c = f2 ? f2.contour.filter((_, k) => k % 3 === 0).map((x) => x.toFixed(0)).join(",") : "";
      console.log(`  ${e.hz} want T${e.surfaceTone}${e.half3 ? "h" : ""} got T${s.tone}  [${s.seg.start}-${s.seg.end}] ` +
        (f2 ? `start ${f2.start.toFixed(1)} end ${f2.end.toFixed(1)} mean ${f2.mean.toFixed(1)} min@${f2.minPos.toFixed(2)} dur ${f2.duration.toFixed(2)}  p=${s.probs.map((p) => p.toFixed(2)).join("/")}  contour ${c}` : ""));
    });
  }
})();
