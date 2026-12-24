/*
 * Pronunciation evaluator.
 *
 * Inputs
 *   - the target text (characters + pinyin from the lesson)
 *   - what the speech recogniser heard (characters → pinyin)  → 聲母 / 韻母
 *   - the learner's own recording (pitch contour)             → 聲調
 *
 * Tones are judged from the audio itself, not from the recognised words,
 * because recognisers "autocorrect" toward real words and hide tone errors.
 */
(function (root) {
  const MC = (root.MC = root.MC || {});

  const TONE_NAMES = ["", "1st tone (high, level ˉ)", "2nd tone (rising ˊ)", "3rd tone (low, dipping ˇ)", "4th tone (falling ˋ)", "neutral tone"];
  const TONE_SHORT = ["", "T1 ˉ", "T2 ˊ", "T3 ˇ", "T4 ˋ", "neutral"];
  const TONE_TIPS = {
    1: "Tone 1 is high and level: start high and hold the pitch steady, like singing one long note.",
    2: "Tone 2 rises from the middle to the top, like the English question \"What?\"",
    3: "Tone 3 is low. Drop your voice to the bottom of your range (alone, let it rise a little at the end).",
    "3h": "Before another syllable, tone 3 is a \"half third\": just keep it low and short — don't rise.",
    4: "Tone 4 falls sharply from high to low, like a firm \"No!\". Start higher and drop all the way."
  };

  const ASPIRATED = { b: "p", d: "t", g: "k", j: "q", zh: "ch", z: "c" };
  const INITIAL_TIPS = [
    [["zh", "z"], ["ch", "c"], ["sh", "s"], ["r", "l"], "Retroflex sounds (zh, ch, sh, r): curl the tip of your tongue back toward the roof of your mouth. For z, c, s keep the tongue flat behind your teeth."],
    [["j", "zh"], ["q", "ch"], ["x", "sh"], "j, q, x are made with the tongue flat and its tip behind the lower teeth, lips spread — not curled like zh, ch, sh."],
    [["n", "l"], "n is nasal (air through the nose); for l, air flows around the sides of the tongue — try pinching your nose to feel the difference."],
    [["f", "h"], "f uses the upper teeth on the lower lip; h is a light breath from the back of the throat."]
  ];
  const FINAL_TIPS = [
    [["en", "eng"], ["in", "ing"], ["an", "ang"], ["un", "ong"], "-n ends with the tongue tip touching behind the upper teeth; -ng ends at the back of the mouth with the mouth open (like English \"sing\")."],
    [["ü", "u"], ["üe", "ie"], ["üe", "uo"], ["üan", "uan"], ["ün", "un"], "ü: say \"ee\" and round your lips without moving your tongue. After j, q, x, y the u is always ü."],
    [["iu", "ou"], ["ui", "ei"], "iu is i + ou (you), ui is u + ei (wei) — don't drop the first vowel."],
    [["e", "a"], ["e", "o"], "Mandarin e is made in the back of the mouth with unrounded lips, like a relaxed \"uh\"."],
    [["i", "e"], "After zh, ch, sh, r, z, c, s the vowel i is a buzzing sound continuing the consonant, not \"ee\"."]
  ];

  function tipFor(list, a, b) {
    for (const entry of list) {
      const tip = entry[entry.length - 1];
      for (const pair of entry.slice(0, -1)) {
        if ((pair[0] === a && pair[1] === b) || (pair[0] === b && pair[1] === a)) return tip;
      }
    }
    return null;
  }
  function initialTip(exp, heard) {
    const t = tipFor(INITIAL_TIPS, exp, heard);
    if (t) return t;
    if (ASPIRATED[exp] === heard) return `${exp} is unaspirated: no puff of air (hold a paper in front of your mouth — it should not move).`;
    if (ASPIRATED[heard] === exp) return `${exp} is aspirated: push out a strong puff of air.`;
    return null;
  }
  const finalTip = (exp, heard) => tipFor(FINAL_TIPS, exp, heard);
  const showIni = (i) => (i ? i : "∅ (no initial)");

  /* Levenshtein alignment of expected vs. heard syllables. */
  function align(exp, heard) {
    const key = (s) => (s.unknown ? "?" + s.hz : s.initial + "|" + s.final);
    const n = exp.length, m = heard.length;
    const D = Array.from({ length: n + 1 }, () => new Float64Array(m + 1));
    for (let i = 0; i <= n; i++) D[i][0] = i;
    for (let j = 0; j <= m; j++) D[0][j] = j;
    const sub = (a, b) => {
      if (b.unknown) return a.hz === b.hz ? 0 : 1;
      if (key(a) === key(b)) return 0;
      if (a.initial === b.initial || a.final === b.final) return 0.5;
      return 1;
    };
    for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++) {
      D[i][j] = Math.min(D[i - 1][j] + 1, D[i][j - 1] + 1, D[i - 1][j - 1] + sub(exp[i - 1], heard[j - 1]));
    }
    const map = new Array(n).fill(null);
    let i = n, j = m;
    while (i > 0 && j > 0) {
      if (D[i][j] === D[i - 1][j - 1] + sub(exp[i - 1], heard[j - 1])) { map[i - 1] = heard[j - 1]; i--; j--; }
      else if (D[i][j] === D[i - 1][j] + 1) i--;
      else j--;
    }
    return { map, extra: Math.max(0, m - n), distance: D[n][m] };
  }

  /*
   * evaluate({ hz, py, samples, sampleRate, transcripts: [{text, confidence}] })
   */
  function evaluate(input) {
    const exp = MC.pinyin.expected(input.hz, input.py);
    const acoustic = input.samples && input.samples.length
      ? MC.pitch.analyze(input.samples, input.sampleRate, exp.map((e) => ({ surfaceTone: e.surfaceTone, half3: e.half3 })))
      : null;
    const heardText = input.transcripts && input.transcripts[0] ? input.transcripts[0].text : null;
    const heard = heardText ? MC.pinyin.hanziToSyllables(heardText) : null;
    const al = heard && heard.length ? align(exp, heard) : null;

    const noVoice = acoustic && acoustic.voicedRatio < 0.03;
    if ((!acoustic || noVoice) && !heardText) {
      return { error: "no-speech", message: "I couldn't hear any speech. Check your microphone and speak a little louder and closer." };
    }

    const segCountOk = acoustic && acoustic.syllables.length === exp.length;
    const syllables = exp.map((e, i) => {
      const h = al ? al.map[i] : null;
      const r = { hz: e.hz, expected: e, heard: h, initialOk: null, finalOk: null, toneOk: null, toneSource: null };
      if (heard) {
        if (!h) { r.initialOk = false; r.finalOk = false; r.missing = true; }
        else if (!h.unknown) { r.initialOk = h.initial === e.initial; r.finalOk = h.final === e.final; }
      }
      const target = e.surfaceTone;
      const a = acoustic && acoustic.syllables[i];
      if (target === 5) { r.toneOk = null; r.neutral = true; }
      else if (a && a.probs) {
        r.toneSource = "audio";
        r.toneHeard = a.tone;
        r.toneProbs = a.probs;
        const p = a.probs[target - 1];
        r.toneOk = a.tone === target ? true : p >= 0.28 ? "close" : false;
        if (!segCountOk) r.toneUncertain = true;
      } else if (h && !h.unknown) {
        r.toneSource = "text";
        r.toneHeard = h.tone;
        r.toneOk = h.tone === e.tone || h.tone === target;
      }
      r.contour = a && a.features ? a.features.contour : null;
      r.toneOkClassifier = r.toneOk;
      return r;
    });

    return finalize({ syllables, heard, al, heardText, acoustic, segCountOk });
  }

  /* Scores, verdict and feedback from the per-syllable judgements. */
  function finalize(ctx) {
    const { syllables, heard, al, heardText, acoustic, segCountOk } = ctx;
    const val = (v) => (v === true ? 1 : v === "close" ? 0.6 : v === false ? 0 : null);
    let sum = 0, cnt = 0;
    const comp = { initial: [], final: [], tone: [] };
    syllables.forEach((s) => {
      const parts = [[val(s.initialOk), s.neutral ? 0.5 : 0.25, "initial"], [val(s.finalOk), s.neutral ? 0.5 : 0.25, "final"], [val(s.toneOk), 0.5, "tone"]];
      let w = 0, t = 0;
      for (const [v, wt, k] of parts) if (v !== null) { w += wt; t += v * wt; comp[k].push(v); }
      s.score = w ? t / w : null;
      if (s.score !== null) { sum += s.score; cnt++; }
    });
    const pct = (a) => (a.length ? Math.round((a.reduce((x, y) => x + y, 0) / a.length) * 100) : null);
    let overall = cnt ? Math.round((sum / cnt) * 100) : 0;
    if (al && al.extra) overall = Math.max(0, overall - al.extra * 5);
    const anyWrong = syllables.some((s) => s.initialOk === false || s.finalOk === false || s.toneOk === false);
    let verdict = overall >= 85 ? "excellent" : overall >= 65 ? "good" : "practice";
    if (verdict === "excellent" && anyWrong) verdict = "good";

    return {
      overall, verdict,
      verdictText: verdict === "excellent" ? "Correct! 很好！" : verdict === "good" ? "Almost there — a little more practice" : "Needs more practice — try again",
      parts: { initial: pct(comp.initial), final: pct(comp.final), tone: pct(comp.tone) },
      syllables, heardText, acoustic,
      feedback: feedbackFor(syllables, heard, al),
      recognitionAvailable: !!heard,
      segmentationOk: !!segCountOk,
      _ctx: ctx
    };
  }

  /* ---------- comparison with the native Taiwan speaker ----------
     `native` = MC.pitch.analyze() of the native recording of the same text.
     For each syllable the learner's pitch contour is compared with the
     native contour (shape, and relative height for multi-syllable items).
     This refines the rule-based tone classifier:
       - classifier says wrong, but the contour closely follows the native one → "close"
       - classifier says right, but the contour is far from the native one   → "close"
       - if the classifier cannot even recognise the native speaker's tone on
         this syllable (natural connected speech), the native similarity decides. */
  function resample(v, n) {
    if (!v || !v.length) return null;
    const out = new Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * (v.length - 1)) / (n - 1), a = Math.floor(x), b = Math.min(v.length - 1, a + 1);
      out[i] = v[a] + (v[b] - v[a]) * (x - a);
    }
    return out;
  }
  const avg = (a) => a.reduce((s, x) => s + x, 0) / a.length;

  function contourSimilarity(learner, native, multi) {
    const L = resample(learner, 16), N = resample(native, 16);
    if (!L || !N) return null;
    const mL = avg(L), mN = avg(N);
    const shape = avg(L.map((x, i) => Math.abs((x - mL) - (N[i] - mN))));
    // direction of movement matters most for tones: compare slopes
    const dL = L[15] - L[0], dN = N[15] - N[0];
    const slope = Math.abs(dL - dN) / 4;
    const height = multi ? Math.abs(mL - mN) * 0.35 : 0;
    return Math.exp(-(shape + slope + height) / 2.2);
  }

  function compareNative(result, native) {
    if (!result || result.error || !native || !result._ctx) return result;
    const ctx = result._ctx;
    const multi = ctx.syllables.length > 1;
    const nativeOk = native.syllables.length === ctx.syllables.length;
    ctx.syllables.forEach((s, i) => {
      const ns = nativeOk ? native.syllables[i] : null;
      s.nativeContour = ns && ns.features ? ns.features.contour : null;
      if (s.neutral || !s.contour || !s.nativeContour || s.toneSource !== "audio") return;
      const sim = contourSimilarity(s.contour, s.nativeContour, multi);
      s.nativeSim = sim;
      const target = s.expected.surfaceTone;
      const nativeMatchesRules = ns.tone === target || (ns.probs && ns.probs[target - 1] >= 0.28);
      const base = s.toneOkClassifier;
      if (!nativeMatchesRules) s.toneOk = sim >= 0.6 ? true : sim >= 0.4 ? "close" : false;
      else if (base === false && sim >= 0.7) s.toneOk = "close";
      else if (base === true && sim < 0.22) s.toneOk = "close";
      else s.toneOk = base;
    });
    ctx.native = native;
    const out = finalize(ctx);
    out.native = native;
    out.nativeCompared = nativeOk;
    out.recordingUrl = result.recordingUrl;
    out.recognitionError = result.recognitionError;
    return out;
  }

  function feedbackFor(syls, heard, al) {
    const out = [];
    const seen = new Set();
    const once = (k, msg) => { if (!seen.has(k)) { seen.add(k); out.push(msg); } };
    syls.forEach((s) => {
      const e = s.expected, label = `${s.hz} (${MC.pinyin.markTone(e.syl, e.tone)})`;
      if (s.missing) { out.push({ type: "missing", text: `${label} was not heard — make sure you say every syllable.` }); return; }
      if (s.initialOk === false && s.heard) {
        out.push({ type: "initial", text: `${label}: initial (聲母) should be "${showIni(e.initial)}" — I heard "${showIni(s.heard.initial)}".` });
        const tip = initialTip(e.initial, s.heard.initial);
        if (tip) once("i" + tip, { type: "tip", text: tip });
      }
      if (s.finalOk === false && s.heard) {
        out.push({ type: "final", text: `${label}: final (韻母) should be "${e.final}" — I heard "${s.heard.final}".` });
        const tip = finalTip(e.final, s.heard.final);
        if (tip) once("f" + tip, { type: "tip", text: tip });
      }
      if (s.toneOk === false || s.toneOk === "close") {
        const want = e.surfaceTone;
        const sandhi = want !== e.tone ? ` (written tone ${e.tone}, but spoken as tone ${want} here — tone sandhi)` : "";
        const heardT = !s.toneHeard ? "" : s.toneSource === "audio"
          ? ` Yours sounded like the ${TONE_NAMES[s.toneHeard]}.`
          : ` The recogniser understood a word with the ${TONE_NAMES[s.toneHeard]}.`;
        out.push({ type: "tone", text: `${label}: needs the ${TONE_NAMES[want]}${sandhi}.${heardT}${s.toneOk === "close" ? " Close!" : ""}` });
        once("t" + want + (e.half3 ? "h" : ""), { type: "tip", text: TONE_TIPS[e.half3 && want === 3 ? "3h" : want] });
      }
    });
    if (al && al.extra) out.push({ type: "extra", text: `I heard ${al.extra} extra syllable(s). Say only the target words.` });
    if (!heard) out.push({ type: "info", text: "Speech recognition is not available in this browser, so only tones were checked. Use Chrome or Edge for full initial/final feedback." });
    return out;
  }

  MC.evaluator = { evaluate, compareNative, contourSimilarity, align, TONE_NAMES, TONE_SHORT, TONE_TIPS };
})(typeof window !== "undefined" ? window : globalThis);
