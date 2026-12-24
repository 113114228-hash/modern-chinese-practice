/* 聽力 Listening: dialogue player and listening quizzes. */
(function (root) {
  const MC = root.MC, { h } = MC.util, UI = MC.ui;

  /* ---------- Dialogue player ---------- */
  function dialoguePlayer(lesson, d) {
    let hideText = false, playing = false, stopFlag = false;
    const lines = d.lines.map((ln, i) => {
      const el = h("div", { class: "dl-line", "data-sp": ln.sp },
        h("div", { class: "dl-sp", lang: "zh-Hant" }, ln.sp),
        h("div", { class: "dl-body" },
          h("div", { class: "dl-hz", lang: "zh-Hant" }, ln.hz),
          h("div", { class: "dl-py" }, UI.pinyin(ln.py, ln.hz)),
          MC.store.settings.showEnglish ? h("div", { class: "dl-en" }, ln.en) : null),
        h("div", { class: "dl-btns" }, UI.speakBtn(ln, { speaker: ln.sp, small: true }), UI.speakBtn(ln, { speaker: ln.sp, slow: true, small: true })));
      el.addEventListener("dblclick", () => MC.tts.play(ln, { speaker: ln.sp }));
      return el;
    });
    const box = h("div", { class: "dialogue" + (hideText ? " hide-text" : "") }, lines);
    const playBtn = h("button", { class: "btn" }, "▶ Play dialogue");
    playBtn.addEventListener("click", async () => {
      if (playing) { stopFlag = true; MC.tts.stop(); return; }
      playing = true; stopFlag = false; playBtn.textContent = "■ Stop";
      for (let i = 0; i < d.lines.length && !stopFlag; i++) {
        lines.forEach((l) => l.classList.remove("active"));
        lines[i].classList.add("active");
        lines[i].scrollIntoView({ block: "nearest", behavior: "smooth" });
        await MC.tts.play(d.lines[i], { speaker: d.lines[i].sp });
        await MC.util.sleep(450);
      }
      lines.forEach((l) => l.classList.remove("active"));
      playing = false; playBtn.textContent = "▶ Play dialogue";
    });
    const hideBtn = h("label", { class: "toggle" }, h("input", { type: "checkbox", onchange: (e) => box.classList.toggle("hide-text", e.target.checked) }), " Hide text (listen only)");

    const qs = h("div", { class: "questions" });
    d.questions.forEach((q, qi) => {
      const fb = h("div", { class: "q-fb" });
      qs.appendChild(h("div", { class: "q" },
        h("div", { class: "q-text" }, `${qi + 1}. `, h("span", { lang: "zh-Hant" }, q.q), " ", UI.speakBtn({ hz: q.q }, { small: true }),
          h("div", { class: "q-py" }, UI.pinyin(q.qpy, q.q)), MC.store.settings.showEnglish ? h("div", { class: "q-en" }, q.en) : null),
        UI.choices(q.options, q.answer, (ok) => { fb.textContent = ok ? "✓ 對！Correct" : "✗ Not quite — listen again."; fb.className = "q-fb " + (ok ? "ok" : "bad"); }, (o) => h("span", { lang: "zh-Hant" }, o)),
        fb));
    });

    return h("div", { class: "dlg-wrap" },
      h("div", { class: "toolbar" }, playBtn, hideBtn, UI.srcBadge(d.src)),
      d.src === "added" ? h("p", { class: "sub small" }, "Practice dialogue written with Lesson 1 vocabulary (the official 課文 text will replace it when available).") : null,
      box,
      h("h3", null, "Comprehension 課文問答"), qs);
  }

  /* ---------- Listening quiz ---------- */
  const QUIZ_TYPES = {
    char: { label: "Hear → character", prompt: "Which character(s) did you hear?" },
    meaning: { label: "Hear → meaning", prompt: "What does the word mean?" },
    tone: { label: "Hear → pinyin & tone", prompt: "Which pinyin did you hear?" },
    sentence: { label: "Hear a sentence → meaning", prompt: "What does the sentence mean?" }
  };

  // swap tone marks to make plausible wrong pinyin answers
  function toneVariants(py, hz) {
    const syls = MC.pinyin.split(py, MC.util.hanziOnly(hz).length);
    const out = new Set();
    for (let tries = 0; tries < 30 && out.size < 3; tries++) {
      const k = Math.floor(Math.random() * syls.length);
      const t = 1 + Math.floor(Math.random() * 4);
      if (t === syls[k].tone) continue;
      const s = syls.map((x, i) => MC.pinyin.markTone(x.syl, i === k ? t : x.tone)).join("");
      if (s !== syls.map((x) => MC.pinyin.markTone(x.syl, x.tone)).join("")) out.add(s);
    }
    return [...out];
  }

  function buildQuestions(lesson, type) {
    const V = lesson.vocabulary;
    if (type === "sentence") {
      const pool = [];
      V.forEach((v) => v.ex && pool.push(v.ex));
      (lesson.grammar || []).forEach((g) => g.examples.forEach((e) => pool.push(e)));
      const uniq = [...new Map(pool.map((p) => [p.hz, p])).values()];
      return MC.util.sample(uniq, 8).map((s) => {
        const wrong = MC.util.sample(uniq.filter((u) => u.hz !== s.hz), 3).map((u) => u.en);
        const opts = MC.util.shuffle([s.en, ...wrong]);
        return { audio: s, options: opts, answer: opts.indexOf(s.en), reveal: s };
      });
    }
    return MC.util.sample(V, 10).map((v) => {
      let opts, answer;
      if (type === "tone") {
        const correct = MC.pinyin.split(v.py, MC.util.hanziOnly(v.hz).length).map((x) => MC.pinyin.markTone(x.syl, x.tone)).join("");
        opts = MC.util.shuffle([correct, ...toneVariants(v.py, v.hz)]);
        answer = opts.indexOf(correct);
      } else {
        const key = type === "char" ? "hz" : "en";
        const wrong = MC.util.sample(V.filter((x) => x.id !== v.id && x[key] !== v[key]), 3).map((x) => x[key]);
        opts = MC.util.shuffle([v[key], ...wrong]);
        answer = opts.indexOf(v[key]);
      }
      return { audio: v, options: opts, answer, reveal: v };
    });
  }

  function quiz(lesson, type, container, onFinish) {
    const qs = buildQuestions(lesson, type);
    let i = 0, score = 0;
    const stage = h("div", { class: "quiz-stage" });
    const draw = () => {
      stage.innerHTML = "";
      if (i >= qs.length) {
        MC.store.setGame(lesson.id, "listen-" + type, Math.round((score / qs.length) * 100));
        stage.append(h("div", { class: "done" }, h("h3", null, `Score: ${score} / ${qs.length}`),
          h("p", null, score === qs.length ? "完美！Perfect!" : score >= qs.length * 0.7 ? "很好！Well done!" : "Keep practising — replay as many times as you need."),
          h("button", { class: "btn", onclick: () => onFinish && onFinish() }, "Choose another quiz")));
        return;
      }
      const q = qs[i];
      const fb = h("div", { class: "q-fb" });
      const next = h("button", { class: "btn", disabled: true, onclick: () => { i++; draw(); } }, i === qs.length - 1 ? "Finish" : "Next →");
      stage.append(
        h("div", { class: "fc-progress" }, `Question ${i + 1} / ${qs.length} · score ${score}`),
        h("p", { class: "q-text" }, QUIZ_TYPES[type].prompt),
        h("div", { class: "listen-big" }, UI.speakBtn(q.audio), UI.speakBtn(q.audio, { slow: true }), h("span", { class: "sub" }, "Replay as often as you like")),
        UI.choices(q.options, q.answer, (ok) => {
          if (ok) score++;
          fb.className = "q-fb " + (ok ? "ok" : "bad");
          fb.append(ok ? "✓ Correct! " : "✗ The answer was: ", h("b", { lang: "zh-Hant" }, q.reveal.hz), " ", UI.pinyin(q.reveal.py, q.reveal.hz), " — " + q.reveal.en);
          next.disabled = false;
          next.focus();
        }, (o) => h("span", { lang: type === "char" ? "zh-Hant" : null, class: type === "char" ? "choice-hz" : "" }, o)),
        fb, next);
      setTimeout(() => MC.tts.play(q.audio), 250);
    };
    container.append(stage);
    draw();
  }

  MC.modules.listening = {
    title: "聽力 Listening",
    render(container, lesson) {
      // dialogues
      if ((lesson.dialogues || []).length) {
        const dlgBody = h("div");
        const dlgTabs = h("div", { class: "segmented" }, lesson.dialogues.map((d, i) =>
          h("button", { class: i ? "" : "active", onclick: (e) => { dlgTabs.querySelectorAll("button").forEach((b) => b.classList.remove("active")); e.target.classList.add("active"); dlgBody.innerHTML = ""; dlgBody.append(dialoguePlayer(lesson, d)); } }, d.title)));
        dlgBody.append(dialoguePlayer(lesson, lesson.dialogues[0]));
        container.append(UI.section("對話聽力 Dialogues", "Listen line by line or play the whole dialogue. Hide the text to train your ears, then answer the questions.", dlgTabs, dlgBody));
      }

      // quizzes
      const qBody = h("div");
      const menu = () => {
        qBody.innerHTML = "";
        qBody.append(h("div", { class: "game-grid" }, Object.entries(QUIZ_TYPES).map(([k, t]) => {
          const best = MC.store.game(lesson.id, "listen-" + k);
          return h("button", { class: "game-tile", onclick: () => { qBody.innerHTML = ""; quiz(lesson, k, qBody, menu); } },
            h("div", { class: "gt-title" }, "🎧 " + t.label), best != null ? UI.badge("best " + best + "%", "score") : null);
        })));
      };
      menu();
      container.append(UI.section("聽力測驗 Listening quizzes", "Hear a word or sentence and pick the right answer.", qBody));
    }
  };
})(window);
