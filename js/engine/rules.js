(() => {
  'use strict';

  const {
    MAX_INNING, isObj, isNonNegInt, isIntIn,
    matchup, getFieldersMap, getPlayer,
  } = window.BMK;

  const rules = {
    name: 'rules',
    requires: ['roster'],
    init(k) {
      const validRunner = (x) =>
        x === null || (
          isObj(x) &&
          typeof x.id === 'string' && x.id.length > 0 &&
          typeof x.name === 'string' && x.name.length > 0 &&
          typeof x.pitcherId === 'string' && x.pitcherId.length > 0 &&
          typeof x.pitcherName === 'string' && x.pitcherName.length > 0
        );
      const validInningsArr = (arr) =>
        Array.isArray(arr) && arr.length <= MAX_INNING && arr.every((v) => isNonNegInt(v) || v === 'X');
      const sumInnings = (arr) => arr.reduce((acc, v) => acc + (typeof v === 'number' ? v : 0), 0);
      const validWinners = new Set([null, 'away', 'home', 'draw']);

      const s = k.slice('rules', {
        inning: 1, half: 'top', outs: 0, balls: 0, strikes: 0,
        bases: [null, null, null],
        score: { away: 0, home: 0 },
        hits: { away: 0, home: 0 },
        innings: { away: [], home: [] },
        order: { away: 0, home: 0 },
        over: false, winner: null,
      }, (d) =>
        isIntIn(d.inning, 1, MAX_INNING) &&
        (d.half === 'top' || d.half === 'bottom') &&
        isIntIn(d.outs, 0, 3) &&
        isIntIn(d.balls, 0, 4) &&
        isIntIn(d.strikes, 0, 3) &&
        Array.isArray(d.bases) && d.bases.length === 3 && d.bases.every(validRunner) &&
        isObj(d.score) && isNonNegInt(d.score.away) && isNonNegInt(d.score.home) &&
        isObj(d.hits) && isNonNegInt(d.hits.away) && isNonNegInt(d.hits.home) &&
        isObj(d.innings) && validInningsArr(d.innings.away) && validInningsArr(d.innings.home) &&
        sumInnings(d.innings.away) === d.score.away && sumInnings(d.innings.home) === d.score.home &&
        isObj(d.order) && isIntIn(d.order.away, 0, 8) && isIntIn(d.order.home, 0, 8) &&
        typeof d.over === 'boolean' && validWinners.has(d.winner) &&
        (d.over ? d.winner !== null : d.winner === null)
      );
      const off = () => (s.half === 'top' ? 'away' : 'home');
      const defTeam = () => (s.half === 'top' ? 'home' : 'away');

      const startHalf = () => {
        if (s.over) return;
        const t = off();
        if (s.innings[t][s.inning - 1] === undefined) s.innings[t][s.inning - 1] = 0;
        const m = matchup(k);
        k.emit('HALF_START', { inning: s.inning, half: s.half, batterId: m.batter.id, pitcherId: m.pitcher.id });
      };

      const finish = (winner) => {
        if (s.over) return;
        s.over = true;
        s.winner = winner;
        k.emit('GAME_END', { winner, score: { ...s.score } });
      };

      const addRuns = (scorers, batter = null) => {
        const n = scorers.length;
        if (!n || s.over) return s.over;
        const t = off();
        s.score[t] += n;
        s.innings[t][s.inning - 1] = (s.innings[t][s.inning - 1] || 0) + n;

        const byPitcherId = {};
        for (const r of scorers) {
          byPitcherId[r.pitcherId] = (byPitcherId[r.pitcherId] || 0) + 1;
        }

        const curP = matchup(k).pitcher;
        k.emit('RUN_SCORED', {
          team: t,
          n,
          pitcherId: curP.id,
          pitcher: curP.name,
          byPitcherId,
          batterId: batter ? batter.id : null,
          batter: batter ? batter.name : null,
        });
        if (s.half === 'bottom' && s.inning >= 9 && s.score.home > s.score.away) {
          finish('home');
          return true;
        }
        return false;
      };

      const endHalf = () => {
        if (s.over) return;
        k.emit('HALF_END', { inning: s.inning, half: s.half });
        s.outs = 0; s.bases = [null, null, null];
        if (s.half === 'top') {
          if (s.inning >= 9 && s.score.home > s.score.away) {
            s.innings.home[s.inning - 1] = 'X';
            return finish('home');
          }
          s.half = 'bottom';
        } else {
          if (s.inning >= 9 && s.score.home !== s.score.away)
            return finish(s.score.home > s.score.away ? 'home' : 'away');
          if (s.inning >= MAX_INNING) return finish('draw');
          s.half = 'top'; s.inning++;
        }
        startHalf();
      };

      const out = () => {
        if (s.over) return;
        s.outs++;
        const curP = matchup(k).pitcher;
        k.emit('OUT', { team: off(), outs: s.outs, pitcherId: curP.id, pitcher: curP.name });
        if (s.outs >= 3) endHalf();
      };

      const forceAdvance = (b) => {
        const scored = [];
        if (b[0]) {
          if (b[1]) {
            if (b[2]) scored.push(b[2]);
            b[2] = b[1];
          }
          b[1] = b[0];
          b[0] = null;
        }
        return scored;
      };

      const resolveAtBat = (result, battedMeta = {}) => {
        if (s.over) return;
        const team = off();
        const { batter, pitcher } = matchup(k);
        const runner = { id: batter.id, name: batter.name, pitcherId: pitcher.id, pitcherName: pitcher.name };
        const b = s.bases;
        const willEnd = s.outs >= 2;

        const actualResult = (result === 'flyout' && !willEnd && b[2]) ? 'sacfly' : result;

        if (actualResult === 'single' || actualResult === 'double' || actualResult === 'triple' || actualResult === 'homer') {
          s.hits[team]++;
        }
        k.emit('AT_BAT_END', {
          team,
          batterId: batter.id,
          batter: batter.name,
          pitcherId: pitcher.id,
          pitcher: pitcher.name,
          result: actualResult,
          zone: battedMeta.zone || null,
          tx: battedMeta.tx ?? null,
          ty: battedMeta.ty ?? null,
        });
        s.balls = 0; s.strikes = 0;
        s.order[team] = (s.order[team] + 1) % 9;

        const fielders = getFieldersMap(k, defTeam());
        const ofArmAvg = ((fielders.LF?.stats.arm ?? 50) + (fielders.CF?.stats.arm ?? 50) + (fielders.RF?.stats.arm ?? 50)) / 3;
        const zoneFielder = battedMeta.zone ? fielders[battedMeta.zone] : null;
        const throwArm = zoneFielder ? (zoneFielder.stats.arm ?? 50) : ofArmAvg;

        switch (actualResult) {
          case 'walk': {
            const scored = forceAdvance(b);
            b[0] = runner;
            addRuns(scored, batter);
            break;
          }
          case 'single': {
            const scored = [];
            const next = [runner, null, null];
            if (b[2]) scored.push(b[2]);
            if (b[1]) {
              const r2Speed = getPlayer(k, b[1].id)?.stats.speed ?? 50;
              const baseProb = s.outs === 2 ? 0.72 : 0.55;
              const scoreProb = Math.min(0.95, Math.max(0.15, baseProb + (r2Speed - 50) / 160 - (throwArm - 50) / 160));
              if (k.rng() < scoreProb) scored.push(b[1]);
              else next[2] = b[1];
            }
            if (b[0]) {
              const r1Speed = getPlayer(k, b[0].id)?.stats.speed ?? 50;
              const firstToThirdProb = Math.min(0.75, Math.max(0.05, 0.28 + (r1Speed - 50) / 180 - (throwArm - 50) / 200));
              if (!next[2] && k.rng() < firstToThirdProb) next[2] = b[0];
              else next[1] = b[0];
            }
            s.bases = next;
            addRuns(scored, batter);
            break;
          }
          case 'double': {
            const scored = [b[2], b[1]].filter(Boolean);
            if (b[0]) {
              const r1Speed = getPlayer(k, b[0].id)?.stats.speed ?? 50;
              const scoreFromFirst = Math.min(0.85, Math.max(0.05, 0.25 + (r1Speed - 50) / 140 - (throwArm - 50) / 160));
              if (k.rng() < scoreFromFirst) scored.push(b[0]);
              else s.bases = [null, runner, b[0]];
            }
            if (!b[0] || scored.includes(b[0])) s.bases = [null, runner, null];
            addRuns(scored, batter);
            break;
          }
          case 'triple': {
            const scored = b.filter(Boolean);
            s.bases = [null, null, runner];
            addRuns(scored, batter);
            break;
          }
          case 'homer': {
            const scored = [...b.filter(Boolean), runner];
            s.bases = [null, null, null];
            addRuns(scored, batter);
            break;
          }
          case 'groundout': {
            if (!willEnd) {
              const scored = [];
              if (b[2]) {
                const r3Speed = getPlayer(k, b[2].id)?.stats.speed ?? 50;
                const goProb = Math.min(0.85, Math.max(0.15, 0.50 + (r3Speed - 50) / 200));
                if (k.rng() < goProb) { scored.push(b[2]); b[2] = null; }
              }
              if (b[1] && !b[2] && k.rng() < 0.50) { b[2] = b[1]; b[1] = null; }
              if (b[0] && !b[1]) { b[1] = b[0]; b[0] = null; }
              if (addRuns(scored, batter)) return;
            }
            out();
            break;
          }
          case 'sacfly': {
            const scored = b[2] ? [b[2]] : [];
            b[2] = null;
            if (addRuns(scored, batter)) return;
            out();
            break;
          }
          case 'flyout':
          case 'strikeout': {
            out();
            break;
          }
          case 'doubleplay': {
            const prior = s.outs;
            b[0] = null;
            if (prior === 0) {
              const scored = b[2] ? [b[2]] : [];
              b[2] = b[1]; b[1] = null;
              if (addRuns(scored)) return;
            }
            out();
            if (!s.over) out();
            break;
          }
        }
      };

      k.on('PITCH_RESULT', ({ kind }) => {
        if (s.over) return;
        if (kind === 'BALL') { if (++s.balls >= 4) resolveAtBat('walk'); }
        else if (kind === 'STRIKE_LOOK' || kind === 'STRIKE_SWING') { if (++s.strikes >= 3) resolveAtBat('strikeout'); }
        else if (kind === 'FOUL') { if (s.strikes < 2) s.strikes++; }
      });
      k.on('BATTED', (ev) => { if (!s.over) resolveAtBat(ev.result, ev); });

      k.on('KERNEL_READY', () => {
        k.emit('GAME_START');
        startHalf();
      });
    },
  };

  window.BMK.rules = rules;
})();
