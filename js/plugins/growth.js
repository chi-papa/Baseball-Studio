(() => {
  'use strict';

  const growth = {
    name: 'growth',
    requires: ['roster', 'stats'],
    init(k) {
      const clamp = (v) => Math.max(15, Math.min(99, Math.round(v)));

      k.growth = { lastChanges: [] };

      k.on('GAME_END', () => {
        const ro = k.get('roster');
        const st = k.get('stats');
        const changes = [];

        const applyChange = (p, expGain, statKeys) => {
          p.lifecycle.exp += expGain;
          const ageDiff = p.age - p.lifecycle.peakAge;
          const threshold = ageDiff < 0 ? 12 : (ageDiff <= 3 ? 20 : 35);

          // 成長判定
          if (p.lifecycle.exp >= threshold && ageDiff <= 3) {
            p.lifecycle.exp -= threshold;
            const key = statKeys[Math.floor(k.rng() * statKeys.length)];
            const before = p.stats[key];
            if (before < 99) {
              p.stats[key] = clamp(before + 1);
              changes.push(`${p.name}：${key} +1 (${before}→${p.stats[key]})`);
            }
          } else if (ageDiff > 4 && k.rng() < 0.08) {
            // ピークを大きく過ぎたベテランは低確率で衰え
            const key = statKeys[Math.floor(k.rng() * statKeys.length)];
            const before = p.stats[key];
            if (before > 20) {
              p.stats[key] = clamp(before - 1);
              changes.push(`${p.name}：${key} -1 (${before}→${p.stats[key]} 衰え)`);
            }
          }
        };

        for (const [pid, b] of Object.entries(st.batters)) {
          const p = ro.players[pid];
          if (!p) continue;
          const exp = b.pa + b.h * 2 + b.hr * 5 + b.rbi * 2;
          if (exp > 0) applyChange(p, exp, ['contact', 'power', 'eye', 'fielding', 'speed']);
        }

        for (const [pid, pit] of Object.entries(st.pitchers)) {
          const p = ro.players[pid];
          if (!p) continue;
          const exp = Math.floor(pit.outs) + pit.so * 2 + (pit.r === 0 && pit.outs >= 3 ? 4 : 0);
          if (exp > 0) applyChange(p, exp, ['control', 'stuff', 'stamina']);
        }

        k.growth.lastChanges = changes;
        k.emit('GROWTH_APPLIED', { changes });
      });
    },
  };

  window.BMK.growth = growth;
})();
