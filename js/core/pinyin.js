/*
 * Pinyin toolkit
 *  - splits tone-marked pinyin ("tóngxué", "Xiǎolín Yǒuměi") into syllables
 *  - breaks each syllable into initial (聲母), final (韻母) and tone (聲調)
 *  - applies tone sandhi (3-3 → 2-3, 不 before tone 4) to get spoken tones
 *  - maps Chinese characters to pinyin using the lesson text (and the
 *    open-source pinyin-pro library when it is loaded) so recognised speech
 *    can be compared syllable by syllable.
 */
(function (root) {
  const MC = (root.MC = root.MC || {});

  const COMBINING = { "\u0304": 1, "\u0301": 2, "\u030C": 3, "\u0306": 3, "\u0300": 4 };

  const INITIALS = ["zh", "ch", "sh", "b", "p", "m", "f", "d", "t", "n", "l", "g", "k", "h", "j", "q", "x", "r", "z", "c", "s", "y", "w"];

  const ZERO_OK = ["a", "o", "e", "ai", "ei", "ao", "ou", "an", "en", "ang", "eng", "er"];
  const FINALS_BY_INITIAL = {
    "": ZERO_OK,
    y: ["i", "a", "e", "ao", "ou", "an", "in", "ang", "ing", "ong", "u", "ue", "uan", "un"],
    w: ["u", "a", "o", "ai", "ei", "an", "en", "ang", "eng"],
    j: ["i", "ia", "ie", "iao", "iu", "ian", "in", "iang", "ing", "iong", "u", "ue", "uan", "un"],
    bpmf: ["a", "o", "e", "i", "u", "ai", "ei", "ao", "ou", "an", "en", "ang", "eng", "ie", "iao", "ian", "in", "ing", "iu"],
    dtnl: ["a", "e", "i", "u", "ai", "ei", "ao", "ou", "an", "en", "ang", "eng", "ong", "ia", "ie", "iao", "iu", "ian", "in", "ing", "iang", "uo", "ui", "uan", "un", "ü", "üe", "ue"],
    gkh: ["a", "e", "u", "ai", "ei", "ao", "ou", "an", "en", "ang", "eng", "ong", "ua", "uo", "ui", "uai", "uan", "un", "uang"],
    retro: ["a", "e", "i", "u", "ai", "ei", "ao", "ou", "an", "en", "ang", "eng", "ong", "ua", "uo", "ui", "uai", "uan", "un", "uang"]
  };
  function allowedFinals(ini) {
    if (ini in FINALS_BY_INITIAL) return FINALS_BY_INITIAL[ini];
    if ("bpmf".includes(ini)) return FINALS_BY_INITIAL.bpmf;
    if ("dtnl".includes(ini)) return FINALS_BY_INITIAL.dtnl;
    if ("gkh".includes(ini)) return FINALS_BY_INITIAL.gkh;
    if ("jqx".includes(ini)) return FINALS_BY_INITIAL.j;
    return FINALS_BY_INITIAL.retro; // zh ch sh r z c s
  }

  /* y/w spellings → standard finals; j/q/x + u → ü */
  const YW = {
    yi: "i", ya: "ia", ye: "ie", yao: "iao", you: "iu", yan: "ian", yin: "in", yang: "iang", ying: "ing", yong: "iong",
    yu: "ü", yue: "üe", yuan: "üan", yun: "ün",
    wu: "u", wa: "ua", wo: "uo", wai: "uai", wei: "ui", wan: "uan", wen: "un", wang: "uang", weng: "ueng"
  };

  /* Parse a toneless, lowercase syllable. Returns {initial, final, spelled}
     with canonical initial/final, or null when it is not a valid syllable. */
  function parseSyllable(s) {
    if (!s || !/[aeiouü]/.test(s)) return null;
    let ini = "";
    for (const i of INITIALS) if (s.startsWith(i)) { ini = i; break; }
    let fin = s.slice(ini.length);
    if (!fin) return null;
    if (!allowedFinals(ini).includes(fin)) return null;
    let cIni = ini, cFin = fin;
    if (ini === "y" || ini === "w") { cIni = ""; cFin = YW[s] || fin; }
    else if ("jqx".includes(ini) && ini && fin[0] === "u") cFin = "ü" + fin.slice(1);
    else if ((ini === "n" || ini === "l") && fin === "ue") cFin = "üe";
    return { initial: cIni, final: cFin, spelled: s };
  }

  /* Break a pinyin string into letters, tones and hard boundaries. */
  function decompose(py) {
    const nfd = (py || "").normalize("NFD").toLowerCase();
    const letters = [], tones = [], bounds = new Set();
    let pendingBoundary = false;
    for (const ch of nfd) {
      if (ch in COMBINING) { if (letters.length) tones[letters.length - 1] = COMBINING[ch]; continue; }
      if (ch === "\u0308") { if (letters.length && letters[letters.length - 1] === "u") letters[letters.length - 1] = "ü"; continue; }
      if (ch === "v") { letters.push("ü"); tones.push(0); continue; }
      if (/[a-zü]/.test(ch)) {
        if (pendingBoundary && letters.length) bounds.add(letters.length);
        pendingBoundary = false;
        letters.push(ch); tones.push(0);
        continue;
      }
      pendingBoundary = true; // space, apostrophe, punctuation…
    }
    return { letters, tones, bounds };
  }

  /* Split pinyin into syllables. `count` (number of Chinese characters) is
     used to resolve ambiguous splits; pass null when unknown. */
  function split(py, count) {
    const { letters, tones, bounds } = decompose(py);
    const L = letters.length;
    let memo = new Map();
    // pinyin spelling rule: a syllable starting with a/o/e inside a word needs an apostrophe
    // (dàngāo = dàn gāo, not dàng āo). Tried first; dropped if the text breaks the rule (shíèr).
    let strict = true;
    function rec(i, k) {
      if (i === L) return k === 0 || k < 0 ? [] : null;
      if (k === 0) return null;
      if (strict && i > 0 && !bounds.has(i) && /[aoe]/.test(letters[i])) return null;
      const key = i + "," + k;
      if (memo.has(key)) return memo.get(key);
      let res = null;
      for (let len = Math.min(6, L - i); len >= 1 && !res; len--) {
        const end = i + len;
        let ok = true;
        for (let b = i + 1; b < end; b++) if (bounds.has(b)) { ok = false; break; }
        if (!ok) continue;
        let marks = 0;
        for (let t = i; t < end; t++) if (tones[t]) marks++;
        if (marks > 1) continue;
        if (!parseSyllable(letters.slice(i, end).join(""))) continue;
        const rest = rec(end, k < 0 ? -1 : k - 1);
        if (rest) res = [[i, end], ...rest];
      }
      memo.set(key, res);
      return res;
    }
    let ranges = count ? rec(0, count) : null;
    if (!ranges) ranges = rec(0, -1);
    if (!ranges || (count && ranges.length !== count)) {
      strict = false; memo = new Map();
      const loose = (count ? rec(0, count) : null) || rec(0, -1);
      if (loose && (!ranges || (count && loose.length === count))) ranges = loose;
    }
    if (!ranges) return [];
    // phrase boundaries (punctuation / spaces) are kept so sandhi can stop there
    return ranges.map(([a, b], idx) => {
      const s = letters.slice(a, b).join("");
      let tone = 5;
      for (let t = a; t < b; t++) if (tones[t]) tone = tones[t];
      const p = parseSyllable(s);
      return { syl: s, tone, initial: p.initial, final: p.final, boundaryBefore: idx > 0 && bounds.has(a) };
    });
  }

  /* Positions in the pinyin text that are real phrase breaks (punctuation,
     not just word spaces) — used to stop 3-3 sandhi across commas. */
  function phraseBreaks(py, syls) {
    const breaks = new Set();
    const nfd = (py || "").normalize("NFD").toLowerCase();
    let lettersSeen = 0;
    const starts = [];
    { let pos = 0; for (const s of syls) { starts.push(pos); pos += s.syl.length; } }
    let pendingPunct = false;
    for (const ch of nfd) {
      if (ch in COMBINING || ch === "\u0308") continue;
      if (/[a-zv]/.test(ch)) {
        if (pendingPunct) { const idx = starts.indexOf(lettersSeen); if (idx > 0) breaks.add(idx); }
        pendingPunct = false; lettersSeen++;
        continue;
      }
      if (/[,.?!;:，。？！；：、]/.test(ch)) pendingPunct = true;
    }
    return breaks;
  }

  /* Spoken (surface) tones after sandhi. `hz` is the character string
     aligned with `syls`. Returns array of {tone, half3}. */
  function surfaceTones(syls, hz, py) {
    const chars = Array.from(MC.util ? MC.util.hanziOnly(hz || "") : hz || "");
    const breaks = py ? phraseBreaks(py, syls) : new Set();
    const out = syls.map((s) => ({ tone: s.tone, half3: false }));
    for (let i = 0; i < out.length - 1; i++) {
      if (breaks.has(i + 1)) continue;
      const next = syls[i + 1].tone;
      if (chars[i] === "不" && next === 4) out[i].tone = 2;
      if (chars[i] === "一") out[i].tone = next === 4 ? 2 : 4;
    }
    for (let i = 0; i < out.length - 1; i++) {
      if (breaks.has(i + 1)) continue;
      if (out[i].tone === 3 && syls[i + 1].tone === 3) out[i].tone = 2;
    }
    for (let i = 0; i < out.length; i++) {
      const last = i === out.length - 1 || breaks.has(i + 1);
      if (out[i].tone === 3 && !last) out[i].half3 = true;
    }
    return out;
  }

  /* Put a tone mark on a toneless syllable (for showing what was heard). */
  const MARKED = {
    a: "āáǎà", e: "ēéěè", i: "īíǐì", o: "ōóǒò", u: "ūúǔù", ü: "ǖǘǚǜ"
  };
  function markTone(syl, tone) {
    if (!syl || !tone || tone === 5 || tone === 0) return syl;
    let idx = -1;
    if (syl.includes("a")) idx = syl.indexOf("a");
    else if (syl.includes("e")) idx = syl.indexOf("e");
    else if (syl.includes("ou")) idx = syl.indexOf("o");
    else for (let i = syl.length - 1; i >= 0; i--) if ("aeiouü".includes(syl[i])) { idx = i; break; }
    if (idx < 0) return syl;
    return syl.slice(0, idx) + MARKED[syl[idx]][tone - 1] + syl.slice(idx + 1);
  }

  /* ---------- character → pinyin map built from lesson text ---------- */
  const charMap = {};
  function addPair(hz, py) {
    const chars = Array.from((hz || "").replace(/[^\u3400-\u9fff]/g, ""));
    if (!chars.length) return;
    const syls = split(py, chars.length);
    if (syls.length !== chars.length) return;
    chars.forEach((c, i) => { if (!charMap[c]) charMap[c] = syls[i]; });
  }
  function indexLesson(lesson) {
    const add = (o) => o && o.hz && o.py && addPair(o.hz, o.py);
    (lesson.vocabulary || []).forEach((v) => { add(v); add(v.ex); });
    (lesson.supplementary || []).forEach(add);
    (lesson.grammar || []).forEach((g) => (g.examples || []).forEach(add));
    (lesson.dialogues || []).forEach((d) => d.lines.forEach(add));
    (lesson.conversations || []).forEach((c) => c.turns.forEach((t) => { add(t.say); add(t.model); }));
    (lesson.discussion || []).forEach(add);
    (lesson.characters || []).forEach((c) => addPair(c.name, c.pinyin));
  }

  /* Pinyin for each Chinese character of a (recognised) string. */
  function hanziToSyllables(text) {
    const chars = Array.from((text || "").replace(/[^\u3400-\u9fff]/g, ""));
    let external = null;
    if (root.pinyinPro && chars.some((c) => !charMap[c])) {
      try { external = root.pinyinPro.pinyin(chars.join(""), { type: "array", toneType: "symbol" }); } catch (e) { external = null; }
    }
    return chars.map((c, i) => {
      if (charMap[c]) return Object.assign({ hz: c }, charMap[c]);
      if (external && external[i]) {
        const s = split(external[i], 1)[0];
        if (s) return Object.assign({ hz: c }, s);
      }
      return { hz: c, unknown: true };
    });
  }

  /* Expected syllables for a text: hz + py from the lesson. */
  function expected(hz, py) {
    const chars = Array.from((hz || "").replace(/[^\u3400-\u9fff]/g, ""));
    let syls = split(py, chars.length);
    if (syls.length !== chars.length) syls = hanziToSyllables(hz).map((s) => (s.unknown ? { syl: "?", tone: 5, initial: "?", final: "?" } : s));
    const surf = surfaceTones(syls, hz, py);
    return syls.map((s, i) => Object.assign({}, s, { hz: chars[i] || "", surfaceTone: surf[i].tone, half3: surf[i].half3 }));
  }

  MC.pinyin = { split, parseSyllable, surfaceTones, markTone, indexLesson, hanziToSyllables, expected, charMap };

  // index lessons that registered before this file loaded
  for (const id in MC.lessons || {}) indexLesson(MC.lessons[id]);
})(typeof window !== "undefined" ? window : globalThis);
