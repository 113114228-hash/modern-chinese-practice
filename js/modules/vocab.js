/* 生詞 Vocabulary: word cards, flashcards, practice. */
(function (root) {
  const MC = root.MC, { h } = MC.util, UI = MC.ui;
  const POS = { N: "noun", V: "verb", Vs: "state verb", Vst: "transitive state verb", Adv: "adverb", Det: "determiner", Ptc: "particle", Phrase: "phrase", Name: "name" };

  function wordCard(lesson, v) {
    const learned = MC.store.isLearned(lesson.id, v.id);
    const practice = h("div", { class: "practice-slot" });
    const card = h("article", { class: "word-card" + (learned ? " learned" : "") },
      h("div", { class: "wc-top" },
        h("div", { class: "wc-hz", lang: "zh-Hant" }, v.hz, v.alt && /[\u3400-\u9fff]/.test(v.alt) ? h("small", null, " / " + v.alt) : null),
        h("div", { class: "wc-actions" }, UI.speakBtn(v), UI.speakBtn(v, { slow: true }))),
      h("div", { class: "wc-py" }, UI.pinyin(v.py, v.hz), v.alt && /^[a-zāáǎàēéěèīíǐìōóǒòūúǔù]/i.test(v.alt) ? h("small", null, " / " + v.alt) : null),
      h("div", { class: "wc-en" }, h("span", { class: "pos", title: POS[v.pos] || v.pos }, v.pos), " ", v.en),
      v.ex ? h("div", { class: "wc-ex" },
        h("div", { class: "ex-hz", lang: "zh-Hant" }, v.ex.hz, " ", UI.speakBtn(v.ex, { small: true }), UI.srcBadge(v.ex.src)),
        h("div", { class: "ex-py" }, UI.pinyin(v.ex.py, v.ex.hz)),
        MC.store.settings.showEnglish ? h("div", { class: "ex-en" }, v.ex.en) : null) : null,
      h("div", { class: "wc-foot" },
        h("button", { class: "btn small ghost", onclick: () => {
          practice.innerHTML = "";
          if (practice.dataset.open) { delete practice.dataset.open; return; }
          practice.dataset.open = "1";
          practice.appendChild(UI.recorder(v, { compact: true, onResult: (r) => !r.error && MC.store.setBest(lesson.id, "w:" + v.id, r.overall) }));
        } }, "🎙 Practise"),
        h("label", { class: "learned-toggle" },
          h("input", { type: "checkbox", checked: learned || null, onchange: (e) => { MC.store.setLearned(lesson.id, v.id, e.target.checked); card.classList.toggle("learned", e.target.checked); } }),
          " learned"),
        MC.store.best(lesson.id, "w:" + v.id) != null ? UI.badge("best " + MC.store.best(lesson.id, "w:" + v.id), "score") : null),
      practice);
    return card;
  }

  function listView(lesson, container) {
    let part = 0, query = "";
    const grid = h("div", { class: "word-grid" });
    const draw = () => {
      grid.innerHTML = "";
      const q = query.trim().toLowerCase();
      const strip = (s) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
      lesson.vocabulary
        .filter((v) => !part || v.part === part)
        .filter((v) => !q || v.hz.includes(q) || strip(v.py).includes(strip(q)) || v.en.toLowerCase().includes(q))
        .forEach((v) => grid.appendChild(wordCard(lesson, v)));
      if (!grid.children.length) grid.appendChild(h("p", { class: "sub" }, "No words match."));
    };
    const parts = [...new Set(lesson.vocabulary.map((v) => v.part))];
    const seg = h("div", { class: "segmented" },
      [0, ...parts].map((p) => h("button", { class: p === part ? "active" : "", onclick: (e) => {
        part = p; seg.querySelectorAll("button").forEach((b) => b.classList.remove("active")); e.target.classList.add("active"); draw();
      } }, p ? "Part " + p : "All")));
    const search = h("input", { type: "search", placeholder: "Search 字 / pinyin / English", class: "search", oninput: (e) => { query = e.target.value; draw(); } });
    const learnedCount = lesson.vocabulary.filter((v) => MC.store.isLearned(lesson.id, v.id)).length;
    container.append(h("div", { class: "toolbar" }, seg, search, UI.badge(`${learnedCount}/${lesson.vocabulary.length} learned`)), grid);
    draw();
  }

  function flashcards(lesson, container) {
    let deck = MC.util.shuffle(lesson.vocabulary), i = 0, again = [];
    const stage = h("div", { class: "flash-stage" });
    const draw = () => {
      stage.innerHTML = "";
      if (i >= deck.length) {
        if (again.length) { deck = MC.util.shuffle(again); again = []; i = 0; }
        else {
          stage.append(h("div", { class: "done" }, h("h3", null, "🎉 Deck complete!"), h("button", { class: "btn", onclick: () => { deck = MC.util.shuffle(lesson.vocabulary); i = 0; draw(); } }, "Start again")));
          return;
        }
      }
      const v = deck[i];
      const card = h("div", { class: "flashcard", tabindex: 0, role: "button", "aria-label": "Flip card" },
        h("div", { class: "fc-inner" },
          h("div", { class: "fc-front" }, h("div", { class: "fc-hz", lang: "zh-Hant" }, v.hz), h("div", { class: "sub" }, "tap to flip")),
          h("div", { class: "fc-back" }, h("div", { class: "fc-hz small", lang: "zh-Hant" }, v.hz), h("div", { class: "fc-py" }, UI.pinyin(v.py, v.hz)), h("div", { class: "fc-en" }, v.en),
            v.ex ? h("div", { class: "fc-ex", lang: "zh-Hant" }, v.ex.hz) : null)));
      const flip = () => { card.classList.toggle("flipped"); if (card.classList.contains("flipped")) MC.tts.play(v); };
      card.addEventListener("click", flip);
      card.addEventListener("keydown", (e) => { if (e.key === " " || e.key === "Enter") { e.preventDefault(); flip(); } });
      stage.append(
        h("div", { class: "fc-progress" }, `${i + 1} / ${deck.length}` + (again.length ? ` · ${again.length} to review` : "")),
        card,
        h("div", { class: "fc-buttons" },
          UI.speakBtn(v),
          h("button", { class: "btn ghost", onclick: () => { again.push(v); i++; draw(); } }, "↺ Again"),
          h("button", { class: "btn", onclick: () => { MC.store.setLearned(lesson.id, v.id, true); i++; draw(); } }, "✓ I know it")));
    };
    container.append(h("p", { class: "sub" }, "Look at the character, say it aloud, then flip to check. Cards marked \"Again\" come back at the end."), stage);
    draw();
  }

  MC.modules = MC.modules || {};
  MC.modules.vocab = {
    title: "生詞 Vocabulary",
    render(container, lesson) {
      let mode = "list";
      const body = h("div");
      const tabs = h("div", { class: "segmented" },
        h("button", { class: "active", onclick: (e) => set("list", e) }, "📋 Word list"),
        h("button", { onclick: (e) => set("flash", e) }, "🃏 Flashcards"));
      function set(m, e) {
        mode = m; tabs.querySelectorAll("button").forEach((b) => b.classList.remove("active")); e.target.classList.add("active");
        body.innerHTML = ""; (mode === "list" ? listView : flashcards)(lesson, body);
      }
      container.append(UI.section("生詞 Vocabulary", `${lesson.vocabulary.length} words in ${lesson.title} ${lesson.titlePinyin}. Tap 🔊 to hear, 🐢 for slow, 🎙 to check your pronunciation.`, tabs, body));
      listView(lesson, body);
    }
  };
})(window);
