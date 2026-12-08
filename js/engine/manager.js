(() => {
  'use strict';

  const manager = {
    name: 'manager',
    requires: ['roster', 'rules', 'stats'],
    init(k) {
      const ro = k.get('roster'), r = k.get('rules'), st = k.get('stats');
      k.on('AT_BAT_END', ({ team }) => {
        if (r.over) return;
        const def = team === 'away' ? 'home' : 'away';
        const tm = ro.teams[def];
        if (!tm.bullpen.length) return;
        const pid = tm.pitcher;
        const n = st.pitches[pid] || 0;
        const ra = st.allowed[pid] || 0;
        if (n >= 100 || (n >= 70 && ra >= 4)) k.emit('SUBSTITUTE_PITCHER', { team: def });
      });
    },
  };

  window.BMK.manager = manager;
})();
