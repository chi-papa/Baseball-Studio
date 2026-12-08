(() => {
  'use strict';

  const {
    matchup, calcDefenseRating, getFieldersMap, getPlayer,
  } = window.BMK;

  const resolver = {
    name: 'resolver',
    requires: ['roster', 'rules', 'stats'],
    init(k) {
      const R = k.rng;
      const pick = (table) => {
        let r = R();
        for (const [v, p] of table) { if ((r -= p) < 0) return v; }
        return table[table.length - 1][0];
      };
      const rs = k.get('rules');

      const INFIELD_ZONES = [
        { zone: 'P',  x: 300, y: 282 },
        { zone: '1B', x: 388, y: 274 },
        { zone: '2B', x: 344, y: 222 },
        { zone: '3B', x: 212, y: 274 },
        { zone: 'SS', x: 254, y: 222 },
      ];
      const OUTFIELD_ZONES = [
        { zone: 'LF', x: 158, y: 146 },
        { zone: 'CF', x: 300, y: 112 },
        { zone: 'RF', x: 442, y: 146 },
      ];

      const resolveBattedBall = (batter, pitcherStats) => {
        const bs = batter.stats;
        const defTeam = rs.half === 'top' ? 'home' : 'away';
        const fielders = getFieldersMap(k, defTeam);

        const rawHitProb = 0.31 + (bs.contact - 50) / 380 - (pitcherStats.stuff - 50) / 380;
        const isHardHit = R() < rawHitProb;

        if (!isHardHit) {
          if (R() >= 0.54) {
            const z = OUTFIELD_ZONES[Math.floor(R() * OUTFIELD_ZONES.length)];
            const f = fielders[z.zone];
            const defVal = calcDefenseRating(f, z.zone);
            if (R() < Math.max(0, (55 - defVal) / 320)) {
              return { result: 'single', zone: z.zone, trajectory: 'liner', tx: z.x + (R() - 0.5) * 36, ty: z.y + 18 };
            }
            return { result: 'flyout', zone: z.zone, trajectory: 'fly', tx: z.x + (R() - 0.5) * 28, ty: z.y };
          }

          const z = INFIELD_ZONES[Math.floor(R() * INFIELD_ZONES.length)];
          const f = fielders[z.zone];
          const defVal = calcDefenseRating(f, z.zone);
          const fArm = f?.stats.arm ?? 50;
          const bSpeed = bs.speed ?? 50;

          const infieldSingleProb = Math.max(0.01, 0.06 + (bSpeed - 50) / 220 - (defVal - 50) / 240 - (fArm - 50) / 280);
          if (R() < infieldSingleProb) {
            return { result: 'single', zone: z.zone, trajectory: 'grounder', tx: z.x + (R() - 0.5) * 24, ty: z.y + 8 };
          }

          if (rs.bases[0] && rs.outs < 2 && z.zone !== 'P') {
            const r1Speed = getPlayer(k, rs.bases[0].id)?.stats.speed ?? 50;
            const dpProb = Math.min(0.75, Math.max(0.15, 0.42 + (defVal - 50) / 200 - (r1Speed - 50) / 220));
            if (R() < dpProb) {
              return { result: 'doubleplay', zone: z.zone, trajectory: 'grounder', tx: z.x, ty: z.y };
            }
          }
          return { result: 'groundout', zone: z.zone, trajectory: 'grounder', tx: z.x, ty: z.y };
        }

        const z = OUTFIELD_ZONES[Math.floor(R() * OUTFIELD_ZONES.length)];
        const f = fielders[z.zone];
        const defVal = calcDefenseRating(f, z.zone);

        const hr = Math.max(0.02, 0.13 + (bs.power - 50) / 380);
        const tr = Math.max(0.01, 0.03 + (bs.speed - 50) / 600);
        const db = Math.max(0.08, 0.23 + (bs.power - 50) / 480);
        const kind = pick([['homer', hr], ['triple', tr], ['double', db], ['single', Math.max(0.1, 1 - hr - tr - db)]]);

        if (kind === 'homer') {
          const hrX = z.zone === 'LF' ? 110 + R() * 60 : (z.zone === 'RF' ? 430 + R() * 60 : 260 + R() * 80);
          const hrY = 24 + R() * 28;
          return { result: 'homer', zone: z.zone, trajectory: 'homer', tx: hrX, ty: hrY };
        }

        const webGemProb = Math.max(0, (defVal - 52) / 340);
        if (R() < webGemProb) {
          return { result: 'flyout', zone: z.zone, trajectory: 'liner', tx: z.x + (R() - 0.5) * 30, ty: z.y - 6 };
        }

        const depthOffset = kind === 'triple' ? -36 : (kind === 'double' ? -22 : 16);
        return {
          result: kind,
          zone: z.zone,
          trajectory: kind === 'single' ? 'liner' : 'fly',
          tx: z.x + (R() - 0.5) * 44,
          ty: z.y + depthOffset,
        };
      };

      k.on('PITCH_THROWN', () => {
        if (rs.over) return;
        const { batter: b, pitcher: base } = matchup(k);
        const bs = b.stats;
        const staminaCap = 50 + (base.stats.stamina ?? 50) * 0.5;
        const tired = Math.max(0, (k.get('stats').pitches[base.id] || 0) - staminaCap) * 0.5;
        const ps = { control: base.stats.control - tired, stuff: base.stats.stuff - tired };
        const skill = (bs.contact - 50) / 250 - (ps.stuff - 50) / 300;
        const inZone = R() < 0.45 + (ps.control - 50) / 250;
        let kind;
        if (inZone) {
          if (R() >= 0.65) kind = 'STRIKE_LOOK';
          else if (R() > 0.82 + skill) kind = 'STRIKE_SWING';
          else kind = R() < 0.35 ? 'FOUL' : 'IN_PLAY';
        } else {
          if (R() >= 0.30 - (bs.eye - 50) / 200) kind = 'BALL';
          else if (R() > 0.55 + skill) kind = 'STRIKE_SWING';
          else kind = R() < 0.6 ? 'FOUL' : 'IN_PLAY';
        }
        k.emit('PITCH_RESULT', { kind, batterId: b.id, batter: b.name, pitcherId: base.id, pitcher: base.name });
        if (kind === 'IN_PLAY') {
          const batted = resolveBattedBall(b, ps);
          k.emit('BATTED', { ...batted, batterId: b.id, batter: b.name });
        }
      });
    },
  };

  window.BMK.resolver = resolver;
})();
