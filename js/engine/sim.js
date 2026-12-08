(() => {
  'use strict';

  const sim = {
    name: 'sim',
    requires: ['rules', 'resolver'],
    init(k) {
      const r = k.get('rules');
      let ended = false, n = 0;
      k.on('AT_BAT_END', () => { ended = true; });
      const pitch = () => {
        if (r.over) return;
        if (++n > 3000) throw new Error('pitch overflow');
        k.emit('PITCH_THROWN');
        k.emit('SIM_STEP');
      };
      k.sim = {
        pitch,
        atBat() { ended = false; while (!ended && !r.over) pitch(); },
        game() { while (!r.over) pitch(); },
      };
    },
  };

  window.BMK.sim = sim;
})();
