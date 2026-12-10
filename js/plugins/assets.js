(() => {
  'use strict';

  const ns = 'http://www.w3.org/2000/svg';

  // カラーパレット文字マップ
  // K:黒輪郭, T:チーム色, D:チーム暗色, W:白ユニ, G:影グレー
  // S:肌色, H:肌影, B:バット木色, L:革グラブ, M:キャッチャー防具, E:白目/光
  const SPRITES = {
    pitcher_idle: [
      '.....KKKKKK.....',
      '....KTTTTTTK....',
      '...KTTTTTTWWK...',
      '...KKKKKKKKKK...',
      '....KSSKKSSK....',
      '....KSSSSSSK....',
      '.....KSHHSK.....',
      '...KKWWWWWWKK...',
      '..KTTWWWWWWTTK..',
      '..KLLWWWWWWSSK..',
      '...KKTTTTTTKK...',
      '....KWWWWWWK....',
      '....KWWKKWWK....',
      '....KTTKKTTK....',
      '...KKTKKKKTKK...',
      '...KKKKKKKKKK...',
    ],
    pitcher_throw: [
      '......KKKKKK....',
      '.....KTTTTTTK...',
      '....KTTTTTTWWK..',
      '....KKKKKKKKKK..',
      '.....KSSKKSSK...',
      '.....KSSSSSSK...',
      '..KK..KSHHSK....',
      '.KLLKWWWWWWKK...',
      '..KKWWWWWWWWTTK.',
      '....KWWWWWWKSSK.',
      '....KTTTTTTK.KK.',
      '...KWWWWWWWWK...',
      '..KWWKK..KKWWK..',
      '..KTTK....KTTK..',
      '.KKTKK....KKTKK.',
      '.KKKK......KKKK.',
    ],
    batter_idle: [
      '....KKKKKK...KK.',
      '...KTTTTTTK.KBBK',
      '..KTTTTTTWWKKBK.',
      '..KKKKKKKKKKBK..',
      '...KSSKKSSKBK...',
      '...KSSSSSSKBK...',
      '....KSHHSKBK....',
      '..KKWWWWWWKK....',
      '.KTTWWWWWWTTK...',
      '.KSSWWWWWWSSK...',
      '..KKTTTTTTKK....',
      '...KWWWWWWK.....',
      '...KWWKKWWK.....',
      '...KTTKKTTK.....',
      '..KKTKKKKTKK....',
      '..KKKKKKKKKK....',
    ],
    batter_swing: [
      '.....KKKKKK.....',
      '....KTTTTTTK....',
      '...KTTTTTTWWK...',
      '...KKKKKKKKKK...',
      '....KSSKKSSK....',
      '....KSSSSSSK....',
      '.....KSHHSK.....',
      'KKKKKWWWWWWKK...',
      'KBBBBWWWWWWTTK..',
      'KKKKKWWWWWWSSK..',
      '....KTTTTTTKK...',
      '...KWWWWWWWWK...',
      '..KWWKK..KKWWK..',
      '..KTTK....KTTK..',
      '.KKTKK....KKTKK.',
      '.KKKK......KKKK.',
    ],
    fielder_idle: [
      '.....KKKKKK.....',
      '....KTTTTTTK....',
      '...KTTTTTTWWK...',
      '...KKKKKKKKKK...',
      '....KSSKKSSK....',
      '....KSSSSSSK....',
      '.....KSHHSK.....',
      '...KKWWWWWWKK...',
      '..KTTWWWWWWTTK..',
      '.KLLKWWWWWWKSSK.',
      '.KLLKTTTTTTKKK..',
      '..KKKWWWWWWK....',
      '...KWWKKKKWWK...',
      '...KTTK..KTTK...',
      '..KKTKK..KKTKK..',
      '..KKKK....KKKK..',
    ],
    fielder_catch: [
      '.KK..KKKKKK.....',
      'KLLKKTTTTTTK....',
      'KLLKTTTTTTWWK...',
      '.KKKKKKKKKKKK...',
      '..KTTKSSKKSSK...',
      '...KKKSSSSSSK...',
      '.....KSHHSK.....',
      '....KWWWWWWKK...',
      '....KWWWWWWTTK..',
      '....KWWWWWWSSK..',
      '....KTTTTTTKK...',
      '...KWWWWWWWWK...',
      '..KWWKK..KKWWK..',
      '..KTTK....KTTK..',
      '.KKTKK....KKTKK.',
      '.KKKK......KKKK.',
    ],
    catcher_idle: [
      '.....KKKKKK.....',
      '....KTTTTTTK....',
      '...KTTTTTTTTK...',
      '...KKKKKKKKKK...',
      '...KMKSSKKMK....',
      '...KMKKKKKMK....',
      '....KMMMMMK.....',
      '..KKTMMMMMTKK...',
      '.KTTMTTTTTTMTTK.',
      '.KLLKMMMMMMKSSK.',
      '.KLLKTTTTTTKKK..',
      '..KKKWWWWWWK....',
      '...KMMKKKKMMK...',
      '...KMMK..KMMK...',
      '..KKMKK..KKMKK..',
      '..KKKK....KKKK..',
    ],
    runner_run1: [
      '.....KKKKKK.....',
      '....KTTTTTTK....',
      '...KTTTTTTWWK...',
      '...KKKKKKKKKK...',
      '....KSSKKSSK....',
      '....KSSSSSSK....',
      '.....KSHHSK.....',
      '..KKKWWWWWWKK...',
      '.KTTWWWWWWWWTTK.',
      '.KSSKWWWWWWKSSK.',
      '..KKKTTTTTTKKK..',
      '...KWWWWWWWWK...',
      '..KWWKK..KKWWK..',
      '.KTTKK....KKTTK.',
      '.KKKK......KKKK.',
      '................',
    ],
    runner_run2: [
      '................',
      '.....KKKKKK.....',
      '....KTTTTTTK....',
      '...KTTTTTTWWK...',
      '...KKKKKKKKKK...',
      '....KSSKKSSK....',
      '....KSSSSSSK....',
      '.....KSHHSK.....',
      '...KKWWWWWWKK...',
      '..KTTWWWWWWTTK..',
      '..KSSWWWWWWSSK..',
      '...KKTTTTTTKK...',
      '....KWWWWWWK....',
      '....KWWKKWWK....',
      '....KTTKKTTK....',
      '...KKKKKKKKKK...',
    ],
  };

  const buildSvgFromGrid = (grid, teamColor, flip = false) => {
    const svg = document.createElementNS(ns, 'svg');
    svg.setAttribute('viewBox', '0 0 16 16');
    svg.setAttribute('shape-rendering', 'crispEdges');

    const palette = {
      K: '#0f172a',
      T: teamColor || '#2563eb',
      W: '#f8fafc',
      S: '#fcd3a1',
      H: '#e5a973',
      B: '#d97706',
      L: '#92400e',
      M: '#475569',
    };

    const g = document.createElementNS(ns, 'g');
    if (flip) g.setAttribute('transform', 'translate(16, 0) scale(-1, 1)');

    for (let y = 0; y < grid.length; y++) {
      const row = grid[y];
      let x = 0;
      while (x < row.length) {
        const ch = row[x];
        if (ch === '.' || !palette[ch]) {
          x++;
          continue;
        }
        let w = 1;
        while (x + w < row.length && row[x + w] === ch) w++;
        const rect = document.createElementNS(ns, 'rect');
        rect.setAttribute('x', String(x));
        rect.setAttribute('y', String(y));
        rect.setAttribute('width', String(w));
        rect.setAttribute('height', '1');
        rect.setAttribute('fill', palette[ch]);
        g.appendChild(rect);
        x += w;
      }
    }

    svg.appendChild(g);
    return svg;
  };

  const assets = {
    name: 'assets',
    init(k) {
      const images = Object.create(null);

      const makePixelSvg = (color, role = 'fielder', pose = 'idle', opts = {}) => {
        let key = `${role}_${pose}`;
        if (!SPRITES[key]) {
          if (role === 'catcher') key = 'catcher_idle';
          else if (role === 'runner') key = pose === 'run2' ? 'runner_run2' : 'runner_run1';
          else key = SPRITES[`${role}_idle`] ? `${role}_idle` : 'fielder_idle';
        }
        return buildSvgFromGrid(SPRITES[key], color, Boolean(opts.flip));
      };

      const renderActor = (container, player, teamColor) => {
        if (!container) return;
        container.replaceChildren();
        const role = player?.role === 'pitcher'
          ? 'pitcher'
          : (player?.pos === 'C' ? 'catcher' : 'batter');
        const flip = role === 'batter' && player?.bats === 'L';
        const svg = makePixelSvg(teamColor, role, 'idle', { flip });
        svg.setAttribute('width', '100%');
        svg.setAttribute('height', '100%');
        container.appendChild(svg);
      };

      k.assets = {
        registerImage(key, spec) {
          images[key] = spec;
          k.emit('ASSETS_LOADED', { key });
        },
        getImage(key) {
          return images[key] || null;
        },
        makePixelSvg,
        renderActor,
      };
    },
  };

  window.BMK.assets = assets;
})();
