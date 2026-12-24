/* Global namespace, lesson registry and small helpers. Classic script (no
   modules) so the site also works when opened straight from the file system. */
(function (root) {
  const MC = (root.MC = root.MC || {});
  MC.lessons = MC.lessons || {};

  MC.registerLesson = function (lesson) {
    MC.lessons[lesson.id] = lesson;
    if (MC.pinyin && MC.pinyin.indexLesson) MC.pinyin.indexLesson(lesson);
  };

  /* Pre-recorded native audio: MC.audioMap[text][voice] = "audio/…mp3" */
  MC.audioMap = MC.audioMap || {};
  MC.registerAudio = function (lessonId, map) {
    for (const text in map) MC.audioMap[text] = Object.assign(MC.audioMap[text] || {}, map[text]);
  };

  const U = (MC.util = {});

  U.shuffle = function (arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  };

  U.sample = (arr, n) => U.shuffle(arr).slice(0, n);
  U.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

  /* Strip punctuation/whitespace and unify common variant characters so that
     recognised speech can be compared with lesson text. */
  U.normalizeHz = function (s) {
    return (s || "")
      .replace(/[\s，。？！、,.?!；;：:「」『』“”"'（）()…~\-]/g, "")
      .replace(/台/g, "臺")
      .replace(/妳/g, "你")
      .replace(/她/g, "他")
      .replace(/国/g, "國")
      .replace(/吗/g, "嗎")
      .replace(/欢/g, "歡")
      .replace(/么/g, "麼")
      .replace(/谁/g, "誰");
  };

  U.hanziOnly = (s) => (s || "").replace(/[^\u3400-\u9fff]/g, "");

  /* Tiny DOM builder: h('div', {class:'x', onclick: fn}, 'text', child, ...) */
  U.h = function (tag, attrs, ...children) {
    const el = document.createElement(tag);
    if (attrs) {
      for (const k in attrs) {
        const v = attrs[k];
        if (v == null || v === false) continue;
        if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
        else if (k === "class") el.className = v;
        else if (k === "html") el.innerHTML = v;
        else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
        else el.setAttribute(k, v === true ? "" : v);
      }
    }
    for (const c of children.flat(Infinity)) {
      if (c == null || c === false) continue;
      el.appendChild(typeof c === "string" || typeof c === "number" ? document.createTextNode(String(c)) : c);
    }
    return el;
  };

  U.escape = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  U.sleep = (ms) => new Promise((r) => setTimeout(r, ms));
})(typeof window !== "undefined" ? window : globalThis);
