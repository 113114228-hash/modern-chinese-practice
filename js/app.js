/* App shell: lesson loading, navigation (hash routes), settings, overview. */
(function (root) {
  const MC = root.MC, { h } = MC.util, UI = MC.ui;
  const SECTIONS = [
    ["overview", "🏠", "課程 Overview"],
    ["vocab", "📖", "生詞 Vocabulary"],
    ["listening", "🎧", "聽力 Listening"],
    ["speaking", "🎙", "發音 Pronounce"],
    ["live", "📞", "通話 Live talk"],
    ["conversation", "💬", "對話 Conversation"],
    ["games", "🎮", "遊戲 Games"],
    ["grammar", "📐", "語法 Grammar"]
  ];
  // which sections a lesson has content for (generated lessons may lack some, e.g. 第0課 has no grammar)
  const HAS = {
    live: (L) => (L.live || []).length > 0,
    conversation: (L) => (L.conversations || []).length > 0,
    grammar: (L) => (L.grammar || []).length > 0
  };
  const has = (L, k) => !L || !HAS[k] || HAS[k](L);
  const main = document.getElementById("main");
  const nav = document.getElementById("nav");
  const lessonSelect = document.getElementById("lesson-select");

  const loadScript = (src) => new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = src;
    s.onload = resolve;
    s.onerror = () => reject(new Error("Could not load " + src));
    document.head.appendChild(s);
  });

  async function loadLessonFile(entry) {
    if (!MC.lessons[entry.id]) {
      await loadScript(entry.file);
      if (!MC.lessons[entry.id]) throw new Error("Lesson file did not register " + entry.id);
      // native Taiwan Mandarin recordings (optional: falls back to the browser voice)
      await loadScript(entry.file.replace(/\.js$/, ".audio.js")).catch(() => {});
    }
    MC.currentLesson = MC.lessons[entry.id];
    return MC.currentLesson;
  }

  const allLessons = () => MC.catalog.books.flatMap((b) => b.lessons.map((l) => Object.assign({ book: b.book, bookTitle: b.title }, l)));

  function fillLessonSelect(current) {
    lessonSelect.innerHTML = "";
    MC.catalog.books.forEach((b) => {
      const g = h("optgroup", { label: b.title });
      b.lessons.forEach((l) => g.appendChild(h("option", { value: l.id, disabled: !l.file || null, selected: l.id === current || null }, `第${l.lesson}課 ${l.title}`)));
      lessonSelect.appendChild(g);
    });
  }
  lessonSelect.addEventListener("change", () => { location.hash = `#/${lessonSelect.value}/overview`; });

  function parseRoute() {
    const [, id, section] = (location.hash || "").split("/");
    const first = allLessons().find((l) => l.file);
    return { id: id || first.id, section: SECTIONS.some((s) => s[0] === section) ? section : "overview" };
  }

  async function route() {
    const { id, section } = parseRoute();
    const entry = allLessons().find((l) => l.id === id && l.file) || allLessons().find((l) => l.file);
    fillLessonSelect(entry.id);
    nav.innerHTML = "";
    const known = MC.lessons[entry.id];
    SECTIONS.filter(([k]) => has(known, k)).forEach(([k, icon, label]) => nav.appendChild(h("a", { href: `#/${entry.id}/${k}`, class: k === section ? "active" : "", "aria-current": k === section ? "page" : null },
      h("span", { class: "nav-icon", "aria-hidden": "true" }, icon), h("span", { class: "nav-label" }, label.split(" ")[0], h("span", { class: "nav-en" }, " " + label.split(" ").slice(1).join(" "))))));
    main.innerHTML = "";
    MC.tts.stop();
    let lesson;
    try { lesson = await loadLessonFile(entry); }
    catch (e) { main.append(h("div", { class: "notice warn" }, e.message)); return; }
    document.title = `${lesson.title} · 時代華語 Interactive`;
    if (!known) [...nav.querySelectorAll("a")].forEach((a) => { const k = a.getAttribute("href").split("/")[2]; if (!has(lesson, k)) a.remove(); });
    if (!has(lesson, section)) { main.append(h("div", { class: "notice" }, "This lesson has no content for this section. ", h("a", { href: `#/${lesson.id}/overview` }, "Back to the overview"))); return; }
    if (section === "overview") overview(lesson);
    else MC.modules[section].render(main, lesson);
    main.focus({ preventScroll: true });
    root.scrollTo({ top: 0 });
  }

  function overview(lesson) {
    const learned = lesson.vocabulary.filter((v) => MC.store.isLearned(lesson.id, v.id)).length;
    const pct = Math.round((learned / lesson.vocabulary.length) * 100);
    main.append(
      h("section", { class: "hero" },
        h("div", { class: "hero-kicker" }, `第${lesson.book}冊 Book ${lesson.book} · 第${lesson.lesson}課 Lesson ${lesson.lesson}`),
        h("h1", { lang: "zh-Hant" }, lesson.title, " ", UI.speakBtn({ hz: lesson.title })),
        h("div", { class: "hero-py" }, UI.pinyin(lesson.titlePinyin, lesson.title), " · ", lesson.titleEn),
        h("div", { class: "progress" }, h("div", { class: "meter" }, h("div", { style: { width: pct + "%" } })), h("span", null, `${learned}/${lesson.vocabulary.length} words learned`))),
      h("div", { class: "section-grid" }, SECTIONS.slice(1).filter(([k]) => has(lesson, k)).map(([k, icon, label]) => {
        const desc = {
          vocab: `${lesson.vocabulary.length} words with audio, examples and flashcards`,
          listening: lesson.dialogues.length ? `${lesson.dialogues.length} dialogues + 4 listening quizzes` : "4 listening quizzes: tones, words, meanings",
          speaking: "Record yourself; feedback on 聲母, 韻母 and 聲調",
          live: `Talk face-to-face with ${[...new Set((lesson.live || []).map((x) => x.partner))].join(" or ") || "a classmate"} — hands-free, they answer you`,
          conversation: `${lesson.conversations.length} role-play conversations (speak or type)`,
          games: "7 games: matching, fill-in, sentence building, speaking challenge…",
          grammar: `${lesson.grammar.length} grammar points with examples`
        }[k];
        return h("a", { class: "section-tile", href: `#/${lesson.id}/${k}` }, h("div", { class: "st-icon" }, icon), h("div", { class: "st-title" }, label), h("div", { class: "st-sub" }, desc));
      })),
      UI.section("人物 Characters", null, h("div", { class: "people" }, lesson.characters.map((c) => h("div", { class: "person" },
        h("div", { class: "p-name", lang: "zh-Hant" }, c.name, " ", UI.speakBtn({ hz: c.name }, { small: true })), h("div", { class: "p-py" }, UI.pinyin(c.pinyin, c.name)), h("div", { class: "sub" }, c.note))))),
      (lesson.discussion || []).length ? UI.section("課文討論 Discussion questions", "From the textbook slides. Try answering them aloud after studying the lesson.",
        h("ol", { class: "discussion" }, lesson.discussion.map((q) => h("li", null, h("span", { lang: "zh-Hant" }, q.hz), " ", UI.speakBtn(q, { small: true }), h("div", { class: "sub" }, UI.pinyin(q.py, q.hz), q.en ? " — " + q.en : ""))))) : null,
      h("p", { class: "sub small source" }, lesson.source || `Content source: 時代華語 Modern Chinese Book ${lesson.book} Lesson ${lesson.lesson} teaching slides (Chinese Language Center, Tamkang University). Items marked "practice" were written for this platform with the lesson's vocabulary.`));
  }

  /* ---------- settings ---------- */
  function openSettings() {
    const S = MC.store.settings;
    const voiceSel = h("select", { class: "select", onchange: (e) => { S.voiceName = e.target.value || null; MC.tts.settings.voiceName = S.voiceName; MC.store.saveSettings(); } },
      h("option", { value: "" }, "Automatic (best Taiwan Mandarin voice)"),
      MC.tts.voices.map((v) => h("option", { value: v.name, selected: v.name === S.voiceName || null }, `${v.name} (${v.lang})`)));
    const rate = h("input", { type: "range", min: 0.5, max: 1.3, step: 0.05, value: S.rate, oninput: (e) => { S.rate = +e.target.value; MC.tts.settings.rate = S.rate; rateVal.textContent = S.rate.toFixed(2) + "×"; MC.store.saveSettings(); } });
    const rateVal = h("span", null, (+S.rate).toFixed(2) + "×");
    const chk = (key, label) => h("label", { class: "toggle" }, h("input", { type: "checkbox", checked: S[key] || null, onchange: (e) => { S[key] = e.target.checked; MC.store.saveSettings(); route(); } }), " " + label);
    const prof = MC.store.profile;
    const dlg = h("dialog", { class: "settings" },
      h("form", { method: "dialog" },
        h("h2", null, "⚙ Settings"),
        chk("showPinyin", "Show pinyin"), chk("showEnglish", "Show English translations"),
        h("label", { class: "field" }, "Voice ", voiceSel),
        !MC.tts.voices.length ? h("p", { class: "notice warn small" }, "No Mandarin voice found in this browser. Install a Chinese (Taiwan) voice in your operating system's speech settings, or use Microsoft Edge (free online Taiwan voices).") : null,
        h("label", { class: "field" }, "Speech speed ", rate, rateVal),
        h("button", { type: "button", class: "btn ghost small", onclick: () => MC.tts.speak("你好，我是小林友美。") }, "🔊 Test voice"),
        h("hr"),
        h("p", { class: "small" }, "Voice profile (used to judge high vs. low tones): ", prof ? `${Math.round(prof.median)} Hz from ${prof.n} recordings` : "not yet measured — record a few sentences first."),
        h("div", { class: "fc-buttons" },
          h("button", { type: "button", class: "btn ghost small", onclick: () => { MC.store.resetProfile(); UI.toast("Voice profile reset"); dlg.close(); } }, "Reset voice profile"),
          h("button", { type: "button", class: "btn ghost small danger", onclick: () => { if (confirm("Delete all saved progress on this device?")) MC.store.resetAll(); } }, "Reset all progress")),
        h("div", { class: "fc-buttons" }, h("button", { class: "btn" }, "Close"))));
    dlg.addEventListener("close", () => dlg.remove());
    document.body.appendChild(dlg);
    dlg.showModal();
  }
  document.getElementById("settings-btn").addEventListener("click", async () => { await MC.tts.ready; openSettings(); });

  // apply saved settings
  MC.tts.settings.rate = MC.store.settings.rate;
  MC.tts.settings.voiceName = MC.store.settings.voiceName;
  if (MC.store.profile) MC.pitch.setProfile(MC.store.profile);

  root.addEventListener("hashchange", route);
  MC.tts.ready.then(() => { /* voices loaded */ });
  route();
})(window);
