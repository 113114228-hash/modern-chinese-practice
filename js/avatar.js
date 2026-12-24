/*
 * Talking face for the live conversation.
 *
 * Photo mode: three frames per person in assets/faces/: <id>-closed.jpg,
 * <id>-open.jpg (talking) and <id>-blink.jpg, cut and aligned from one
 * generated sheet (tools/source-art/faces-sheet.png).
 * The mouth frame follows the loudness of the voice being played
 * (MC.tts.onLevel), the eyes blink at random intervals, and the head
 * "breathes" slightly.
 * Fallback: an SVG face with the same animation when the photo is missing.
 */
(function (root) {
  const MC = root.MC, { h } = MC.util;

  const FACES = (MC.faces = MC.faces || {
    dir: "assets/faces/",
    people: {
      youmei: { row: 0, skin: "#f6d7c3", hair: "#1b1b1f", shirt: "#e9dcc6", bangs: true },
      zhongming: { row: 1, skin: "#b9805a", hair: "#151515", shirt: "#1f2f57", short: true },
      yiwen: { row: 2, skin: "#f1cfb6", hair: "#202022", shirt: "#a9c9ef", glasses: true }
    }
  });

  const src = (id, frame) => `${FACES.dir}${id}-${frame}.jpg`;
  const loaded = {};
  function photosOk(id) {
    if (!loaded[id]) loaded[id] = Promise.all(["closed", "open", "blink"].map((f) => new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(true);
      img.onerror = () => resolve(false);
      img.src = src(id, f);
    }))).then((r) => r.every(Boolean));
    return loaded[id];
  }

  function photoFace(id, p) {
    const frame = (f) => h("img", { class: "face-frame", src: src(id, f), alt: "", draggable: "false" });
    const closed = frame("closed"), open = frame("open"), blink = frame("blink");
    open.style.opacity = 0; blink.style.opacity = 0;
    return {
      el: h("div", { class: "face-photo" }, closed, open, blink),
      mouth(v) { open.style.opacity = v > 0.5 ? 1 : 0; },
      blink(on) { blink.style.opacity = on ? 1 : 0; }
    };
  }

  function svgFace(p) {
    const NS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(NS, "svg");
    svg.setAttribute("viewBox", "0 0 200 200");
    svg.innerHTML = `
      <rect width="200" height="200" fill="#e9edf2"/>
      <path d="M30 200 C35 150 70 140 100 140 C130 140 165 150 170 200 Z" fill="${p.shirt}"/>
      <rect x="86" y="118" width="28" height="30" rx="10" fill="${p.skin}"/>
      ${p.short ? `<path d="M52 92 C50 45 150 45 148 92 C140 60 60 60 52 92Z" fill="${p.hair}"/>`
        : `<path d="M44 150 C30 70 60 38 100 38 C140 38 170 70 156 150 C150 110 150 80 100 70 C50 80 50 110 44 150Z" fill="${p.hair}"/>`}
      <ellipse cx="100" cy="96" rx="44" ry="52" fill="${p.skin}"/>
      ${p.bangs ? `<path d="M56 86 C58 52 142 52 144 86 C128 70 72 70 56 86Z" fill="${p.hair}"/>`
        : p.short ? `<path d="M56 80 C60 50 140 50 144 80 C126 64 74 64 56 80Z" fill="${p.hair}"/>`
        : `<path d="M58 84 C64 50 136 50 142 84 C120 66 90 62 58 84Z" fill="${p.hair}"/>`}
      <g class="eyes">
        <ellipse cx="82" cy="98" rx="5" ry="6" fill="#222"/><ellipse cx="118" cy="98" rx="5" ry="6" fill="#222"/>
        <circle cx="84" cy="96" r="1.6" fill="#fff"/><circle cx="120" cy="96" r="1.6" fill="#fff"/>
      </g>
      ${p.glasses ? `<g fill="none" stroke="#333" stroke-width="2"><circle cx="82" cy="98" r="12"/><circle cx="118" cy="98" r="12"/><path d="M94 98h12"/></g>` : ""}
      <path d="M74 84 q8 -5 16 0 M110 84 q8 -5 16 0" stroke="#3a2a22" stroke-width="2.5" fill="none" stroke-linecap="round"/>
      <path d="M98 104 q-3 12 2 14" stroke="#c48d72" stroke-width="2" fill="none" stroke-linecap="round"/>
      <ellipse class="mouth" cx="100" cy="128" rx="12" ry="2.5" fill="#8a2f3a"/>
      <ellipse cx="70" cy="116" rx="7" ry="4" fill="#f3a3a3" opacity=".35"/><ellipse cx="130" cy="116" rx="7" ry="4" fill="#f3a3a3" opacity=".35"/>`;
    const mouth = svg.querySelector(".mouth"), eyes = svg.querySelector(".eyes");
    eyes.style.transformOrigin = "100px 98px";
    return {
      el: h("div", { class: "face-svg" }, svg),
      mouth(v) { mouth.setAttribute("ry", (2.5 + v * 9).toFixed(1)); mouth.setAttribute("rx", (12 - v * 2).toFixed(1)); },
      blink(on) { eyes.style.transform = on ? "scaleY(0.1)" : "none"; }
    };
  }

  /* create("youmei") → { el, setState(state), destroy() }
     states: idle | speaking | listening | thinking */
  function create(faceId, opts) {
    opts = opts || {};
    const p = FACES.people[faceId] || FACES.people.youmei;
    const stage = h("div", { class: "avatar-stage state-idle" + (opts.small ? " small" : "") });
    const holder = h("div", { class: "face" });
    const badge = h("div", { class: "avatar-badge" });
    stage.append(holder, badge);

    let face = svgFace(p);
    holder.appendChild(face.el);
    photosOk(faceId in FACES.people ? faceId : "youmei").then((ok) => {
      if (!ok || opts.forceSvg) return;
      const ph = photoFace(faceId in FACES.people ? faceId : "youmei", p);
      holder.innerHTML = ""; holder.appendChild(ph.el); face = ph;
    });

    // lip-sync: smooth the voice level; hold the open frame briefly so it reads as syllables
    let level = 0, alive = true, speaking = false;
    const off = opts.listenToVoice === false ? () => {} : MC.tts.onLevel((v) => { if (speaking) level = v; });
    let lastOpen = 0;
    (function loop() {
      if (!alive) return;
      const now = performance.now();
      const v = speaking ? level : 0;
      if (v > 0.22) lastOpen = now;
      face.mouth(now - lastOpen < 90 ? Math.min(1, 0.6 + v) : v * 0.5);
      requestAnimationFrame(loop);
    })();
    // blinking
    let blinkTimer = 0;
    const scheduleBlink = () => {
      blinkTimer = setTimeout(() => {
        if (!alive) return;
        face.blink(true);
        setTimeout(() => { face.blink(false); scheduleBlink(); }, 140);
      }, 2200 + Math.random() * 3800);
    };
    scheduleBlink();

    const LABELS = { idle: "", speaking: "說話中 speaking", listening: "聽你說 listening…", thinking: "想一想 thinking…" };
    return {
      el: stage,
      setState(s) {
        speaking = s === "speaking";
        stage.className = stage.className.replace(/state-\w+/, "state-" + s);
        badge.textContent = LABELS[s] || "";
      },
      destroy() { alive = false; clearTimeout(blinkTimer); off(); }
    };
  }

  MC.avatar = { create, photosOk, src };
})(window);
