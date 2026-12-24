/* 發音 Pronunciation practice with evaluation of 聲母, 韻母 and 聲調. */
(function (root) {
  const MC = root.MC, { h } = MC.util, UI = MC.ui;

  function items(lesson, set) {
    if (set === "words") return lesson.vocabulary.map((v) => ({ key: "w:" + v.id, hz: v.hz, py: v.py, en: v.en, audio: v.audio }));
    const seen = new Set(), out = [];
    const add = (s) => { if (s && !seen.has(s.hz)) { seen.add(s.hz); out.push({ key: "s:" + s.hz, hz: s.hz, py: s.py, en: s.en }); } };
    if (set === "sentences") { lesson.vocabulary.forEach((v) => add(v.ex)); lesson.grammar.forEach((g) => g.examples.forEach(add)); }
    if (set === "dialogue") lesson.dialogues.forEach((d) => d.lines.forEach(add));
    return out;
  }

  function statusPanel() {
    const mic = MC.mic.supported() && MC.mic.secureContext();
    const rec = MC.mic.recognitionSupported();
    const voice = MC.tts.hasChineseVoice();
    const li = (ok, text, warn) => h("li", { class: ok ? "ok" : "bad" }, (ok ? "✓ " : "✗ ") + text + (ok ? "" : " — " + warn));
    return h("details", { class: "how" },
      h("summary", null, "How is my pronunciation evaluated?"),
      h("ul", { class: "checks" },
        li(mic, "Microphone recording", "needs https:// or http://localhost"),
        li(rec, "Speech recognition (for 聲母/韻母)", "use Chrome, Edge or Safari; only tones will be checked"),
        li(voice, "Mandarin voice for model audio", "install a Chinese (Taiwan) voice in your system settings")),
      h("ol", null,
        h("li", null, h("b", null, "Initials & finals (聲母/韻母): "), "the browser's speech recogniser decides which syllables you said; each is compared with the target syllable."),
        h("li", null, h("b", null, "Tones (聲調): "), "your recording's pitch is measured directly (YIN pitch tracking) and each syllable's pitch contour is classified as tone 1–4, relative to your own voice range. Tone sandhi (你好 = ní hǎo, 不是 = bú shì) is taken into account."),
        h("li", null, h("b", null, "Score: "), "tones count 50%, initials 25%, finals 25%. 85+ = correct, 65–84 = almost, below 65 = needs practice.")),
      h("p", { class: "sub small" }, "Limitations: recognisers tend to \"autocorrect\" to real words, so small consonant/vowel errors can be missed; tone detection works best in a quiet room, speaking clearly at normal speed. The more you record, the better the system learns your voice range."));
  }

  MC.modules.speaking = {
    title: "發音 Pronunciation",
    render(container, lesson) {
      let set = "words", list = items(lesson, set), i = 0;
      const stage = h("div", { class: "speak-stage" });
      const picker = h("select", { class: "select", "aria-label": "Choose item", onchange: (e) => { i = +e.target.value; draw(); } });
      const fillPicker = () => { picker.innerHTML = ""; list.forEach((it, k) => picker.appendChild(h("option", { value: k }, it.hz + "  " + it.py))); };
      const draw = () => {
        picker.value = i;
        stage.innerHTML = "";
        const it = list[i];
        const best = MC.store.best(lesson.id, it.key);
        stage.append(
          h("div", { class: "target" },
            h("div", { class: "target-hz", lang: "zh-Hant" }, it.hz),
            h("div", { class: "target-py" }, UI.pinyin(it.py, it.hz)),
            h("div", { class: "target-en" }, it.en || ""),
            h("div", { class: "target-btns" }, UI.speakBtn(it), UI.speakBtn(it, { slow: true }), best != null ? UI.badge("best " + best, "score") : null)),
          h("p", { class: "sub center" }, "1. Listen to the model  2. Press record and say it  3. Read the feedback and try again"),
          UI.recorder(it, { onResult: (r) => { if (!r.error) MC.store.setBest(lesson.id, it.key, r.overall); } }),
          h("div", { class: "nav-row" },
            h("button", { class: "btn ghost", disabled: i === 0 || null, onclick: () => { i--; draw(); } }, "← Previous"),
            h("span", { class: "sub" }, `${i + 1} / ${list.length}`),
            h("button", { class: "btn ghost", disabled: i === list.length - 1 || null, onclick: () => { i++; draw(); } }, "Next →")));
      };
      const seg = h("div", { class: "segmented" },
        [["words", "Words"], ["sentences", "Sentences"], ["dialogue", "Dialogue lines"]].map(([k, label]) =>
          h("button", { class: k === set ? "active" : "", onclick: (e) => {
            set = k; list = items(lesson, k); i = 0; fillPicker();
            seg.querySelectorAll("button").forEach((b) => b.classList.remove("active")); e.target.classList.add("active"); draw();
          } }, label)));
      fillPicker();
      container.append(UI.section("發音練習 Pronunciation practice", "Record yourself and get feedback on initials, finals and tones.", statusPanel(), h("div", { class: "toolbar" }, seg, picker), stage));
      draw();
    }
  };
})(window);
