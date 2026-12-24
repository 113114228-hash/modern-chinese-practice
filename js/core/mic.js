/*
 * Microphone capture + speech recognition.
 *
 *  - records raw PCM (for pitch analysis and playback) with automatic stop
 *    after the learner finishes speaking (simple energy-based voice detection)
 *  - runs the browser's free speech recogniser (Chrome / Edge / Safari) in
 *    parallel to find out which syllables were said.
 */
(function (root) {
  const MC = (root.MC = root.MC || {});
  const SR = root.SpeechRecognition || root.webkitSpeechRecognition;

  function encodeWav(samples, sampleRate) {
    const buf = new ArrayBuffer(44 + samples.length * 2);
    const v = new DataView(buf);
    const w = (o, s) => { for (let i = 0; i < s.length; i++) v.setUint8(o + i, s.charCodeAt(i)); };
    w(0, "RIFF"); v.setUint32(4, 36 + samples.length * 2, true); w(8, "WAVE"); w(12, "fmt ");
    v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
    v.setUint32(24, sampleRate, true); v.setUint32(28, sampleRate * 2, true);
    v.setUint16(32, 2, true); v.setUint16(34, 16, true); w(36, "data"); v.setUint32(40, samples.length * 2, true);
    for (let i = 0; i < samples.length; i++) {
      const s = Math.max(-1, Math.min(1, samples[i]));
      v.setInt16(44 + i * 2, s < 0 ? s * 0x8000 : s * 0x7fff, true);
    }
    return new Blob([buf], { type: "audio/wav" });
  }

  /*
   * start({ maxMs, silenceMs, onLevel(0..1), onSpeech(), recognition: true })
   * → { stop(), done: Promise<{samples, sampleRate, url, transcripts, recognitionError}> }
   */
  async function start(opts) {
    opts = Object.assign({ maxMs: 8000, silenceMs: 1100, noSpeechMs: 6000, recognition: true, lang: "zh-TW" }, opts);
    const stream = await navigator.mediaDevices.getUserMedia({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true, channelCount: 1 }
    });
    const AC = root.AudioContext || root.webkitAudioContext;
    const ctx = new AC();
    if (ctx.state === "suspended") await ctx.resume();
    const src = ctx.createMediaStreamSource(stream);
    const proc = ctx.createScriptProcessor(2048, 1, 1);
    const chunks = [];
    const t0 = performance.now();
    let noise = null, speaking = false, lastLoud = 0, stopped = false;
    let resolveDone;
    const done = new Promise((r) => (resolveDone = r));

    // --- recogniser ---
    let rec = null, transcripts = [], recError = null, recEnded = !SR || !opts.recognition;
    let recEndResolve;
    const recEndP = new Promise((r) => (recEndResolve = r));
    if (recEnded) recEndResolve();
    else {
      try {
        rec = new SR();
        rec.lang = opts.lang;
        rec.interimResults = false;
        rec.maxAlternatives = 5;
        rec.continuous = true;
        rec.onresult = (e) => {
          for (let i = e.resultIndex; i < e.results.length; i++) {
            if (!e.results[i].isFinal) continue;
            const alts = Array.from(e.results[i]).map((a) => ({ text: a.transcript, confidence: a.confidence }));
            if (!transcripts.length) transcripts = alts;
            else transcripts = transcripts.map((t, k) => ({ text: t.text + (alts[k] || alts[0]).text, confidence: t.confidence }));
          }
        };
        rec.onerror = (e) => { recError = e.error; };
        rec.onend = () => { recEnded = true; recEndResolve(); };
        rec.start();
      } catch (e) { recError = "start-failed"; recEnded = true; recEndResolve(); }
    }

    proc.onaudioprocess = (e) => {
      if (stopped) return;
      const d = e.inputBuffer.getChannelData(0);
      chunks.push(new Float32Array(d));
      let s = 0; for (let i = 0; i < d.length; i++) s += d[i] * d[i];
      const rms = Math.sqrt(s / d.length);
      const now = performance.now() - t0;
      if (now < 300) noise = noise === null ? rms : 0.8 * noise + 0.2 * rms; // background level
      const thr = Math.max(0.012, (noise || 0.005) * 3);
      if (rms > thr) { if (!speaking && opts.onSpeech) opts.onSpeech(); speaking = true; lastLoud = now; }
      if (opts.onLevel) opts.onLevel(Math.min(1, rms / 0.15));
      if (speaking && now - lastLoud > opts.silenceMs) finish();
      else if (!speaking && now > opts.noSpeechMs) finish();
      else if (now > opts.maxMs) finish();
    };
    src.connect(proc);
    proc.connect(ctx.destination);

    async function finish() {
      if (stopped) return;
      stopped = true;
      try { proc.disconnect(); src.disconnect(); } catch (e) { /* ignore */ }
      stream.getTracks().forEach((t) => t.stop());
      if (rec && !recEnded) { try { rec.stop(); } catch (e) { /* ignore */ } }
      await Promise.race([recEndP, new Promise((r) => setTimeout(r, 3000))]);
      const len = chunks.reduce((a, c) => a + c.length, 0);
      const samples = new Float32Array(len);
      let o = 0; for (const c of chunks) { samples.set(c, o); o += c.length; }
      const sampleRate = ctx.sampleRate;
      ctx.close();
      const url = URL.createObjectURL(encodeWav(samples, sampleRate));
      resolveDone({ samples, sampleRate, url, transcripts, recognitionError: recError, heardSpeech: speaking });
    }

    return { stop: finish, done };
  }

  MC.mic = {
    start,
    supported: () => !!(navigator.mediaDevices && navigator.mediaDevices.getUserMedia),
    recognitionSupported: () => !!SR,
    secureContext: () => root.isSecureContext !== false
  };
})(window);
