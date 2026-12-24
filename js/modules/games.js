/* 遊戲 Games and quizzes. */
(function (root) {
  const MC = root.MC, { h } = MC.util, UI = MC.ui;

  const GAMES = [
    { id: "sayit", icon: "🗣", title: "認字說說看 Say the character", sub: "See a character, say it — no pinyin given." },
    { id: "memory", icon: "🧠", title: "配對 Memory match", sub: "Match each character with its pinyin and meaning." },
    { id: "listenpick", icon: "🎧", title: "聽音選字 Listen & pick", sub: "Hear a word, choose the character. 3 lives!" },
    { id: "fill", icon: "✏️", title: "填空 Fill in the blank", sub: "Complete the sentence with the right word." },
    { id: "scramble", icon: "🧩", title: "排句子 Build the sentence", sub: "Put the words in the right order." },
    { id: "dialogq", icon: "❓", title: "課文問答 Dialogue questions", sub: "Answer questions about the lesson dialogues." },
    { id: "challenge", icon: "🏆", title: "口說挑戰 Speaking challenge", sub: "Say 5 sentences; get a total pronunciation score." }
  ];

  // games a lesson has enough material for
  const AVAIL = {
    fill: (L) => (L.fillBlanks || []).length > 0,
    scramble: (L) => (L.scrambles || []).length > 0,
    dialogq: (L) => (L.dialogues || []).some((d) => (d.questions || []).length),
    challenge: (L) => challengePool(L).length > 0
  };
  const challengePool = (lesson) => {
    const pool = [];
    (lesson.dialogues || []).forEach((d) => d.lines.forEach((l) => pool.push(l)));
    (lesson.grammar || []).forEach((g) => g.examples.forEach((e) => pool.push(e)));
    if (pool.length < 5) lesson.vocabulary.forEach((v) => v.ex && pool.push(v.ex));
    return pool.filter((p) => MC.util.hanziOnly(p.hz).length <= 9);
  };

  function frame(container, lesson, game, back) {
    const body = h("div", { class: "game-body" });
    container.append(h("div", { class: "toolbar" }, h("button", { class: "btn ghost", onclick: back }, "← All games"), h("b", null, game.icon + " " + game.title)), body);
    return body;
  }
  const finishScreen = (body, lesson, id, pct, text, again, back) => {
    MC.store.setGame(lesson.id, id, pct);
    body.innerHTML = "";
    const stars = pct >= 90 ? "★★★" : pct >= 70 ? "★★☆" : pct >= 40 ? "★☆☆" : "☆☆☆";
    body.append(h("div", { class: "done" }, h("div", { class: "stars" }, stars), h("h3", null, text), h("p", null, `${pct}%`),
      h("div", { class: "fc-buttons" }, h("button", { class: "btn", onclick: again }, "↺ Play again"), h("button", { class: "btn ghost", onclick: back }, "All games"))));
  };

  /* 1. Say the character */
  function sayit(body, lesson, again, back) {
    const words = MC.util.sample(lesson.vocabulary, 6);
    let i = 0, total = 0;
    const draw = () => {
      body.innerHTML = "";
      if (i >= words.length) return finishScreen(body, lesson, "sayit", Math.round(total / words.length), "Average pronunciation score", again, back);
      const v = words[i];
      const reveal = h("div", { class: "reveal hidden" }, UI.pinyin(v.py, v.hz), " — ", v.en, " ", UI.speakBtn(v, { small: true }));
      const next = h("button", { class: "btn hidden", onclick: () => { i++; draw(); } }, "Next →");
      body.append(h("div", { class: "fc-progress" }, `${i + 1} / ${words.length}`),
        h("div", { class: "target" }, h("div", { class: "target-hz", lang: "zh-Hant" }, v.hz), reveal),
        h("p", { class: "sub center" }, "Say this word. (Stuck? ", h("a", { href: "#", onclick: (e) => { e.preventDefault(); reveal.classList.remove("hidden"); } }, "show the pinyin"), ")"),
        UI.recorder(v, { label: "Say it", onResult: (r) => { if (r.error) return; reveal.classList.remove("hidden"); if (!next.dataset.scored) { total += r.overall; next.dataset.scored = 1; } next.classList.remove("hidden"); } }),
        next);
    };
    draw();
  }

  /* 2. Memory match */
  function memory(body, lesson, again, back) {
    const words = MC.util.sample(lesson.vocabulary, 6);
    const cards = MC.util.shuffle(words.flatMap((v) => [{ v, side: "hz" }, { v, side: "info" }]));
    let open = [], found = 0, moves = 0, lock = false;
    const status = h("div", { class: "fc-progress" }, "Moves: 0");
    const grid = h("div", { class: "memory-grid" });
    cards.forEach((c) => {
      const el = h("button", { class: "mem-card", "aria-label": "hidden card" },
        h("span", { class: "mem-face" }, c.side === "hz" ? h("span", { class: "mem-hz", lang: "zh-Hant" }, c.v.hz) : h("span", null, UI.pinyin(c.v.py, c.v.hz), h("br"), h("small", null, c.v.en))));
      el.addEventListener("click", () => {
        if (lock || el.classList.contains("open") || el.classList.contains("done")) return;
        el.classList.add("open");
        if (c.side === "hz") MC.tts.play(c.v);
        open.push({ el, c });
        if (open.length === 2) {
          moves++; status.textContent = "Moves: " + moves;
          const [a, b] = open;
          if (a.c.v.id === b.c.v.id) {
            a.el.classList.add("done"); b.el.classList.add("done"); open = []; found++;
            if (found === words.length) setTimeout(() => finishScreen(body, lesson, "memory", Math.max(10, Math.round(100 - (moves - words.length) * 8)), `Solved in ${moves} moves`, again, back), 700);
          } else {
            lock = true;
            setTimeout(() => { a.el.classList.remove("open"); b.el.classList.remove("open"); open = []; lock = false; }, 1000);
          }
        }
      });
      grid.appendChild(el);
    });
    body.append(status, grid);
  }

  /* 3. Listen and pick (arcade) */
  function listenpick(body, lesson, again, back) {
    let lives = 3, score = 0, streak = 0;
    const draw = () => {
      body.innerHTML = "";
      if (lives <= 0) return finishScreen(body, lesson, "listenpick", Math.min(100, score * 5), `You scored ${score} points`, again, back);
      const v = MC.util.pick(lesson.vocabulary);
      const opts = MC.util.shuffle([v, ...MC.util.sample(lesson.vocabulary.filter((x) => x.id !== v.id), 3)]);
      body.append(h("div", { class: "fc-progress" }, "❤️".repeat(lives) + "🖤".repeat(3 - lives) + `  · points ${score} · streak ${streak}`),
        h("div", { class: "listen-big" }, UI.speakBtn(v), UI.speakBtn(v, { slow: true })),
        UI.choices(opts.map((o) => o.hz), opts.indexOf(v), (ok) => {
          if (ok) { streak++; score += 1 + Math.floor(streak / 3); } else { lives--; streak = 0; }
          body.append(h("div", { class: "q-fb " + (ok ? "ok" : "bad") }, ok ? "✓ " : "✗ ", v.hz, " ", UI.pinyin(v.py, v.hz), " — ", v.en));
          setTimeout(draw, ok ? 900 : 1800);
        }, (o) => h("span", { class: "choice-hz", lang: "zh-Hant" }, o)));
      setTimeout(() => MC.tts.play(v), 200);
    };
    draw();
  }

  /* 4. Fill in the blank */
  function fill(body, lesson, again, back) {
    const qs = MC.util.shuffle(lesson.fillBlanks);
    let i = 0, score = 0;
    const draw = () => {
      body.innerHTML = "";
      if (i >= qs.length) return finishScreen(body, lesson, "fill", Math.round((score / qs.length) * 100), `${score} / ${qs.length} correct`, again, back);
      const q = qs[i];
      const opts = MC.util.shuffle(q.options);
      const full = q.hz.replace(/＿+/, q.answer);
      const fb = h("div", { class: "q-fb" });
      const next = h("button", { class: "btn", disabled: true, onclick: () => { i++; draw(); } }, "Next →");
      const g = q.grammar && lesson.grammar.find((x) => x.id === q.grammar);
      body.append(h("div", { class: "fc-progress" }, `${i + 1} / ${qs.length}`),
        h("div", { class: "fill-q", lang: "zh-Hant" }, q.hz.split(/＿+/).reduce((acc, part, k) => (k ? [...acc, h("span", { class: "blank" }, "？"), part] : [part]), [])),
        h("div", { class: "sub" }, q.py), MC.store.settings.showEnglish ? h("div", { class: "sub" }, q.en) : null,
        UI.choices(opts, opts.indexOf(q.answer), (ok) => {
          if (ok) score++;
          fb.className = "q-fb " + (ok ? "ok" : "bad");
          fb.append(ok ? "✓ " : "✗ ", h("b", { lang: "zh-Hant" }, full), " ", UI.speakBtn({ hz: full }, { small: true }), g ? h("div", { class: "small" }, "Grammar: " + g.title) : null);
          next.disabled = false;
        }, (o) => h("span", { class: "choice-hz", lang: "zh-Hant" }, o)),
        fb, next);
    };
    draw();
  }

  /* 5. Sentence scramble */
  function scramble(body, lesson, again, back) {
    const qs = MC.util.shuffle(lesson.scrambles).slice(0, 6);
    let i = 0, score = 0;
    const draw = () => {
      body.innerHTML = "";
      if (i >= qs.length) return finishScreen(body, lesson, "scramble", Math.round((score / qs.length) * 100), `${score} / ${qs.length} first-try correct`, again, back);
      const q = qs[i];
      let pool = MC.util.shuffle(q.words.map((w, k) => ({ w, k })));
      if (pool.every((p, k) => p.k === k) && pool.length > 1) pool.reverse();
      const answer = [];
      let firstTry = true;
      const ansBox = h("div", { class: "scr-answer", "aria-label": "Your sentence" });
      const poolBox = h("div", { class: "scr-pool" });
      const fb = h("div", { class: "q-fb" });
      const sentence = q.display || q.words.join("") + (q.punct || "。");
      const redraw = () => {
        ansBox.innerHTML = ""; poolBox.innerHTML = "";
        answer.forEach((p, idx) => ansBox.appendChild(h("button", { class: "chip", lang: "zh-Hant", onclick: () => { answer.splice(idx, 1); pool.push(p); redraw(); } }, p.w)));
        pool.forEach((p, idx) => poolBox.appendChild(h("button", { class: "chip", lang: "zh-Hant", onclick: () => { pool.splice(idx, 1); answer.push(p); redraw(); MC.tts.play(p.w); } }, p.w)));
        if (!answer.length) ansBox.appendChild(h("span", { class: "sub" }, "Tap the words below in order…"));
      };
      const check = h("button", { class: "btn", onclick: () => {
        if (pool.length) { fb.className = "q-fb bad"; fb.textContent = "Use all the words."; return; }
        const ok = answer.map((p) => p.w).join("") === q.words.join("");
        if (ok) {
          if (firstTry) score++;
          fb.className = "q-fb ok"; fb.innerHTML = "";
          fb.append("✓ ", h("b", { lang: "zh-Hant" }, sentence), " ", UI.speakBtn({ hz: sentence }, { small: true }));
          check.classList.add("hidden"); next.classList.remove("hidden");
          MC.tts.play(sentence);
        } else { firstTry = false; fb.className = "q-fb bad"; fb.textContent = "✗ Not quite. Remember: Subject + (不/很) + Verb + Object, and 嗎/呢 go at the end."; }
      } }, "Check");
      const next = h("button", { class: "btn hidden", onclick: () => { i++; draw(); } }, "Next →");
      body.append(h("div", { class: "fc-progress" }, `${i + 1} / ${qs.length}`), h("p", null, "Make the sentence: ", h("b", null, q.en)), ansBox, poolBox,
        h("div", { class: "fc-buttons" }, h("button", { class: "btn ghost", onclick: () => { pool = pool.concat(answer.splice(0)); redraw(); } }, "Reset"), check, next), fb);
      redraw();
    };
    draw();
  }

  /* 6. Dialogue questions */
  function dialogq(body, lesson, again, back) {
    const qs = MC.util.shuffle(lesson.dialogues.flatMap((d) => d.questions.map((q) => Object.assign({ d }, q))));
    let i = 0, score = 0;
    const draw = () => {
      body.innerHTML = "";
      if (i >= qs.length) return finishScreen(body, lesson, "dialogq", Math.round((score / qs.length) * 100), `${score} / ${qs.length} correct`, again, back);
      const q = qs[i];
      const fb = h("div", { class: "q-fb" });
      const next = h("button", { class: "btn", disabled: true, onclick: () => { i++; draw(); } }, "Next →");
      const script = h("details", { class: "script" }, h("summary", null, "📜 Show / play the dialogue: " + q.d.title),
        h("button", { class: "btn small", onclick: async () => { for (const ln of q.d.lines) { await MC.tts.play(ln, { speaker: ln.sp }); await MC.util.sleep(300); } } }, "▶ Play"),
        q.d.lines.map((ln) => h("div", { class: "small", lang: "zh-Hant" }, ln.sp + "：" + ln.hz)));
      body.append(h("div", { class: "fc-progress" }, `${i + 1} / ${qs.length}`), script,
        h("div", { class: "q-text" }, h("span", { lang: "zh-Hant" }, q.q), " ", UI.speakBtn({ hz: q.q }, { small: true }), h("div", { class: "q-py" }, UI.pinyin(q.qpy, q.q))),
        UI.choices(q.options, q.answer, (ok) => { if (ok) score++; fb.className = "q-fb " + (ok ? "ok" : "bad"); fb.textContent = ok ? "✓ 對！" : "✗ Correct answer: " + q.options[q.answer]; next.disabled = false; }, (o) => h("span", { lang: "zh-Hant" }, o)),
        fb, next);
    };
    draw();
  }

  /* 7. Speaking challenge */
  function challenge(body, lesson, again, back) {
    const qs = MC.util.sample(challengePool(lesson), 5);
    let i = 0;
    const scores = [];
    const draw = () => {
      body.innerHTML = "";
      if (i >= qs.length) {
        const avg = Math.round(scores.reduce((a, b) => a + b, 0) / Math.max(1, scores.length));
        return finishScreen(body, lesson, "challenge", avg, "Speaking challenge score", again, back);
      }
      const q = qs[i];
      const next = h("button", { class: "btn hidden" }, i === qs.length - 1 ? "See result" : "Next →");
      let best = 0;
      body.append(h("div", { class: "fc-progress" }, `Sentence ${i + 1} / ${qs.length}` + (scores.length ? ` · average so far ${Math.round(scores.reduce((a, b) => a + b, 0) / scores.length)}` : "")),
        h("div", { class: "target" }, h("div", { class: "target-hz medium", lang: "zh-Hant" }, q.hz), h("div", { class: "target-py" }, UI.pinyin(q.py, q.hz)), h("div", { class: "target-en" }, q.en),
          h("div", { class: "target-btns" }, UI.speakBtn(q), UI.speakBtn(q, { slow: true }))),
        h("p", { class: "sub center" }, "Try as many times as you like — your best attempt counts."),
        UI.recorder(q, { onResult: (r) => {
          if (r.error) return;
          best = Math.max(best, r.overall);
          next.classList.remove("hidden");
          next.onclick = () => { scores.push(best); i++; draw(); };
        } }),
        next);
    };
    draw();
  }

  const IMPL = { sayit, memory, listenpick, fill, scramble, dialogq, challenge };

  MC.modules.games = {
    title: "遊戲 Games",
    render(container, lesson) {
      const body = h("div");
      const menu = () => {
        body.innerHTML = "";
        body.append(h("div", { class: "game-grid" }, GAMES.filter((g) => !AVAIL[g.id] || AVAIL[g.id](lesson)).map((g) => {
          const best = MC.store.game(lesson.id, g.id);
          return h("button", { class: "game-tile", onclick: () => start(g) },
            h("div", { class: "gt-icon" }, g.icon), h("div", { class: "gt-title" }, g.title), h("div", { class: "gt-sub" }, g.sub),
            best != null ? UI.badge("best " + best + "%", "score") : null);
        })));
      };
      const start = (g) => { body.innerHTML = ""; const gb = frame(body, lesson, g, menu); IMPL[g.id](gb, lesson, () => start(g), menu); };
      menu();
      container.append(UI.section("遊戲與測驗 Games & quizzes", "Practise the lesson in different ways. Best scores are saved on this device.", body));
    }
  };
})(window);
