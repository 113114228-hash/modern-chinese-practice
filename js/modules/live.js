/*
 * 通話 Live talk — a hands-free, face-to-face conversation.
 * The partner (talking photo face + native Taiwan voice) speaks; the
 * microphone opens automatically; the learner answers out loud; the partner
 * reacts to what was actually said and goes on. Pronunciation of every
 * answer is evaluated in the background and summarised at the end.
 */
(function (root) {
  const MC = root.MC, { h } = MC.util, UI = MC.ui;
  const norm = MC.util.normalizeHz;
  const rx = (p) => new RegExp(p.replace(/台/g, "臺").replace(/妳/g, "你").replace(/她/g, "他"));

  function faceOf(lesson, name) {
    const c = lesson.characters.find((x) => x.short === name || x.name === name);
    return c ? c.face : "youmei";
  }

  function pinyinOf(hz) {
    const s = MC.pinyin.hanziToSyllables(hz);
    if (s.some((x) => x.unknown)) return "";
    return s.map((x) => MC.pinyin.markTone(x.syl, x.tone)).join(" ");
  }

  /* Repeat the learner's answer back, as people do in conversation:
     「我八點下課。」 → 「喔，你八點下課。」 Only short, clean answers are echoed;
     otherwise a friendly acknowledgement is used. */
  const ACKS = [
    { hz: "好，我知道了。", py: "Hǎo, wǒ zhīdào le.", en: "OK, got it." },
    { hz: "喔，這樣啊。", py: "Ò, zhèyàng a.", en: "Oh, I see." },
    { hz: "真的嗎？很好！", py: "Zhēnde ma? Hěn hǎo!", en: "Really? Great!" }];
  let ackI = 0;
  function echoReply(answer) {
    let s = (answer || "").replace(/[\s。！？!?,.，]+$/g, "").trim();
    const ok = /^[\u3400-\u9fff，、]{2,14}$/.test(s) && /^(我|我們|我的)/.test(s);
    if (!ok) return ACKS[ackI++ % ACKS.length];
    s = s.replace(/^我們/, "你們").replace(/^我的/, "你的").replace(/^我/, "你").replace(/，我/g, "，你");
    const py = pinyinOf(s);
    return { hz: "喔，" + s + "。", py: py ? "Ò, " + py + "." : "", en: "Oh — " + s + "." };
  }

  /* Pick the branch that matches a recogniser alternative and build the reply.
     Pass 1 only accepts slot answers found in the known lists (countries,
     drinks, foods) so a better 2nd/3rd recogniser guess wins over a garbled
     1st one; pass 2 also accepts free text captured from the answer. */
  function understand(lesson, step, alternatives) {
    for (const strict of [true, false]) {
      for (const b of step.branches) {
        for (const alt of alternatives) {
          const t = norm(alt);
          if (!t || !rx(b.when).test(t)) continue;
          let reply = b.reply ? Object.assign({}, b.reply) : null;
          if (b.echo) reply = echoReply(alt);
          if (reply && reply.hz.includes("{X}")) {
            let val = null;
            const list = (lesson.slots[b.slot] || []).slice().sort((x, y) => y[0].length - x[0].length);
            const hit = list.find(([hz]) => t.includes(norm(hz)));
            if (hit) val = { hz: hit[0], py: hit[1] };
            else if (strict) continue;
            else if (b.capture) {
              const m = t.match(rx(b.capture));
              if (m && m[1] && m[1].length <= 6) val = { hz: m[1], py: pinyinOf(m[1]) };
            }
            if (val) reply = { hz: reply.hz.replace("{X}", val.hz), py: val.py ? reply.py.replace("{X}", val.py) : "", en: reply.en.replace("{X}", val.hz) };
            else reply = null;
          }
          return { answer: alt, reply };
        }
      }
    }
    return null;
  }

  function run(lesson, sc, container, back) {
    const partner = sc.partner;
    const S = MC.store.settings;
    let ended = false, stepIndex = 0, misses = 0, ctl = null, camStream = null;
    const log = [];
    const show = { hz: true, py: S.showPinyin, en: S.showEnglish };

    const avatar = MC.avatar.create(faceOf(lesson, partner));
    const nameTag = h("div", { class: "call-name" }, h("span", { class: "live-dot" }), " ", h("b", { lang: "zh-Hant" }, partner), " · ", h("span", { class: "call-timer" }, "00:00"));
    const subHz = h("div", { class: "sub-hz", lang: "zh-Hant" }), subPy = h("div", { class: "sub-py" }), subEn = h("div", { class: "sub-en" });
    const subtitle = h("div", { class: "subtitle" }, subHz, subPy, subEn);
    const youSaid = h("div", { class: "you-said hidden" });
    const hintBox = h("div", { class: "call-hint hidden" });
    const taskBox = h("div", { class: "call-task" });
    const selfLevel = h("div", { class: "self-level" });
    const selfVideo = h("video", { class: "self-video hidden", autoplay: true, muted: true, playsinline: true });
    const selfView = h("div", { class: "self-view" }, selfVideo, selfLevel, h("div", { class: "self-label" }, "你 You"));
    const card = sc.card ? h("div", { class: "photo-card" }, h("img", { src: MC.avatar.src(sc.card.face, "closed"), alt: sc.card.name }), h("div", { lang: "zh-Hant" }, h("b", null, sc.card.name)), h("div", null, sc.card.country)) : null;
    const typed = h("input", { class: "call-type hidden", type: "text", lang: "zh-Hant", placeholder: "打字回答 Type your answer and press Enter" });

    const toggles = h("div", { class: "sub-toggles" });
    [["hz", "字"], ["py", "拼音"], ["en", "EN"]].forEach(([k, label]) => {
      const b = h("button", { class: "pill" + (show[k] ? " on" : ""), "aria-pressed": String(show[k]), onclick: () => { show[k] = !show[k]; b.classList.toggle("on", show[k]); b.setAttribute("aria-pressed", String(show[k])); applyShow(); } }, label);
      toggles.appendChild(b);
    });
    const applyShow = () => { subHz.classList.toggle("hidden", !show.hz); subPy.classList.toggle("hidden", !show.py); subEn.classList.toggle("hidden", !show.en); };
    applyShow();

    const micBtn = h("button", { class: "call-btn", title: "Talk now / stop listening", "aria-label": "Microphone" }, "🎤");
    const hintBtn = h("button", { class: "call-btn", title: "Show a hint", "aria-label": "Hint" }, "💡");
    const repeatBtn = h("button", { class: "call-btn", title: "Say it again (slowly)", "aria-label": "Repeat slowly" }, "🔁");
    const skipBtn = h("button", { class: "call-btn", title: "Skip this question", "aria-label": "Skip" }, "⏭");
    const camBtn = h("button", { class: "call-btn", title: "Show my camera (stays on this device)", "aria-label": "Camera" }, "📷");
    const endBtn = h("button", { class: "call-btn end", title: "End call", "aria-label": "End call" }, "✆");

    const screen = h("div", { class: "call" },
      h("div", { class: "call-top" }, nameTag, toggles),
      h("div", { class: "call-stage" }, avatar.el, card, selfView),
      subtitle, taskBox, youSaid, hintBox, typed,
      h("div", { class: "call-controls" }, micBtn, repeatBtn, hintBtn, skipBtn, camBtn, endBtn));
    container.append(h("div", { class: "toolbar" }, h("button", { class: "btn ghost", onclick: () => { hangUp(); back(); } }, "← Back"), h("b", null, sc.title)), screen);

    // timer
    const t0 = Date.now();
    const timer = setInterval(() => {
      const s = Math.floor((Date.now() - t0) / 1000);
      nameTag.querySelector(".call-timer").textContent = `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
    }, 1000);

    const setSubtitle = (line) => {
      subHz.textContent = line.hz;
      subPy.innerHTML = ""; if (line.py) subPy.appendChild(UI.pinyin(line.py, line.hz));
      subEn.textContent = line.en || "";
    };

    async function say(line, slow) {
      if (ended) return;
      setSubtitle(line);
      avatar.setState("speaking");
      await MC.tts.play(line, { speaker: partner, slow });
      if (!ended) avatar.setState("idle");
      await MC.util.sleep(250);
    }

    function showHint(step) {
      hintBox.classList.remove("hidden");
      hintBox.innerHTML = "";
      hintBox.append("💡 Try: ", h("b", { lang: "zh-Hant" }, step.hint.hz), " ", UI.pinyin(step.hint.py, step.hint.hz), " ", UI.speakBtn(step.hint, { small: true }));
    }

    function listen() {
      return new Promise(async (resolve) => {
        if (ended) return resolve(null);
        if (!MC.mic.supported() || !MC.mic.secureContext() || !MC.mic.recognitionSupported()) {
          // no speech recognition: type instead
          typed.classList.remove("hidden");
          taskBox.append(h("div", { class: "small" }, "(Voice recognition is not available in this browser — type your answer. Chrome or Edge recommended.)"));
          typed.focus();
          pendingResolve = resolve;
          typed.onkeydown = (e) => { if (e.key === "Enter" && typed.value.trim()) { const v = typed.value.trim(); typed.value = ""; resolve({ transcripts: [{ text: v }], typed: true }); } };
          return;
        }
        avatar.setState("listening");
        micBtn.classList.add("live");
        try {
          ctl = await MC.mic.start({ silenceMs: 1200, noSpeechMs: 8000, maxMs: 12000, onLevel: (v) => (selfLevel.style.transform = `scale(${1 + v * 0.8})`) });
          const rec = await ctl.done;
          ctl = null;
          micBtn.classList.remove("live");
          selfLevel.style.transform = "scale(1)";
          if (!ended) avatar.setState("thinking");
          resolve(rec);
        } catch (e) {
          ctl = null; micBtn.classList.remove("live");
          taskBox.append(h("div", { class: "notice warn small" }, "Microphone error: " + (e.message || e) + " — allow the microphone and press 🎤."));
          resolve(null);
        }
      });
    }

    let skipFlag = false, forceRepeat = false, pendingResolve = null, tapResolve = null;
    const waitForTap = () => new Promise((r) => { tapResolve = r; micBtn.classList.add("attention"); });
    micBtn.onclick = () => {
      if (tapResolve) { const r = tapResolve; tapResolve = null; micBtn.classList.remove("attention"); r(); return; }
      if (ctl) ctl.stop();
    };
    hintBtn.onclick = () => showHint(sc.steps[Math.min(stepIndex, sc.steps.length - 1)]);
    repeatBtn.onclick = () => { forceRepeat = true; if (ctl) ctl.stop(); else MC.tts.play(sc.steps[stepIndex].ask, { speaker: partner, slow: true }); };
    skipBtn.onclick = () => {
      skipFlag = true;
      if (ctl) ctl.stop();
      if (pendingResolve) { const r = pendingResolve; pendingResolve = null; r(null); }
      if (tapResolve) { const r = tapResolve; tapResolve = null; micBtn.classList.remove("attention"); r(); }
    };
    camBtn.onclick = async () => {
      if (camStream) { camStream.getTracks().forEach((t) => t.stop()); camStream = null; selfVideo.classList.add("hidden"); camBtn.classList.remove("on"); return; }
      try {
        camStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: 320, height: 240 } });
        selfVideo.srcObject = camStream; selfVideo.classList.remove("hidden"); camBtn.classList.add("on");
      } catch (e) { UI.toast("Camera not available"); }
    };
    endBtn.onclick = () => { hangUp(); summary(); };

    function hangUp() {
      if (ended) return;
      ended = true;
      clearInterval(timer);
      MC.tts.stop();
      if (ctl) { try { ctl.stop(); } catch (e) { /* ignore */ } }
      if (camStream) camStream.getTracks().forEach((t) => t.stop());
      avatar.destroy();
    }

    function showYouSaid(entry) {
      youSaid.classList.remove("hidden");
      youSaid.innerHTML = "";
      const chip = h("span", { class: "score-chip pending" }, "…");
      entry.chip = chip;
      youSaid.append(h("span", { class: "you-label" }, "你說 "), h("b", { lang: "zh-Hant" }, entry.text || "—"), " ", entry.ok ? h("span", { class: "ok" }, "✓") : h("span", { class: "bad" }, "?"), " ", chip);
    }

    function scoreInBackground(entry, rec, target) {
      if (!rec || !rec.samples) { entry.chip.textContent = "typed"; entry.chip.classList.remove("pending"); return; }
      UI.evaluateRecording(target, rec).then((r) => {
        entry.result = r;
        entry.chip.classList.remove("pending");
        if (r.error) { entry.chip.textContent = "no audio"; return; }
        entry.chip.textContent = "發音 " + r.overall;
        entry.chip.classList.add("v-" + r.verdict);
      });
    }

    async function conversation() {
      while (!ended && stepIndex < sc.steps.length) {
        const step = sc.steps[stepIndex];
        misses = 0; skipFlag = false;
        hintBox.classList.add("hidden");
        taskBox.innerHTML = ""; taskBox.append(h("span", { class: "task-label" }, "Your turn: "), step.task);
        await say(step.ask);
        let done = false;
        while (!done && !ended) {
          if (skipFlag) { log.push({ step, text: null, ok: false, skipped: true }); break; }
          const rec = await listen();
          if (ended) return;
          if (skipFlag) { log.push({ step, text: null, ok: false, skipped: true }); done = true; break; }
          if (forceRepeat) { forceRepeat = false; await say(step.ask, true); continue; }
          const alts = rec && rec.transcripts ? rec.transcripts.map((t) => t.text).filter(Boolean) : [];
          const got = alts.length ? understand(lesson, step, alts) : null;
          if (got) {
            const entry = { step, text: got.answer, ok: true, tries: misses + 1 };
            log.push(entry);
            showYouSaid(entry);
            const sameAsHint = norm(got.answer) === norm(step.hint.hz);
            scoreInBackground(entry, rec && rec.samples ? rec : null, { hz: got.answer, py: sameAsHint ? step.hint.py : "" });
            await MC.util.sleep(350);
            if (got.reply) await say(got.reply);
            done = true;
          } else {
            misses++;
            if (alts.length) {
              const entry = { step, text: alts[0], ok: false };
              showYouSaid(entry); entry.chip.textContent = ""; entry.chip.classList.remove("pending");
            }
            if (misses >= 1) showHint(step);
            if (misses >= 3) {
              avatar.setState("idle");
              taskBox.innerHTML = ""; taskBox.append(h("span", { class: "task-label" }, "Take your time. "), "Listen to the hint, then press 🎤 when you're ready (or ⏭ to skip).");
              await waitForTap();
              if (skipFlag) continue;
              misses = 1;
              continue;
            }
            // the partner asks again, slower the second time
            await say(step.ask, misses >= 2);
          }
        }
        stepIndex++;
      }
      if (!ended) { await MC.util.sleep(600); hangUp(); summary(); }
    }

    function summary() {
      const answered = log.filter((e) => e.ok);
      const scored = answered.filter((e) => e.result && !e.result.error);
      const avg = scored.length ? Math.round(scored.reduce((s, e) => s + e.result.overall, 0) / scored.length) : null;
      const firstTry = answered.filter((e) => e.tries === 1).length;
      MC.store.setGame(lesson.id, sc.id, Math.round((answered.length / sc.steps.length) * 100));
      container.innerHTML = "";
      container.append(UI.section("通話結束 Call summary", null,
        h("div", { class: "summary-head" },
          h("img", { class: "summary-face", src: MC.avatar.src(faceOf(lesson, partner), "closed"), alt: partner }),
          h("div", null,
            h("div", { class: "verdict" }, `${answered.length} / ${sc.steps.length} answers understood`, firstTry ? ` (${firstTry} on the first try)` : ""),
            avg != null ? h("div", null, "Average pronunciation: ", h("b", null, avg + "/100")) : h("div", { class: "sub" }, "Pronunciation is scored for spoken answers."))),
        h("ol", { class: "summary-list" }, sc.steps.map((st) => {
          const e = log.filter((x) => x.step === st).pop();
          const det = e && e.result && !e.result.error ? h("details", null, h("summary", null, `Pronunciation ${e.result.overall}/100 — details`), UI.report(e.result, { hz: e.text, py: "" })) : null;
          return h("li", null,
            h("div", { lang: "zh-Hant" }, h("span", { class: "sub" }, partner + "："), st.ask.hz),
            h("div", { lang: "zh-Hant" }, h("span", { class: "sub" }, "你："), e && e.text ? e.text : h("i", { class: "sub" }, e && e.skipped ? "skipped" : "—"), " ", e && e.ok ? h("span", { class: "ok" }, "✓") : null),
            !e || !e.ok ? h("div", { class: "small" }, "Example: ", h("b", { lang: "zh-Hant" }, st.hint.hz), " ", UI.pinyin(st.hint.py, st.hint.hz), " ", UI.speakBtn(st.hint, { small: true })) : null,
            det);
        })),
        h("div", { class: "fc-buttons" },
          h("button", { class: "btn", onclick: () => { container.innerHTML = ""; run(lesson, sc, container, back); } }, "📞 Call again"),
          h("button", { class: "btn ghost", onclick: back }, "Other partners"))));
    }

    // start: wait for the face photos briefly so the call opens with a face
    taskBox.textContent = "Connecting…";
    Promise.race([MC.avatar.photosOk(faceOf(lesson, partner)), MC.util.sleep(1500)]).then(() => conversation());
    container._hangUp = hangUp;
  }

  MC.modules.live = {
    title: "通話 Live talk",
    render(container, lesson) {
      const body = h("div");
      const menu = () => {
        if (body._hangUp) body._hangUp();
        body.innerHTML = "";
        body.append(h("div", { class: "partner-grid" }, (lesson.live || []).map((sc) => {
          const face = faceOf(lesson, sc.partner);
          const best = MC.store.game(lesson.id, sc.id);
          return h("button", { class: "partner-tile", onclick: () => { body.innerHTML = ""; MC.tts.stop(); run(lesson, sc, body, menu); } },
            h("img", { src: MC.avatar.src(face, "closed"), alt: sc.partner, onerror: (e) => e.target.remove() }),
            h("div", { class: "pt-body" }, h("div", { class: "gt-title" }, "📞 " + sc.title), h("div", { class: "gt-sub" }, sc.intro),
              best != null ? UI.badge("best " + best + "%", "score") : null, h("span", { class: "btn small" }, "Start call")));
        })));
      };
      menu();
      // dev/test: ?autocall=<scenario id> opens that call directly
      const auto = new URLSearchParams(location.search).get("autocall");
      const autoSc = auto && (lesson.live || []).find((sc) => sc.id === auto);
      if (autoSc) { body.innerHTML = ""; run(lesson, autoSc, body, menu); }
      container.append(UI.section("通話 Live talk", "A face-to-face conversation with a native Taiwan Mandarin speaker. Just talk — the microphone turns on by itself after your partner speaks. Use headphones for the best result.", body));
      // stop the call if the user navigates away
      const stopOnLeave = () => { if (body._hangUp) body._hangUp(); root.removeEventListener("hashchange", stopOnLeave); };
      root.addEventListener("hashchange", stopOnLeave);
    }
  };
  MC.modules._understand = understand; // for tests
})(window);
