(() => {
  'use strict';

  const { isObj, isNonNegInt } = window.BMK;

  const log = {
    name: 'log',
    init(k) {
      const IGNORE = new Set(['STATE_RESTORED', 'DIALOGUE_SPOKEN', 'ASSETS_LOADED']);
      const entries = k.slice('log', [], (d) =>
        d.every((e) => isObj(e) && isNonNegInt(e.seq) && typeof e.type === 'string' && isObj(e.payload))
      );
      k.on('*', (ev) => {
        if (IGNORE.has(ev.type)) return;
        entries.push({ seq: entries.length, type: ev.type, payload: ev.payload });
      });
    },
  };

  window.BMK.log = log;
})();
