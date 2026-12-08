window.onerror = (msg, src, line) => {
  const el = document.getElementById('out');
  if (el) el.textContent += `[ERROR] ${msg}\n場所: ${src}:${line}\n`;
};


(() => {
  'use strict';

  const {
    createKernel, PRESET_TEAMS, safeClone, validateTeamMembersArray,
    roster, rules, stats, resolver, manager, sim,
    log, save, assets, dialogue, ui, tests,
  } = window.BMK;

  function build(seed, withUi, withLog = true, options = {}) {
    const k = createKernel(seed);
    k._buildOptions = options;
    [roster, rules, stats, resolver, manager, sim].forEach((p) => k.use(p));
    if (withLog) k.use(log).use(save);
    if (withUi) k.use(assets).use(dialogue).use(ui);
    k.boot();
    return k;
  }

  window.BMK.build = build;

  if (typeof document !== 'undefined') {
    const $ = (id) => document.getElementById(id);
    let k = null, timer = null;
    let customSeq = 1;

    const populateTeamSelects = () => {
      const selA = $('selAway'), selH = $('selHome');
      const prevA = selA.value || 'royal';
      const prevH = selH.value || 'power';
      selA.replaceChildren(); selH.replaceChildren();

      const entries = [
        ['random', 'ランダム自動生成'],
        ...Object.entries(PRESET_TEAMS).map(([key, t]) => [key, t.name]),
      ];
      for (const [val, label] of entries) {
        const o1 = document.createElement('option');
        o1.value = val; o1.textContent = label;
        selA.appendChild(o1);

        const o2 = document.createElement('option');
        o2.value = val; o2.textContent = label;
        selH.appendChild(o2);
      }
      selA.value = PRESET_TEAMS[prevA] || prevA === 'random' ? prevA : 'royal';
      selH.value = PRESET_TEAMS[prevH] || prevH === 'random' ? prevH : 'power';
    };

    const seed = () => parseInt($('seed').value, 10) || 1;
    const stop = () => { clearInterval(timer); timer = null; $('bAuto').textContent = '自動再生'; };
    const fresh = () => {
      stop();
      const awayKey = $('selAway').value;
      const homeKey = $('selHome').value;
      k = build(seed(), true, true, {
        awaySpec: PRESET_TEAMS[awayKey] || null,
        homeSpec: PRESET_TEAMS[homeKey] || null,
      });
      k.on('GAME_END', stop);
    };

    populateTeamSelects();

    $('bNew').onclick = fresh;
    $('bPitch').onclick = () => { stop(); k.sim.pitch(); };
    $('bAtBat').onclick = () => { stop(); k.sim.atBat(); };
    $('bGame').onclick = () => { stop(); k.sim.game(); };
    $('bAuto').onclick = () => {
      if (timer) return stop();
      if (k.get('rules').over) return;
      $('bAuto').textContent = '停止';
      const interval = parseInt($('autoSpeed').value, 10) || 750;
      timer = setInterval(() => {
        if (k.get('rules').over) stop();
        else k.sim.pitch();
      }, interval);
    };
    $('autoSpeed').onchange = () => {
      if (timer) { stop(); $('bAuto').click(); }
    };

    $('bAddTeam').onclick = () => {
      try {
        const raw = $('teamJsonBox').value;
        if (!raw.trim()) throw new Error('JSONが空です');
        if (raw.length > 256 * 1024) throw new Error('JSONサイズが大きすぎます');
        const parsed = safeClone(JSON.parse(raw));
        validateTeamMembersArray(parsed);
        const tName = ($('customTeamName').value || '').trim() || `カスタム球団${customSeq}`;
        const tColor = $('customTeamColor').value || '#0d9488';
        const key = `custom_${customSeq++}`;
        PRESET_TEAMS[key] = { name: tName, color: tColor, members: parsed };
        populateTeamSelects();
        $('selHome').value = key;
        fresh();
        $('out').textContent = `OK：「${tName}」（13名）を登録し、ホームチームに設定しました`;
      } catch (e) {
        $('out').textContent = `チーム登録エラー: ${e.message}`;
      }
    };

    $('bExport').onclick = () => {
      stop();
      $('saveBox').value = k.save.export();
      $('out').textContent = '現在の状態をJSONテキストに書き出しました';
    };
    $('bImport').onclick = () => {
      stop();
      try {
        k.save.import($('saveBox').value);
        $('out').textContent = 'JSONテキストから試合状態を復元しました';
      } catch (e) {
        $('out').textContent = `復元エラー: ${e.message}`;
      }
    };

    const getMatchupOpts = () => ({
      awaySpec: PRESET_TEAMS[$('selAway').value] || null,
      homeSpec: PRESET_TEAMS[$('selHome').value] || null,
    });

    $('bBulk').onclick = () => { $('out').textContent = tests.runBulk(100, seed(), getMatchupOpts()); };
    $('bBulk1000').onclick = () => { $('out').textContent = tests.runBulk(1000, seed(), getMatchupOpts()); };
    $('bRepro').onclick = () => { $('out').textContent = tests.runRepro(seed()); };
    $('bSaveRepro').onclick = () => { $('out').textContent = tests.runSaveRepro(seed()); };
    $('bBadSave').onclick = () => { $('out').textContent = tests.runBadSave(seed()); };
    $('bScenario').onclick = () => { $('out').textContent = tests.runScenarios(); };

    fresh();
  }
})();
