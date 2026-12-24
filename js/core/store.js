/* Progress and settings saved in the browser (localStorage). No accounts. */
(function (root) {
  const MC = (root.MC = root.MC || {});
  const KEY = "mc.v1";
  let data;
  try { data = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { data = {}; }
  data.settings = Object.assign({ showPinyin: true, showEnglish: true, rate: 0.9, voiceName: null }, data.settings);
  data.progress = data.progress || {};
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { /* private mode */ } };

  function lp(id) {
    return (data.progress[id] = data.progress[id] || { learned: {}, best: {}, games: {} });
  }

  MC.store = {
    settings: data.settings,
    saveSettings: save,
    lesson: lp,
    setLearned(id, word, v) { lp(id).learned[word] = !!v; save(); },
    isLearned: (id, word) => !!lp(id).learned[word],
    setBest(id, key, score) { const p = lp(id); if (!(p.best[key] >= score)) { p.best[key] = score; save(); } },
    best: (id, key) => lp(id).best[key],
    setGame(id, game, score) { const p = lp(id); if (!(p.games[game] >= score)) { p.games[game] = score; save(); } },
    game: (id, game) => lp(id).games[game],
    get profile() { return data.profile || null; },
    /* running estimate of the learner's typical voice pitch */
    updateProfile(medianHz) {
      if (!medianHz || medianHz < 60 || medianHz > 500) return;
      const p = data.profile || { median: medianHz, n: 0 };
      const w = 1 / Math.min(20, p.n + 1);
      p.median = Math.exp((1 - w) * Math.log(p.median) + w * Math.log(medianHz));
      p.n++;
      data.profile = p; save();
      if (MC.pitch) MC.pitch.setProfile(p);
    },
    resetProfile() { delete data.profile; save(); if (MC.pitch) MC.pitch.setProfile(null); },
    resetAll() { localStorage.removeItem(KEY); location.reload(); }
  };
  if (MC.pitch && data.profile) MC.pitch.setProfile(data.profile);
})(window);
