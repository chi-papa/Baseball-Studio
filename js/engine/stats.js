(() => {
  'use strict';

  const { isObj, isNonNegInt } = window.BMK;

  const stats = {
    name: 'stats',
    init(k) {
      const validNumMap = (m) => isObj(m) && Object.values(m).every(isNonNegInt);
      const validBatStat = (b) =>
        isObj(b) && isNonNegInt(b.pa) && isNonNegInt(b.ab) && isNonNegInt(b.h) &&
        isNonNegInt(b.hr) && isNonNegInt(b.rbi) && isNonNegInt(b.bb) && isNonNegInt(b.so);
      const validPitStat = (p) =>
        isObj(p) && isNonNegInt(p.outs) && isNonNegInt(p.pitches) && isNonNegInt(p.h) &&
        isNonNegInt(p.bb) && isNonNegInt(p.so) && isNonNegInt(p.r);

      const st = k.slice('stats', {
        pitches: {},
        allowed: {},
        batters: {},
        pitchers: {},
        pitcherOrder: { away: [], home: [] },
        summary: { subs: 0, dps: 0, sacflies: 0 },
      }, (d) =>
        validNumMap(d.pitches) && validNumMap(d.allowed) &&
        isObj(d.batters) && Object.values(d.batters).every(validBatStat) &&
        isObj(d.pitchers) && Object.values(d.pitchers).every(validPitStat) &&
        isObj(d.pitcherOrder) &&
        Array.isArray(d.pitcherOrder.away) && d.pitcherOrder.away.every((x) => typeof x === 'string') &&
        Array.isArray(d.pitcherOrder.home) && d.pitcherOrder.home.every((x) => typeof x === 'string') &&
        isObj(d.summary) && isNonNegInt(d.summary.subs) && isNonNegInt(d.summary.dps) && isNonNegInt(d.summary.sacflies)
      );

      const getBat = (id) => (st.batters[id] ||= { pa: 0, ab: 0, h: 0, hr: 0, rbi: 0, bb: 0, so: 0 });
      const getPit = (id) => (st.pitchers[id] ||= { outs: 0, pitches: 0, h: 0, bb: 0, so: 0, r: 0 });
      const recordPit = (team, id) => {
        if (!st.pitcherOrder[team].includes(id)) st.pitcherOrder[team].push(id);
        return getPit(id);
      };

      k.on('KERNEL_READY', () => {
        const ro = k.get('roster');
        if (!ro) return;
        recordPit('away', ro.teams.away.pitcher);
        recordPit('home', ro.teams.home.pitcher);
      });

      k.on('PITCHER_CHANGED', ({ team, inId }) => {
        recordPit(team, inId);
        st.summary.subs++;
      });

      k.on('PITCH_RESULT', ({ pitcherId }) => {
        st.pitches[pitcherId] = (st.pitches[pitcherId] || 0) + 1;
        getPit(pitcherId).pitches++;
      });

      k.on('OUT', ({ pitcherId }) => {
        if (pitcherId) getPit(pitcherId).outs++;
      });

      k.on('AT_BAT_END', ({ batterId, pitcherId, result }) => {
        const b = getBat(batterId);
        const p = pitcherId ? getPit(pitcherId) : null;
        b.pa++;
        if (result === 'doubleplay') st.summary.dps++;
        if (result === 'sacfly') st.summary.sacflies++;

        if (result === 'walk') {
          b.bb++;
          if (p) p.bb++;
        } else if (result === 'sacfly') {
          // 犠牲フライは打数(ab)に含めない
        } else {
          b.ab++;
          if (result === 'single' || result === 'double' || result === 'triple' || result === 'homer') {
            b.h++;
            if (p) p.h++;
            if (result === 'homer') b.hr++;
          } else if (result === 'strikeout') {
            b.so++;
            if (p) p.so++;
          }
        }
      });

      k.on('RUN_SCORED', ({ pitcherId, byPitcherId, batterId, n }) => {
        if (byPitcherId) {
          for (const [pid, runs] of Object.entries(byPitcherId)) {
            st.allowed[pid] = (st.allowed[pid] || 0) + runs;
            getPit(pid).r += runs;
          }
        } else if (pitcherId) {
          st.allowed[pitcherId] = (st.allowed[pitcherId] || 0) + n;
          getPit(pitcherId).r += n;
        }
        if (batterId) getBat(batterId).rbi += n;
      });
    },
  };

  window.BMK.stats = stats;
})();
