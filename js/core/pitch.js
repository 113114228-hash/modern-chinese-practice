/*
 * Acoustic tone analysis (no server, no AI model needed).
 *
 *  1. Pitch (F0) tracking with the YIN algorithm (de Cheveigné & Kawahara, 2002)
 *  2. Syllable segmentation from voicing + energy, fitted to the expected
 *     number of syllables
 *  3. Tone classification of each syllable from its pitch contour, measured
 *     in semitones relative to the speaker's own typical pitch, so it works
 *     for low and high voices alike.
 *
 * Works on a mono Float32Array of samples. Pure JS so it also runs in Node
 * for automated tests.
 */
(function (root) {
  const MC = (root.MC = root.MC || {});

  const F0_MIN = 70, F0_MAX = 500;

  function downsample(x, sr, target) {
    const f = Math.max(1, Math.round(sr / target));
    if (f === 1) return { x, sr };
    const n = Math.floor(x.length / f);
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let s = 0;
      for (let k = 0; k < f; k++) s += x[i * f + k];
      out[i] = s / f;
    }
    return { x: out, sr: sr / f };
  }

  function median(a) {
    if (!a.length) return 0;
    const s = Array.from(a).sort((p, q) => p - q);
    const m = s.length >> 1;
    return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
  }
  function percentile(a, p) {
    if (!a.length) return 0;
    const s = Array.from(a).sort((x, y) => x - y);
    return s[Math.min(s.length - 1, Math.max(0, Math.floor(p * (s.length - 1))))];
  }
  const mean = (a) => (a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0);
  const sigmoid = (z) => 1 / (1 + Math.exp(-z));

  /* ---------- 1. YIN pitch tracker ---------- */
  function track(samples, sampleRate) {
    const { x, sr } = downsample(samples, sampleRate, 16000);
    const W = Math.round(0.025 * sr);
    const hop = Math.round(0.01 * sr);
    const tauMin = Math.floor(sr / F0_MAX), tauMax = Math.ceil(sr / F0_MIN);
    const d = new Float32Array(tauMax + 2);
    const frames = [];
    for (let start = 0; start + W + tauMax + 1 < x.length; start += hop) {
      let e = 0;
      for (let j = 0; j < W; j++) e += x[start + j] * x[start + j];
      const rms = Math.sqrt(e / W);
      // difference function
      for (let tau = 1; tau <= tauMax + 1; tau++) {
        let s = 0;
        for (let j = 0; j < W; j++) { const v = x[start + j] - x[start + j + tau]; s += v * v; }
        d[tau] = s;
      }
      // cumulative mean normalised difference
      let run = 0; d[0] = 1;
      const c = new Float32Array(tauMax + 2); c[0] = 1;
      for (let tau = 1; tau <= tauMax + 1; tau++) { run += d[tau]; c[tau] = run > 0 ? (d[tau] * tau) / run : 1; }
      let tau = -1;
      for (let t = tauMin; t <= tauMax; t++) {
        if (c[t] < 0.2) { while (t + 1 <= tauMax && c[t + 1] < c[t]) t++; tau = t; break; }
      }
      if (tau < 0) { // no clear dip: take global minimum if reasonably periodic
        let best = tauMin;
        for (let t = tauMin; t <= tauMax; t++) if (c[t] < c[best]) best = t;
        if (c[best] < 0.45) tau = best;
      }
      let f0 = 0, aper = 1;
      if (tau > 0) {
        aper = c[tau];
        // parabolic interpolation
        const a = c[tau - 1], b = c[tau], g = c[tau + 1];
        const den = a - 2 * b + g;
        const shift = den !== 0 ? (0.5 * (a - g)) / den : 0;
        f0 = sr / (tau + (Math.abs(shift) < 1 ? shift : 0));
      }
      frames.push({ t: (start + W / 2) / sr, f0, rms, aper });
    }
    return postProcess(frames);
  }

  function postProcess(frames) {
    const rmsAll = frames.map((f) => f.rms);
    const maxRms = Math.max(1e-9, ...rmsAll);
    const noise = percentile(rmsAll, 0.1);
    const thr = Math.max(noise * 2.5, maxRms * 0.04, 0.0015);
    for (const f of frames) f.voiced = f.f0 >= F0_MIN && f.f0 <= F0_MAX && f.rms > thr && f.aper < 0.45;
    // octave-error correction against the utterance median
    const med = median(frames.filter((f) => f.voiced).map((f) => f.f0));
    if (med) for (const f of frames) if (f.voiced) {
      if (f.f0 > med * 1.8) f.f0 /= 2;
      else if (f.f0 < med * 0.55) f.f0 *= 2;
    }
    // 5-point median smoothing over voiced frames
    const sm = frames.map((f, i) => {
      if (!f.voiced) return 0;
      const w = [];
      for (let k = i - 2; k <= i + 2; k++) if (frames[k] && frames[k].voiced) w.push(frames[k].f0);
      return median(w);
    });
    frames.forEach((f, i) => { if (f.voiced) f.f0 = sm[i]; });
    return { frames, thr, maxRms };
  }

  /* ---------- 2. Syllable segmentation ---------- */
  function segment(frames, n) {
    let segs = [];
    let cur = null, gap = 0;
    frames.forEach((f, i) => {
      if (f.voiced) {
        if (cur && gap <= 2) cur.end = i;
        else { cur = { start: i, end: i }; segs.push(cur); }
        gap = 0;
      } else if (cur) gap++;
    });
    segs = segs.filter((s) => s.end - s.start + 1 >= 5); // ≥ 50 ms
    if (!n || !segs.length) return segs;

    const len = (s) => s.end - s.start + 1;
    while (segs.length > n) {
      const medLen = median(segs.map(len));
      let shortest = 0;
      segs.forEach((s, i) => { if (len(s) < len(segs[shortest])) shortest = i; });
      if (len(segs[shortest]) < 0.35 * medLen) { segs.splice(shortest, 1); continue; }
      let gi = 0, best = Infinity;
      for (let i = 0; i < segs.length - 1; i++) {
        const g = segs[i + 1].start - segs[i].end;
        if (g < best) { best = g; gi = i; }
      }
      segs.splice(gi, 2, { start: segs[gi].start, end: segs[gi + 1].end });
    }
    if (segs.length >= n) return segs;

    // Share the n syllables among the voiced runs in proportion to their length
    // (largest remainder), at least one each, then cut each run at energy dips
    // close to the evenly spaced positions.
    const total = segs.reduce((a, s) => a + len(s), 0);
    const quota = segs.map((s) => (len(s) / total) * n);
    const k = quota.map((q) => Math.max(1, Math.floor(q)));
    let left = n - k.reduce((a, b) => a + b, 0);
    const order = quota.map((q, i) => [q - Math.floor(q), i]).sort((a, b) => b[0] - a[0]);
    for (let j = 0; left > 0; j++, left--) k[order[j % order.length][1]]++;
    while (left < 0) { // too many runs were forced to 1: take back from the largest
      let mi = 0; k.forEach((v, i) => { if (v > k[mi]) mi = i; });
      if (k[mi] <= 1) break;
      k[mi]--; left++;
    }
    const maxRms = Math.max(1e-9, ...frames.map((f) => f.rms));
    const out = [];
    segs.forEach((s, si) => {
      const parts = k[si], L = len(s);
      if (parts <= 1 || L < parts * 4) { out.push(s); return; }
      const unit = L / parts;
      let prev = s.start;
      for (let j = 1; j < parts; j++) {
        const ideal = s.start + unit * j;
        const lo = Math.max(prev + 3, Math.round(ideal - unit * 0.45)), hi = Math.min(s.end - 3, Math.round(ideal + unit * 0.45));
        let cut = Math.round(ideal), best = Infinity;
        for (let i = lo; i <= hi; i++) {
          const a = frames[i - 1], b = frames[i];
          const jump = a && a.voiced && b.voiced ? Math.abs(12 * Math.log2(b.f0 / a.f0)) : 0;
          const valley = frames[i].rms <= frames[i - 1].rms && frames[i].rms <= (frames[i + 1] || frames[i]).rms ? 0 : 0.15;
          const score = frames[i].rms / maxRms + valley + 0.6 * Math.abs(i - ideal) / unit - Math.min(0.3, jump * 0.1);
          if (score < best) { best = score; cut = i; }
        }
        out.push({ start: prev, end: cut - 1 });
        prev = cut + 1;
      }
      out.push({ start: prev, end: s.end });
    });
    return out;
  }

  /* ---------- 3. Tone classification ---------- */
  const st = (f, ref) => 12 * Math.log2(f / ref);

  function features(frames, seg, ref) {
    const vals = [];
    for (let i = seg.start; i <= seg.end; i++) if (frames[i].voiced) vals.push(st(frames[i].f0, ref));
    const n = vals.length;
    if (n < 4) return null;
    const trim = Math.floor(n * 0.12);
    const v = vals.slice(trim, n - trim || n);
    const m = v.length;
    const q = Math.max(1, Math.floor(m / 4));
    const start = mean(v.slice(0, q)), end = mean(v.slice(m - q)), mid = mean(v.slice(q, m - q).length ? v.slice(q, m - q) : v);
    let minI = 0, maxI = 0;
    v.forEach((x, i) => { if (x < v[minI]) minI = i; if (x > v[maxI]) maxI = i; });
    return {
      start, end, mid, mean: mean(v), min: v[minI], max: v[maxI],
      minPos: minI / Math.max(1, m - 1), maxPos: maxI / Math.max(1, m - 1),
      range: v[maxI] - v[minI], rise: end - start,
      duration: (seg.end - seg.start + 1) * 0.01, contour: v
    };
  }

  /* Returns probabilities for tones 1–4. `opts.half3` accepts a low,
     non-rising contour as tone 3 (non-final tone 3 is "half third"). */
  function classify(f, opts) {
    opts = opts || {};
    const r = f.rise;
    const dip = Math.min(f.start, f.end) - f.min;
    const midness = Math.exp(-Math.pow((f.minPos - 0.5) / 0.3, 2));
    const s1 = Math.exp(-Math.pow(r / 2, 2)) * Math.exp(-Math.pow(f.range / 3.5, 2)) * sigmoid((f.mean + 1.5) / 1.2);
    const s2 = sigmoid((r - 2) / 0.8) * (f.minPos < 0.65 ? 1 : 0.5) * sigmoid((f.end - f.start - dip * 0.5) / 1);
    const dipping = sigmoid((dip - 1.2) / 0.6) * midness * sigmoid((f.end - f.min - 1.5) / 0.8);
    // low & level-ish; a big fall (> ~4 st) is tone 4, not a half third
    const low = sigmoid((-f.mean - 1.5) / 1) * (1 - sigmoid((r - 2.5) / 1)) * sigmoid((r + 4.5) / 0.8);
    const s3 = Math.max(dipping, low * (opts.half3 ? 1 : 0.75));
    const s4 = sigmoid((-r - 2.5) / 1) * sigmoid((f.start + 1.5) / 1.2) * (f.maxPos < 0.5 ? 1 : 0.6);
    const raw = [s1, s2, s3, s4].map((s) => s + 1e-3);
    const tot = raw.reduce((a, b) => a + b, 0);
    return raw.map((s) => s / tot);
  }

  /* ---------- learned tone model ----------
     Feature vector per syllable: contour shape and height (relative to the
     speaker), duration, and context (neighbouring syllables). A small neural
     network trained on native Taiwan speech + careful citation tones
     (tools/train-tones.js) turns it into tone probabilities. */
  function resample(v, n) {
    const out = new Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i * (v.length - 1)) / (n - 1), a = Math.floor(x), b = Math.min(v.length - 1, a + 1);
      out[i] = v[a] + (v[b] - v[a]) * (x - a);
    }
    return out;
  }
  function featureVectors(feats) {
    const n = feats.length;
    const durs = feats.filter(Boolean).map((f) => f.duration);
    const mDur = durs.length ? mean(durs) : 0.2;
    const means = feats.filter(Boolean).map((f) => f.mean);
    const uM = means.length ? mean(means) : 0;
    const uS = means.length > 1 ? Math.sqrt(mean(means.map((m) => (m - uM) ** 2))) || 1 : 1;
    const shape = (f) => { const q = resample(f.contour, 5); const m = mean(q); return q.map((x) => x - m); };
    return feats.map((f, i) => {
      if (!f) return null;
      const p = resample(f.contour, 5);
      const prevF = i > 0 ? feats[i - 1] : null, nextF = i < n - 1 ? feats[i + 1] : null;
      const ctx = [
        ...(prevF ? shape(prevF) : [0, 0, 0, 0, 0]), prevF ? f.mean - prevF.mean : 0,
        ...(nextF ? shape(nextF) : [0, 0, 0, 0, 0]), nextF ? nextF.mean - f.mean : 0,
        n > 1 ? (f.mean - uM) / uS : 0, i / Math.max(1, n - 1)
      ];
      const m = mean(p);
      // least-squares slope & curvature over t in [-1, 1]
      const t = [-1, -0.5, 0, 0.5, 1];
      const slope = t.reduce((s, x, k) => s + x * (p[k] - m), 0) / 2.5;
      const curv = p[0] + p[4] - 2 * p[2];
      const prev = i > 0 ? feats[i - 1] : null, next = i < n - 1 ? feats[i + 1] : null;
      return [
        p[0], p[1], p[2], p[3], p[4], m, slope, curv, f.range, f.minPos, f.maxPos,
        f.duration, f.duration / mDur,
        prev ? p[0] - prev.end : 0, prev ? 1 : 0,
        next ? next.start - p[4] : 0, next ? 1 : 0,
        n === 1 ? 1 : 0,
        ...ctx
      ];
    });
  }
  let model = null;
  function setModel(m) { model = m; }
  function modelProbs(x) {
    const z0 = x.map((v, i) => (v - model.mean[i]) / (model.std[i] || 1));
    let hdn = z0;
    if (model.W1) hdn = model.W1.map((row, j) => Math.tanh(row.reduce((s, w, i) => s + w * z0[i], model.b1[j])));
    const z = model.W2.map((row, k) => row.reduce((s, w, j) => s + w * hdn[j], model.b2[k]));
    const mx = Math.max(...z), e = z.map((v) => Math.exp(v - mx)), tot = e.reduce((a, b) => a + b, 0);
    return e.map((v) => v / tot);
  }

  /* Speaker reference pitch (Hz). The app stores a running profile so that
     single-syllable words can still be judged as high or low. */
  let profile = null;
  function setProfile(p) { profile = p && p.median ? p : null; }
  function getProfile() { return profile; }

  /*
   * Full analysis. `expected` = array of {surfaceTone, half3}. Returns
   * { syllables:[{tone, probs, features, seg}], frames, ref, voicedRatio }.
   */
  function analyze(samples, sampleRate, expected, opts) {
    opts = opts || {};
    const n = expected ? expected.length : null;
    const { frames } = track(samples, sampleRate);
    const voicedHz = frames.filter((f) => f.voiced).map((f) => f.f0);
    const uttMed = median(voicedHz);
    let ref = uttMed;
    if (opts.useProfile !== false && profile && profile.median) {
      // with few syllables trust the stored profile more
      const w = n && n >= 3 ? 0.5 : 0.85;
      ref = uttMed ? Math.exp(w * Math.log(profile.median) + (1 - w) * Math.log(uttMed)) : profile.median;
    }
    // the speaker median sits between high (T1/T4 start) and low (T3) pitch;
    // shift reference slightly so "mean" ≈ 0 for a mid-level voice
    const segs = ref ? segment(frames, n) : [];
    const feats = segs.map((seg) => features(frames, seg, ref));
    const vecs = featureVectors(feats);
    const syllables = segs.map((seg, i) => {
      const f = feats[i];
      if (!f) return { seg, tone: 0, probs: null, features: null };
      const exp = expected && expected[i];
      const rules = classify(f, { half3: exp && exp.half3 });
      const argmax = (p) => p.indexOf(Math.max(...p)) + 1;
      let probs = rules, tone = argmax(rules), heardBy = "rules";
      if (model && !opts.rulesOnly) {
        // Two judges: the careful-speech rules (textbook contours) and the model
        // trained on native Taiwan speech (natural, connected speech: e.g. a
        // low 3rd tone without the final rise). The expected tone counts as
        // heard if either judge hears it; otherwise report the blended guess.
        const mp = modelProbs(vecs[i]);
        const target = exp && exp.surfaceTone;
        if (target >= 1 && target <= 4 && argmax(rules) === target) { /* rules agree */ }
        else if (target >= 1 && target <= 4 && argmax(mp) === target) { probs = mp; tone = target; heardBy = "native-model"; }
        else {
          probs = mp.map((p, k) => 0.5 * p + 0.5 * rules[k]);
          tone = argmax(probs); heardBy = "blend";
        }
      }
      return { seg, tone, probs, features: f, heardBy };
    });
    return {
      syllables, frames, ref, uttMedian: uttMed,
      voicedRatio: frames.length ? voicedHz.length / frames.length : 0,
      duration: frames.length * 0.01
    };
  }

  /* Template contours (semitones vs. speaker median) for drawing guides. */
  function template(tone, half3) {
    switch (tone) {
      case 1: return [3, 3, 3, 3, 3];
      case 2: return [-1, -0.5, 0.5, 2, 3.5];
      case 3: return half3 ? [-2.5, -3.5, -4, -4, -4] : [-2, -4, -5, -4, -1];
      case 4: return [4, 3, 1, -1.5, -4];
      default: return [-1, -1.5, -2, -2.5, -3];
    }
  }

  MC.pitch = { track, segment, features, featureVectors, classify, modelProbs, setModel, getModel: () => model, analyze, template, setProfile, getProfile, median };
})(typeof window !== "undefined" ? window : globalThis);
