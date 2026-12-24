/* 語法 Grammar notes. */
(function (root) {
  const MC = root.MC, { h } = MC.util, UI = MC.ui;
  MC.modules.grammar = {
    title: "語法 Grammar",
    render(container, lesson) {
      container.append(UI.section("語法 Grammar", "The grammar points of this lesson, with patterns and examples you can listen to.",
        lesson.grammar.map((g, n) => h("article", { class: "grammar" },
          h("h3", null, `${n + 1}. ${g.title}`, " ", UI.badge("Part " + g.part, "muted")),
          (g.pattern || []).length ? h("div", { class: "pattern" }, g.pattern.map((p) => h("span", { class: "slot", lang: "zh-Hant" }, p)),
            g.sample ? h("span", { class: "sub", lang: "zh-Hant" }, " → " + g.sample) : null) : null,
          g.explain ? h("p", null, g.explain) : null,
          g.warning ? h("p", { class: "warning", lang: "zh-Hant" }, g.warning) : null,
          h("ul", { class: "examples" }, g.examples.map((e) => h("li", null,
            h("div", { lang: "zh-Hant", class: "ex-hz" }, e.sp ? h("b", { class: "sub" }, e.sp + "： ") : null, e.hz, " ", UI.speakBtn(e, { small: true })),
            h("div", { class: "ex-py" }, UI.pinyin(e.py, e.hz)),
            MC.store.settings.showEnglish ? h("div", { class: "ex-en" }, e.en) : null)))))));
    }
  };
})(window);
