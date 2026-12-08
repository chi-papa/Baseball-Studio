(() => {
  'use strict';

  const save = {
    name: 'save',
    init(k) {
      const MAX_JSON_BYTES = 512 * 1024;
      k.save = {
        export() {
          return JSON.stringify(k.snapshot());
        },
        import(json) {
          if (typeof json !== 'string' || !json.trim()) throw new Error('セーブデータが空です');
          if (json.length > MAX_JSON_BYTES) throw new Error('セーブデータが大きすぎます');
          const snap = JSON.parse(json);
          k.restore(snap);
        },
      };
    },
  };

  window.BMK.save = save;
})();
