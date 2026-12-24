/* 對話 Interactive conversations: role-play with spoken or typed answers. */
(function (root) {
  const MC = root.MC, { h } = MC.util, UI = MC.ui;
  const norm = MC.util.normalizeHz;

  function matches(turn, text) {
    const t = norm(text);
    if (!t) return false;
    // patterns get the same character normalisation as the answer (not the punctuation stripping)
    return turn.accept.some((p) => new RegExp(p.replace(/台/g, "臺").replace(/妳/g, "你").replace(/她/g, "他")).test(t));
  }

  function bubble(who, side, content) {
    return h("div", { class: "bubble-row " + side }, h("div", { class: "avatar", lang: "zh-Hant" }, who), h("div", { class: "bubble" }, content));
  }

  function run(lesson, conv, container, back) {
    let ti = 0, correct = 0;
    const log = h("div", { class: "chat", "aria-live": "polite" });
    const panel = h("div", { class: "task-panel" });
    container.append(
      h("div", { class: "toolbar" }, h("button", { class: "btn ghost", onclick: back }, "← Scenarios"), h("b", null, conv.title)),
      h("p", { class: "sub" }, conv.intro),
      conv.card ? h("div", { class: "info-card" }, h("div", null, "📇 ", h("b", { lang: "zh-Hant" }, conv.card.name)), h("div", null, "🌏 ", conv.card.country), h("div", null, "🍵 ", conv.card.likes)) : null,
      log, panel);

    const scroll = () => log.lastChild && log.lastChild.scrollIntoView({ block: "nearest", behavior: "smooth" });

    async function partnerSays(turn) {
      const s = turn.say;
      log.appendChild(bubble(conv.partner, "left", [
        h("div", { class: "b-hz", lang: "zh-Hant" }, s.hz, " ", UI.speakBtn(s, { speaker: conv.partner, small: true }), UI.speakBtn(s, { speaker: conv.partner, slow: true, small: true })),
        h("div", { class: "b-py" }, UI.pinyin(s.py, s.hz)),
        MC.store.settings.showEnglish ? h("div", { class: "b-en" }, s.en) : null]));
      scroll();
      await MC.tts.play(s, { speaker: conv.partner });
    }

    function finish() {
      panel.innerHTML = "";
      MC.store.setGame(lesson.id, "conv-" + conv.id, Math.round((correct / conv.turns.length) * 100));
      panel.append(h("div", { class: "done" }, h("h3", null, `對話完成！Conversation complete`),
        h("p", null, `${correct} of ${conv.turns.length} answers correct on the first or second try.`),
        h("div", { class: "fc-buttons" }, h("button", { class: "btn", onclick: () => { container.innerHTML = ""; run(lesson, conv, container, back); } }, "↺ Practise again"),
          h("button", { class: "btn ghost", onclick: back }, "Other scenarios"))));
    }

    async function turnStep() {
      if (ti >= conv.turns.length) return finish();
      const turn = conv.turns[ti];
      panel.innerHTML = "";
      await partnerSays(turn);
      let tries = 0;
      const fb = h("div", { class: "turn-fb" });
      const example = h("div", { class: "example hidden" },
        "Example: ", h("b", { lang: "zh-Hant" }, turn.model.hz), " ", UI.pinyin(turn.model.py, turn.model.hz), " ", UI.speakBtn(turn.model, { small: true }));
      const cont = h("button", { class: "btn hidden", onclick: () => { ti++; turnStep(); } }, "Continue →");

      const accept = (text, rec) => {
        log.appendChild(bubble("我", "right", [h("div", { class: "b-hz", lang: "zh-Hant" }, text), rec ? h("audio", { controls: true, src: rec.url, class: "mini-audio" }) : null]));
        scroll();
      };

      const handle = (alternatives, rec) => {
        fb.innerHTML = "";
        tries++;
        const hit = alternatives.find((a) => matches(turn, a));
        const shown = hit || alternatives[0] || "";
        if (hit) {
          if (tries <= 2) correct++;
          accept(hit, rec);
          fb.append(h("div", { class: "q-fb ok" }, "✓ 很好！Good answer."));
          if (rec) {
            const sameAsModel = norm(hit) === norm(turn.model.hz);
            const r = MC.evaluator.evaluate({ hz: hit, py: sameAsModel ? turn.model.py : null, samples: rec.samples, sampleRate: rec.sampleRate, transcripts: rec.transcripts });
            if (!r.error) {
              r.recordingUrl = rec.url;
              const det = h("details", { class: "conv-report" }, h("summary", null, `Pronunciation ${r.overall}/100 — ${r.verdictText} (details)`), UI.report(r, { hz: hit, py: sameAsModel ? turn.model.py : "" }));
              fb.append(det);
              const tips = r.feedback.filter((f) => f.type === "tone" || f.type === "initial" || f.type === "final").slice(0, 2);
              if (tips.length) fb.append(h("ul", { class: "feedback" }, tips.map((t) => h("li", null, t.text))));
            }
          }
          cont.classList.remove("hidden");
          controls.classList.add("hidden");
          cont.focus();
        } else {
          fb.append(h("div", { class: "q-fb bad" }, shown ? ["I heard: ", h("b", { lang: "zh-Hant" }, shown), ". "] : "I didn't catch that. ",
            "That doesn't answer the question yet. ", turn.feedbackHint || ""));
          if (tries >= 2) { example.classList.remove("hidden"); cont.classList.remove("hidden"); cont.textContent = "Skip →"; }
        }
      };

      const typed = h("input", { type: "text", class: "type-input", placeholder: "或打字 Or type your answer in Chinese…", lang: "zh-Hant",
        onkeydown: (e) => { if (e.key === "Enter" && typed.value.trim()) { handle([typed.value.trim()], null); typed.value = ""; } } });
      const sendBtn = h("button", { class: "btn ghost", onclick: () => { if (typed.value.trim()) { handle([typed.value.trim()], null); typed.value = ""; } } }, "Send");
      const level = h("div", { class: "level" }, h("div", { class: "level-bar" }));
      let ctl = null;
      const speakBtn = h("button", { class: "btn rec-btn" }, "🎙 Speak your answer");
      speakBtn.addEventListener("click", async () => {
        if (ctl) { ctl.stop(); return; }
        if (!MC.mic.supported() || !MC.mic.secureContext()) { fb.textContent = "Microphone not available here — type your answer instead."; return; }
        MC.tts.stop();
        speakBtn.classList.add("recording"); speakBtn.textContent = "■ Stop";
        try {
          ctl = await MC.mic.start({ maxMs: 9000, onLevel: (v) => (level.firstChild.style.width = Math.round(v * 100) + "%") });
          const rec = await ctl.done;
          ctl = null;
          speakBtn.classList.remove("recording"); speakBtn.textContent = "🎙 Speak again";
          level.firstChild.style.width = "0%";
          if (!MC.mic.recognitionSupported() || rec.recognitionError === "network") {
            // cannot understand the words: judge pronunciation against the example answer
            fb.innerHTML = "";
            const r = MC.evaluator.evaluate({ hz: turn.model.hz, py: turn.model.py, samples: rec.samples, sampleRate: rec.sampleRate, transcripts: [] });
            fb.append(h("div", { class: "notice small" }, "Speech recognition is unavailable, so your words could not be checked — type your answer to check the content. Your tones were compared with the example answer:"));
            example.classList.remove("hidden");
            if (!r.error) { r.recordingUrl = rec.url; fb.append(UI.report(r, turn.model)); }
            return;
          }
          handle(rec.transcripts.map((t) => t.text), rec);
        } catch (err) {
          ctl = null; speakBtn.classList.remove("recording"); speakBtn.textContent = "🎙 Speak your answer";
          fb.textContent = "Microphone error: " + (err.message || err);
        }
      });

      const controls = h("div", { class: "controls" },
        h("div", { class: "rec-row" }, speakBtn, level),
        h("div", { class: "type-row" }, typed, sendBtn),
        h("div", { class: "help-row" },
          h("button", { class: "btn small ghost", onclick: () => example.classList.toggle("hidden") }, "💡 Show an example answer"),
          h("button", { class: "btn small ghost", onclick: () => MC.tts.play(turn.say, { speaker: conv.partner }) }, "🔁 Hear the question again")));
      panel.append(h("div", { class: "task" }, h("span", { class: "task-label" }, "Your turn: "), turn.task), controls, example, fb, cont);
    }

    turnStep();
  }

  MC.modules.conversation = {
    title: "對話 Conversation",
    render(container, lesson) {
      const body = h("div");
      const menu = () => {
        body.innerHTML = "";
        body.append(h("div", { class: "game-grid" }, lesson.conversations.map((c) => {
          const best = MC.store.game(lesson.id, "conv-" + c.id);
          return h("button", { class: "game-tile", onclick: () => { body.innerHTML = ""; run(lesson, c, body, menu); } },
            h("div", { class: "gt-title" }, "💬 " + c.title), h("div", { class: "gt-sub" }, c.intro), best != null ? UI.badge("best " + best + "%", "score") : null);
        })));
      };
      menu();
      container.append(UI.section("情境對話 Interactive conversations", "Listen to your partner, then answer by speaking (or typing). Your answer is checked for meaning, and your spoken answer gets pronunciation feedback.", body));
    }
  };
  MC.modules._matches = matches; // exposed for tests
})(window);
