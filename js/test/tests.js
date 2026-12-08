(() => {
  'use strict';

  const {
    safeClone, FIELD_POSITIONS,
    calcDefenseRating, getFieldersMap,
  } = window.BMK;

  const tests = {
    runBulk(count, baseSeed, opts) {
      let runs = 0, home = 0, draw = 0, subs = 0, dps = 0, sfs = 0;
      const t0 = performance.now();

      for (let i = 0; i < count; i++) {
        const g = window.BMK.build(baseSeed + i, false, false, opts);
        g.sim.game();
        const r = g.get('rules');
        const sm = g.get('stats').summary;
        runs += r.score.away + r.score.home;
        if (r.winner === 'home') home++;
        if (r.winner === 'draw') draw++;
        subs += sm.subs;
        dps += sm.dps;
        sfs += sm.sacflies;
      }

      const ms = performance.now() - t0;
      const aName = opts.awaySpec ? opts.awaySpec.name : 'ビジター';
      const hName = opts.homeSpec ? opts.homeSpec.name : 'ホーム';
      return (
        `${aName} vs ${hName}：${count}試合（${Math.round(ms)}ms / ${(ms / count).toFixed(2)}ms/試合）\n`
        + `1試合あたり合計得点: ${(runs / count).toFixed(2)}\n`
        + `${hName}勝率: ${((home / count) * 100).toFixed(1)}% / 引き分け: ${draw}\n`
        + `1試合あたり 継投${(subs / count).toFixed(2)}回 / 併殺${(dps / count).toFixed(2)}個 / 犠飛${(sfs / count).toFixed(2)}本`
      );
    },

    runRepro(s) {
      const sig = () => {
        const g = window.BMK.build(s, false);
        g.sim.game();
        return JSON.stringify(g.get('log'));
      };
      const a = sig(), b = sig();
      return a === b
        ? `OK：seed ${s} で2回回して、イベントログが完全一致`
        : 'NG：ログが一致しません（どこかで Math.random 等を使っている）';
    },

    runSaveRepro(s) {
      const g1 = window.BMK.build(s, false);
      g1.sim.game();

      const g2 = window.BMK.build(s, false);
      for (let i = 0; i < 10; i++) g2.sim.atBat();
      const saved = g2.save.export();

      const g3 = window.BMK.build(s + 999, false);
      g3.save.import(saved);
      g3.sim.game();

      const ok = JSON.stringify(g1.get('log')) === JSON.stringify(g3.get('log'));
      return ok
        ? `OK：seed ${s} の10打席目で途中セーブ→ロードしても、試合終了まで完全一致`
        : 'NG：途中ロード後の展開が一致しません';
    },

    runBadSave(s) {
      const g = window.BMK.build(s, false);
      for (let i = 0; i < 5; i++) g.sim.atBat();
      const before = g.save.export();
      const validSnap = JSON.parse(before);

      const badCases = [
        ['バージョン違い', JSON.stringify({ ...validSnap, v: 999 })],
        ['未知のスライス混入', JSON.stringify({ ...validSnap, slices: { ...validSnap.slices, evil: {} } })],
        ['必須スライス欠損', JSON.stringify({ v: 3, rng: 1, slices: { rules: validSnap.slices.rules } })],
        ['スコア不整合', JSON.stringify({ ...validSnap, slices: { ...validSnap.slices, rules: { ...validSnap.slices.rules, score: { away: 99, home: 0 } } } })],
        ['負数の成績', JSON.stringify({ ...validSnap, slices: { ...validSnap.slices, stats: { ...validSnap.slices.stats, summary: { subs: -1, dps: 0, sacflies: 0 } } } })],
        ['途中スライス破損', JSON.stringify({ ...validSnap, slices: { ...validSnap.slices, stats: 'BROKEN' } })],
      ];

      const results = [];
      for (const [label, json] of badCases) {
        let rejected = false;
        try { g.save.import(json); } catch { rejected = true; }
        const intact = g.save.export() === before;
        results.push(`${rejected && intact ? 'OK' : 'NG'} [${label}] 拒否:${rejected} / 状態維持:${intact}`);
      }

      let cycRejected = false;
      try { const a = {}; a.self = a; safeClone(a); } catch { cycRejected = true; }
      results.push(`${cycRejected ? 'OK' : 'NG'} [循環参照検知] 拒否:${cycRejected}`);

      g.sim.game();
      const ref = window.BMK.build(s, false);
      ref.sim.game();
      const reproOk = JSON.stringify(g.get('log')) === JSON.stringify(ref.get('log'));
      results.push(`${reproOk ? 'OK' : 'NG'} [事後完走] 不正ロード試行後も試合結果が完全一致`);

      return results.join('\n');
    },

    runScenarios() {
      const build = window.BMK.build;
      const PRESET_TEAMS = window.BMK.PRESET_TEAMS;
      const res = [];
      const run = (name, fn) => {
        try {
          const ok = fn();
          res.push(`${ok ? 'OK' : 'NG'} ${name}`);
        } catch (e) {
          res.push(`NG ${name} (${e.message})`);
        }
      };
      const mkRunner = (ro, pid, pitcherId) => ({
        id: pid, name: ro.players[pid].name, pitcherId, pitcherName: ro.players[pitcherId].name
      });

      run('1. 2アウト満塁からの得点', () => {
        const g = build(1, false);
        const r = g.get('rules'), ro = g.get('roster');
        const [b1, b2, b3] = ro.teams.away.lineup;
        const hp = ro.teams.home.pitcher;
        r.outs = 2;
        r.bases = [mkRunner(ro, b1, hp), mkRunner(ro, b2, hp), mkRunner(ro, b3, hp)];
        g.emit('BATTED', { result: 'triple' });
        return r.score.away === 3 && r.bases[2]?.id === b1 && r.outs === 2;
      });

      run('2. サヨナラホームラン', () => {
        const g = build(1, false);
        const r = g.get('rules');
        r.inning = 9; r.half = 'bottom'; r.score = { away: 2, home: 2 };
        r.innings = { away: [0,0,0,0,0,0,0,0,2], home: [0,0,0,0,0,0,0,0,2] };
        g.emit('BATTED', { result: 'homer' });
        const logLen = g.get('log').length;
        g.emit('BATTED', { result: 'homer' });
        return r.over && r.winner === 'home' && r.score.home === 3 && g.get('log').length === logLen + 1;
      });

      run('3. サヨナラ犠牲フライ', () => {
        const g = build(1, false);
        const r = g.get('rules'), ro = g.get('roster');
        r.inning = 9; r.half = 'bottom'; r.outs = 1;
        r.score = { away: 1, home: 1 };
        r.innings = { away: [0,0,0,0,0,0,0,0,1], home: [0,0,0,0,0,0,0,0,1] };
        const r3 = ro.teams.home.lineup[8], vp = ro.teams.away.pitcher, h1 = ro.teams.home.lineup[0];
        r.bases = [null, null, mkRunner(ro, r3, vp)];
        g.emit('BATTED', { result: 'flyout' });
        const bat = g.get('stats').batters[h1];
        return r.over && r.winner === 'home' && r.score.home === 2 && r.outs === 1 && bat.pa === 1 && bat.ab === 0 && bat.rbi === 1;
      });

      run('4. 満塁での押し出し四球', () => {
        const g = build(1, false);
        const r = g.get('rules'), ro = g.get('roster');
        const [b1, b2, b3] = ro.teams.away.lineup;
        const hp = ro.teams.home.pitcher;
        r.bases = [mkRunner(ro, b1, hp), mkRunner(ro, b2, hp), mkRunner(ro, b3, hp)];
        r.balls = 3;
        g.emit('PITCH_RESULT', { kind: 'BALL' });
        return r.score.away === 1 && r.bases[0] !== null && r.bases[1] !== null && r.bases[2] !== null;
      });

      run('5. 併殺打によるイニング終了', () => {
        const g = build(1, false);
        const r = g.get('rules'), ro = g.get('roster');
        const [b1, b2] = ro.teams.away.lineup;
        const hp = ro.teams.home.pitcher;
        r.outs = 1;
        r.bases = [mkRunner(ro, b1, hp), null, mkRunner(ro, b2, hp)];
        g.emit('BATTED', { result: 'doubleplay' });
        return r.score.away === 0 && r.half === 'bottom' && r.outs === 0;
      });

      run('6. 投手交代後の責任走者失点', () => {
        const g = build(1, false);
        const r = g.get('rules'), ro = g.get('roster');
        const starterId = ro.teams.home.pitcher;
        const relieverId = ro.teams.home.bullpen[0];
        const r3 = ro.teams.away.lineup[0];
        r.bases = [null, null, mkRunner(ro, r3, starterId)];
        g.emit('SUBSTITUTE_PITCHER', { team: 'home' });
        g.emit('BATTED', { result: 'single' });
        const st = g.get('stats').pitchers;
        return st[starterId].r === 1 && (st[relieverId]?.r || 0) === 0;
      });

      run('7. 9回表終了時ホームリード', () => {
        const g = build(1, false);
        const r = g.get('rules');
        r.inning = 9; r.half = 'top'; r.outs = 2;
        r.score = { away: 1, home: 3 };
        r.innings = { away: [0,0,0,0,0,0,0,0,1], home: [0,0,0,0,0,0,0,3] };
        g.emit('BATTED', { result: 'strikeout' });
        return r.over && r.winner === 'home' && r.innings.home[8] === 'X';
      });

      run('8. 9回裏終了時同点→延長', () => {
        const g = build(1, false);
        const r = g.get('rules');
        r.inning = 9; r.half = 'bottom'; r.outs = 2;
        r.score = { away: 2, home: 2 };
        r.innings = { away: [0,0,0,0,0,0,0,0,2], home: [0,0,0,0,0,0,0,0,2] };
        g.emit('BATTED', { result: 'strikeout' });
        return !r.over && r.inning === 10 && r.half === 'top';
      });

      run('9. 延長12回終了時の引き分け', () => {
        const g = build(1, false);
        const r = g.get('rules');
        r.inning = 12; r.half = 'bottom'; r.outs = 2;
        r.score = { away: 2, home: 2 };
        g.emit('BATTED', { result: 'strikeout' });
        return r.over && r.winner === 'draw';
      });

      run('10. 不正セーブ後の状態維持', () => {
        const g = build(1, false);
        g.sim.atBat();
        const before = g.save.export();
        let failed = false;
        try { g.save.import('{"v":3,"rng":1,"slices":{"rules":{"inning":99}}}'); } catch { failed = true; }
        return failed && g.save.export() === before;
      });

      run('11. 守備・肩・走力の総合守備評価計算', () => {
        const g = build(1, false);
        const ss = g.rosterApi.createCustomPlayer('batter', '名手遊撃', 'home', {
          pos: 'SS', stats: { contact: 50, power: 50, eye: 50, fielding: 90, arm: 80, speed: 85 }
        });
        const defScore = calcDefenseRating(ss, 'SS');
        return defScore === Math.round(90 * 0.45 + 80 * 0.25 + 85 * 0.30);
      });

      run('12. 新6球団(30名)＋ドラフト170名の整合性', () => {
        const g = build(1, false, false, { awaySpec: PRESET_TEAMS.gale, homeSpec: PRESET_TEAMS.astral });
        const ro = g.get('roster');
        const fMap = getFieldersMap(g, 'home');
        return ro.teams.away.name === 'ゲイル・ファルコンズ' &&
               ro.teams.home.name === 'アストラル・コメッツ' &&
               ro.teams.away.bench.length === 8 &&
               ro.teams.away.rotation.length === 5 &&
               (window.BMK.DRAFT_POOL || []).length === 170 &&
               FIELD_POSITIONS.every((pos) => Boolean(fMap[pos]));
      });

      const pass = res.filter((x) => x.startsWith('OK')).length;
      return `状況別テスト結果: ${pass}/${res.length} 通過\n` + res.join('\n');
    },
  };

  window.BMK.tests = tests;
})();
