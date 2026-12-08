(() => {
  'use strict';

  const { isObj } = window.BMK;

  const assets = {
    name: 'assets',
    init(k) {
      const sprites = new Map();
      const images = new Map();
      const ns = 'http://www.w3.org/2000/svg';

      const makePixelSvg = (color, role = 'batter', pose = 'idle') => {
        const svg = document.createElementNS(ns, 'svg');
        svg.setAttribute('viewBox', '0 0 16 16');
        svg.setAttribute('class', 'pixel-art');
        const rect = (x, y, w, h, fill) => {
          const el = document.createElementNS(ns, 'rect');
          el.setAttribute('x', x); el.setAttribute('y', y);
          el.setAttribute('width', w); el.setAttribute('height', h);
          el.setAttribute('fill', fill);
          svg.appendChild(el);
        };
        rect(4, 1, 8, 3, color);
        rect(3, 3, 10, 1, color);
        rect(4, 4, 8, 5, '#f6c89f');
        rect(6, 5, 1, 2, '#111827');
        rect(9, 5, 1, 2, '#111827');
        rect(4, 9, 8, 4, '#ffffff');
        rect(3, 9, 2, 3, color);
        rect(11, 9, 2, 3, color);
        rect(5, 13, 2, 2, color);
        rect(9, 13, 2, 2, color);
        if (role === 'pitcher' || role === 'fielder') {
          rect(2, 9, 2, 3, '#92400e');
        } else if (role === 'batter') {
          if (pose === 'swing') rect(11, 7, 4, 1, '#d97706');
          else rect(12, 3, 1, 7, '#d97706');
        }
        return svg;
      };

      k.assets = {
        registerSprite(id, spec) { sprites.set(id, spec); },
        registerImage(id, spec) { images.set(id, spec); },
        getImage(id) { return images.get(id) || null; },
        makePixelSvg,
        async loadManifest(url = 'assets/assets.json') {
          try {
            const res = await fetch(url);
            if (!res.ok) return false;
            const data = await res.json();
            if (isObj(data.sprites)) {
              for (const [id, spec] of Object.entries(data.sprites)) sprites.set(id, spec);
            }
            if (isObj(data.images)) {
              for (const [id, spec] of Object.entries(data.images)) images.set(id, spec);
            }
            k.emit('ASSETS_LOADED');
            return true;
          } catch {
            return false;
          }
        },
        renderActor(slotEl, player, teamColor) {
          slotEl.replaceChildren();
          const spec = player && sprites.get(player.visual.spriteId);
          if (spec && typeof spec.src === 'string') {
            const img = document.createElement('img');
            img.src = spec.src;
            img.alt = player.name;
            img.className = 'pixel-art';
            img.onerror = () => slotEl.replaceChildren(makePixelSvg(teamColor, player.role));
            slotEl.appendChild(img);
          } else {
            slotEl.appendChild(makePixelSvg(teamColor, player ? player.role : 'batter'));
          }
        },
      };
    },
  };

  window.BMK.assets = assets;
})();
