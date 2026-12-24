/* Shared UI components. */
(function (root) {
  const MC = root.MC;
  const { h } = MC.util;
  const UI = (MC.ui = {});

  /* Pinyin with each syllable coloured by tone. */
  UI.pinyin = function (py, hz) {
    const span = h("span", { class: "py", lang: "zh-Latn-pinyin" });
    if (!MC.store.settings.showPinyin) span.classList.add("hidden-py");
    // keep original spelling/punctuation, colour each syllable
    const n = hz ? MC.util.hanziOnly(hz).length : null;
    const syls = MC.pinyin.split(py, n);
    if (!syls.length) { span.textContent = py; return span; }
    // walk through the original string, matching syllable letters in order
    const nfc = py.normalize("NFC");
    let si = 0, buf = "", count = 0;
    const flush = (tone) => { if (buf) span.appendChild(h("span", { class: "t" + tone }, buf)); buf = ""; };
    for (const ch of nfc) {
      const base = ch.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
      if (/[a-zü]/.test(base) && si < syls.length) {
        buf += ch; count++;
        if (count === syls[si].syl.length) { flush(syls[si].tone); si++; count = 0; }
      } else { flush(syls[si] ? syls[si].tone : 5); span.appendChild(document.createTextNode(ch)); }
    }
    flush(syls[si] ? syls[si].tone : 5);
    return span;
  };

  UI.speakBtn = function (item, opts) {
    opts = opts || {};
    const b = h("button", { class: "icon-btn speak" + (opts.small ? " small" : ""), title: opts.slow ? "Play slowly" : "Play", "aria-label": (opts.slow ? "Play slowly: " : "Play: ") + (item.hz || item) },
      opts.slow ? "🐢" : "🔊");
    b.addEventListener("click", async (e) => {
      e.stopPropagation();
      b.classList.add("playing");
      await MC.tts.play(item, { slow: opts.slow, speaker: opts.speaker });
      b.classList.remove("playing");
    });
    return b;
  };

  UI.toast = function (msg, kind) {
    const t = h("div", { class: "toast " + (kind || "") }, msg);
    document.body.appendChild(t);
    setTimeout(() => t.classList.add("show"), 10);
    setTimeout(() => { t.classList.remove("show"); setTimeout(() => t.remove(), 300); }, 2600);
  };

  UI.badge = (text, kind) => h("span", { class: "badge " + (kind || "") }, text);

  UI.srcBadge = (src) => (src === "added" ? h("span", { class: "badge muted", title: "Written for this platform with Lesson 1 vocabulary (not from the textbook)" }, "practice") : null);

  /* Pitch analysis of the native Taiwan recording of a text (cached). */
  const nativeCache = new Map();
  UI.nativeAnalysis = function (hz, py) {
    const url = MC.tts.fileFor(hz);
    if (!url) return Promise.resolve(null);
    if (nativeCache.has(url)) return nativeCache.get(url);
    const p = (async () => {
      try {
        const buf = await (await fetch(url)).arrayBuffer();
        const AC = root.AudioContext || root.webkitAudioContext;
        const c = new AC();
        const audio = await c.decodeAudioData(buf);
        c.close();
        const exp = MC.pinyin.expected(hz, py);
        return MC.pitch.analyze(audio.getChannelData(0), audio.sampleRate, exp.map((e) => ({ surfaceTone: e.surfaceTone, half3: e.half3 })), { useProfile: false });
      } catch (e) { return null; }
    })();
    nativeCache.set(url, p);
    return p;
  };

  /* Evaluate a recording and refine it with the native speaker comparison. */
  UI.evaluateRecording = async function (target, rec) {
    let result = MC.evaluator.evaluate({ hz: target.hz, py: target.py, samples: rec.samples, sampleRate: rec.sampleRate, transcripts: rec.transcripts });
    result.recordingUrl = rec.url;
    result.recognitionError = rec.recognitionError;
    if (!result.error) {
      const native = await UI.nativeAnalysis(target.hz, target.py);
      if (native) result = MC.evaluator.compareNative(result, native);
      if (result.acoustic && result.acoustic.syllables.length >= 2) MC.store.updateProfile(result.acoustic.uttMedian);
    }
    return result;
  };

  /* ---------------- Recorder + pronunciation report ---------------- */

  /*
   * UI.recorder({ hz, py }, { onResult(result), compact, label })
   * Renders a record button; when done shows the evaluation report.
   */
  UI.recorder = function (target, opts) {
    opts = opts || {};
    const wrap = h("div", { class: "recorder" + (opts.compact ? " compact" : "") });
    const level = h("div", { class: "level" }, h("div", { class: "level-bar" }));
    const status = h("div", { class: "rec-status" }, "");
    const btn = h("button", { class: "btn rec-btn", "aria-label": "Record your pronunciation" }, "🎙 ", opts.label || "Record");
    const report = h("div", { class: "report" });
    let ctl = null;

    if (!MC.mic.supported() || !MC.mic.secureContext()) {
      wrap.appendChild(h("div", { class: "notice warn" }, "Microphone not available. Open the site over https:// or http://localhost (see README) in Chrome or Edge."));
      return wrap;
    }

    btn.addEventListener("click", async () => {
      if (ctl) { ctl.stop(); return; }
      MC.tts.stop();
      report.innerHTML = "";
      btn.classList.add("recording");
      btn.textContent = "■ Stop";
      status.textContent = "Listening… speak now";
      try {
        const n = MC.util.hanziOnly(target.hz).length || 2;
        ctl = await MC.mic.start({
          maxMs: Math.min(15000, 2500 + n * 700),
          onLevel: (v) => (level.firstChild.style.width = Math.round(v * 100) + "%"),
          onSpeech: () => (status.textContent = "Recording…")
        });
        const rec = await ctl.done;
        ctl = null;
        btn.classList.remove("recording");
        btn.textContent = "🎙 Try again";
        level.firstChild.style.width = "0%";
        status.textContent = "Analysing…";
        await new Promise((r) => setTimeout(r, 20));
        const result = await UI.evaluateRecording(target, rec);
        status.textContent = "";
        report.appendChild(UI.report(result, target));
        if (opts.onResult) opts.onResult(result);
      } catch (err) {
        ctl = null;
        btn.classList.remove("recording");
        btn.textContent = "🎙 " + (opts.label || "Record");
        status.textContent = "";
        const msg = err && err.name === "NotAllowedError" ? "Microphone permission was denied. Allow microphone access in the browser's address bar and try again." : "Could not start the microphone: " + (err && err.message || err);
        report.appendChild(h("div", { class: "notice warn" }, msg));
      }
    });

    wrap.append(h("div", { class: "rec-row" }, btn, level, status), report);
    return wrap;
  };

  const MARK = (v) => (v === true ? h("span", { class: "ok" }, "✓") : v === "close" ? h("span", { class: "close" }, "≈") : v === false ? h("span", { class: "bad" }, "✗") : h("span", { class: "na" }, "–"));

  UI.report = function (r, target) {
    if (r.error) {
      return h("div", { class: "notice warn" }, r.message, r.recognitionError === "network" ? " (Speech recognition needs an internet connection.)" : "");
    }
    const box = h("div", { class: "report-box v-" + r.verdict });
    const ring = h("div", { class: "score-ring", style: { "--p": r.overall } }, h("span", null, r.overall));
    const parts = h("div", { class: "parts" });
    [["initial", "聲母 Initials"], ["final", "韻母 Finals"], ["tone", "聲調 Tones"]].forEach(([k, label]) => {
      const v = r.parts[k];
      parts.appendChild(h("div", { class: "part" }, h("div", { class: "part-label" }, label),
        h("div", { class: "meter" }, h("div", { style: { width: (v == null ? 0 : v) + "%" } })),
        h("div", { class: "part-val" }, v == null ? "n/a" : v + "%")));
    });
    box.append(h("div", { class: "report-head" }, ring, h("div", null, h("div", { class: "verdict" }, r.verdictText),
      r.heardText != null ? h("div", { class: "heard" }, "Recogniser heard: ", h("b", { lang: "zh-Hant" }, r.heardText || "—")) : null), parts));

    // per-syllable table
    const table = h("table", { class: "syl-table" });
    const row = (label, cells) => h("tr", null, h("th", null, label), ...cells.map((c) => h("td", null, c)));
    table.append(
      row("", r.syllables.map((s) => h("span", { class: "big-hz", lang: "zh-Hant" }, s.hz))),
      row("Target", r.syllables.map((s) => h("span", { class: "t" + s.expected.surfaceTone }, MC.pinyin.markTone(s.expected.syl, s.expected.surfaceTone)))),
      row("Heard", r.syllables.map((s) => s.heard && !s.heard.unknown ? MC.pinyin.markTone(s.heard.syl, s.toneHeard || s.heard.tone) : s.missing ? "missing" : s.toneHeard ? "T" + s.toneHeard : "–")),
      row("聲母", r.syllables.map((s) => MARK(s.initialOk))),
      row("韻母", r.syllables.map((s) => MARK(s.finalOk))),
      row("聲調", r.syllables.map((s) => s.neutral ? h("span", { class: "na", title: "neutral tone – not scored" }, "neutral") : MARK(s.toneOk)))
    );
    if (r.nativeCompared) table.append(row("像母語者", r.syllables.map((s) => s.nativeSim == null ? h("span", { class: "na" }, "–")
      : h("span", { class: s.nativeSim >= 0.6 ? "ok" : s.nativeSim >= 0.4 ? "close" : "bad", title: "How closely your pitch follows the native Taiwan speaker" }, Math.round(s.nativeSim * 100) + "%"))));
    box.appendChild(h("div", { class: "table-wrap" }, table));

    if (r.acoustic && r.acoustic.syllables.length) box.appendChild(UI.pitchChart(r));

    if (r.feedback.length) {
      box.appendChild(h("ul", { class: "feedback" }, r.feedback.map((f) => h("li", { class: "fb-" + f.type }, f.text))));
    }
    if (!r.segmentationOk && r.acoustic) {
      box.appendChild(h("div", { class: "notice small" }, `Heard ${r.acoustic.syllables.length} syllable(s) in the audio, expected ${r.syllables.length}. Pause less in the middle and keep a steady voice; tone results may be less reliable.`));
    }
    const audio = h("audio", { controls: true, src: r.recordingUrl, preload: "auto" });
    box.appendChild(h("div", { class: "playback" }, h("span", null, "Your recording:"), audio, target ? h("span", null, " Model:", UI.speakBtn(target), UI.speakBtn(target, { slow: true })) : null));
    return box;
  };

  /* Pitch contour of the learner (solid) vs. tone template (dashed). */
  UI.pitchChart = function (r) {
    const W = 640, H = 200, pad = 28;
    const c = h("canvas", { width: W, height: H, class: "pitch-chart", role: "img", "aria-label": "Your pitch contour compared with the target tones" });
    const syls = r.acoustic.syllables;
    const ctx = c.getContext("2d");
    const n = syls.length;
    const colW = (W - pad * 2) / Math.max(1, n);
    const y = (st) => H / 2 - (Math.max(-9, Math.min(9, st)) / 9) * (H / 2 - 18);
    ctx.font = "11px system-ui";
    ctx.fillStyle = "#8a94a6";
    ctx.strokeStyle = "#e3e7ef";
    [-6, 0, 6].forEach((v) => { ctx.beginPath(); ctx.moveTo(pad, y(v)); ctx.lineTo(W - pad, y(v)); ctx.stroke(); });
    ctx.fillText("high", 2, y(6) + 4); ctx.fillText("low", 2, y(-6) + 4);
    const colors = { 1: "#e53935", 2: "#f59e0b", 3: "#16a34a", 4: "#2563eb", 5: "#9ca3af" };
    syls.forEach((s, i) => {
      const x0 = pad + i * colW + 8, x1 = pad + (i + 1) * colW - 8;
      const e = r.syllables[i] ? r.syllables[i].expected : null;
      if (e) {
        // native Taiwan speaker's real contour when available, else the textbook tone shape
        const tpl = (r.syllables[i].nativeContour) || MC.pitch.template(e.surfaceTone, e.half3);
        ctx.setLineDash([5, 4]); ctx.lineWidth = 3; ctx.strokeStyle = colors[e.surfaceTone] + "66";
        ctx.beginPath();
        tpl.forEach((v, k) => { const x = x0 + ((x1 - x0) * k) / (tpl.length - 1); k ? ctx.lineTo(x, y(v)) : ctx.moveTo(x, y(v)); });
        ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = "#334155"; ctx.font = "16px system-ui";
        ctx.fillText(e.hz || "", (x0 + x1) / 2 - 8, H - 4);
        ctx.font = "11px system-ui";
      }
      if (s.features) {
        const v = s.features.contour;
        ctx.lineWidth = 3; ctx.strokeStyle = colors[s.tone] || "#111";
        ctx.beginPath();
        v.forEach((st, k) => { const x = x0 + ((x1 - x0) * k) / Math.max(1, v.length - 1); k ? ctx.lineTo(x, y(st)) : ctx.moveTo(x, y(st)); });
        ctx.stroke();
      }
    });
    return h("figure", { class: "pitch-fig" }, c,
      h("figcaption", null, r.nativeCompared ? "Solid line = your pitch · dashed = native Taiwan speaker. Colours: " : "Solid line = your pitch · dashed = target tone shape. Colours: ",
        h("span", { class: "t1" }, "T1 "), h("span", { class: "t2" }, "T2 "), h("span", { class: "t3" }, "T3 "), h("span", { class: "t4" }, "T4")));
  };

  /* ---------------- Multiple-choice helper ---------------- */
  UI.choices = function (options, correctIndex, onAnswer, render) {
    const box = h("div", { class: "choices" });
    let answered = false;
    options.forEach((opt, i) => {
      const b = h("button", { class: "choice" }, render ? render(opt) : opt);
      b.addEventListener("click", () => {
        if (answered) return;
        answered = true;
        b.classList.add(i === correctIndex ? "correct" : "wrong");
        if (i !== correctIndex) box.children[correctIndex].classList.add("correct");
        onAnswer(i === correctIndex, i);
      });
      box.appendChild(b);
    });
    return box;
  };

  UI.section = (title, sub, ...children) => h("section", { class: "card" }, h("h2", null, title), sub ? h("p", { class: "sub" }, sub) : null, ...children);
})(window);
