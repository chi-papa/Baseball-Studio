(() => {
  'use strict';

  const {
    matchup, calcDefenseRating, getFieldersMap, getPlayer,
    hasTrait, getEffectiveStats,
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

      const generatePitchProfile = (pitcher, stuff) => {
        const dir = pitcher.throws === 'L' ? 1 : -1;
        const isFire = hasTrait(pitcher, 'fireballer');
        let fastBase = 138 + stuff * 0.16 + (isFire ? 3 : 0);

        const rarity = R();
        if (rarity < 0.008 && stuff >= 88 && isFire) {
          fastBase += 9 + R() * 3;
        } else if (rarity < 0.04 && stuff >= 78) {
          fastBase += 5 + R() * 3;
        }

        const type = pick([
          ['ストレート',     0.44],
          ['スライダー',     0.18],
          ['フォーク',       0.13],
          ['カーブ',         0.11],
          ['チェンジアップ', 0.08],
          ['シュート',       0.06],
        ]);

        const jitter = (R() - 0.5) * 4;
        let speedKmh = fastBase + jitter;
        let curveDx = 0;
        let dropDy = 0;

        if (type === 'スライダー') {
          speedKmh -= 11; curveDx = 14 * dir; dropDy = 3;
        } else if (type === 'カーブ') {
          speedKmh -= 22; curveDx = 12 * dir; dropDy = 10;
        } else if (type === 'フォーク') {
          speedKmh -= 10; curveDx = 2 * dir; dropDy = 14;
        } else if (type === 'チェンジアップ') {
          speedKmh -= 18; curveDx = -6 * dir; dropDy = 8;
        } else if (type === 'シュート') {
          speedKmh -= 4; curveDx = -11 * dir; dropDy = 2;
        }

        return {
          pitchType: type,
          speedKmh: Math.max(108, Math.min(166, Math.round(speedKmh))),
          curveDx: Math.round(curveDx),
          dropDy: Math.round(dropDy),
        };
      };

      const resolveBattedBall = (batter, bs, pitcher, ps) => {
        const defTeam = rs.half === 'top' ? 'home' : 'away';
        const fielders = getFieldersMap(k, defTeam);
        const risp = Boolean(rs.bases[1] || rs.bases[2]);

        // 球威による飛距離抑制（球威が高いほど打球が押し込まれて飛ばなくなる）
        const stuffSuppress = (ps.stuff - 50) / 100; // -0.35 ～ +0.50

        let hitBonus = 0;
        if (hasTrait(batter, 'contact_hitter')) hitBonus += 0.035;
        if (hasTrait(batter, 'clutch') && risp) hitBonus += 0.04;
        if (hasTrait(pitcher, 'ice_veins') && risp) hitBonus -= 0.04;

        const rawHitProb = 0.31 + (bs.contact - 50) / 380 - (ps.stuff - 50) / 360 + hitBonus;
        const isHardHit = R() < rawHitProb;

        if (!isHardHit) {
          const groundBias = hasTrait(pitcher, 'groundballer') ? 0.65 : 0.54;
          if (R() >= groundBias) {
            const z = OUTFIELD_ZONES[Math.floor(R() * OUTFIELD_ZONES.length)];
            const f = fielders[z.zone];
            const defVal = calcDefenseRating(f, z.zone);
            // 球威が高いほど浅いフライになりやすい
            const shallowShift = Math.max(-10, Math.min(26, stuffSuppress * 36));
            if (R() < Math.max(0, (55 - defVal) / 320)) {
              return { result: 'single', zone: z.zone, trajectory: 'liner', tx: z.x + (R() - 0.5) * 36, ty: z.y + 18 + shallowShift * 0.4 };
            }
            return { result: 'flyout', zone: z.zone, trajectory: 'fly', tx: z.x + (R() - 0.5) * 28, ty: z.y + shallowShift };
          }

          const z = INFIELD_ZONES[Math.floor(R() * INFIELD_ZONES.length)];
          const f = fielders[z.zone];
          const defVal = calcDefenseRating(f, z.zone);
          const fArm = f?.stats.arm ?? 50;
          let bSpeed = bs.speed ?? 50;
          if (hasTrait(batter, 'speedster')) bSpeed += 8;
          if (hasTrait(batter, 'sluggish')) bSpeed -= 10;

          const infieldSingleProb = Math.max(0.01, 0.06 + (bSpeed - 50) / 220 - (defVal - 50) / 240 - (fArm - 50) / 280);
          if (R() < infieldSingleProb) {
            return { result: 'single', zone: z.zone, trajectory: 'grounder', tx: z.x + (R() - 0.5) * 24, ty: z.y + 8 };
          }

          if (rs.bases[0] && rs.outs < 2 && z.zone !== 'P') {
            const r1Speed = getPlayer(k, rs.bases[0].id)?.stats.speed ?? 50;
            const dpProb = Math.min(0.78, Math.max(0.15, 0.42 + (defVal - 50) / 200 - (r1Speed - 50) / 220));
            if (R() < dpProb) {
              return { result: 'doubleplay', zone: z.zone, trajectory: 'grounder', tx: z.x, ty: z.y };
            }
          }
          return { result: 'groundout', zone: z.zone, trajectory: 'grounder', tx: z.x, ty: z.y };
        }

        const z = OUTFIELD_ZONES[Math.floor(R() * OUTFIELD_ZONES.length)];
        const f = fielders[z.zone];
        const defVal = calcDefenseRating(f, z.zone);

        let hrBonus = 0;
        if (hasTrait(batter, 'slugger')) hrBonus += 0.04;
        if (hasTrait(pitcher, 'gopher_ball')) hrBonus += 0.04;

        // 球威が高いと長打（HR・三塁打・二塁打）が出にくくなる
        const hr = Math.max(0.015, 0.13 + (bs.power - 50) / 380 - stuffSuppress * 0.14 + hrBonus);
        const tr = Math.max(0.008, 0.03 + (bs.speed - 50) / 600 - stuffSuppress * 0.02);
        const db = Math.max(0.06, 0.23 + (bs.power - 50) / 480 - stuffSuppress * 0.10);
        const kind = pick([['homer', hr], ['triple', tr], ['double', db], ['single', Math.max(0.12, 1 - hr - tr - db)]]);

        if (kind === 'homer') {
          const hrX = z.zone === 'LF' ? 110 + R() * 60 : (z.zone === 'RF' ? 430 + R() * 60 : 260 + R() * 80);
          const hrY = 24 + R() * 28;
          return { result: 'homer', zone: z.zone, trajectory: 'homer', tx: hrX, ty: hrY };
        }

        const webGemProb = Math.max(0, (defVal - 52) / 340);
        if (R() < webGemProb) {
          return { result: 'flyout', zone: z.zone, trajectory: 'liner', tx: z.x + (R() - 0.5) * 30, ty: z.y - 6 };
        }

        const depthOffset = (kind === 'triple' ? -36 : (kind === 'double' ? -22 : 16)) + Math.max(-6, stuffSuppress * 18);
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
        const bs = getEffectiveStats(b);
        const pEff = getEffectiveStats(base);

        const staminaCap = 50 + (pEff.stamina ?? 50) * 0.5 + (hasTrait(base, 'iron_arm') ? 15 : 0);
        const drainRate = hasTrait(base, 'glass_cannon') ? 0.75 : 0.5;
        const tired = Math.max(0, (k.get('stats').pitches[base.id] || 0) - staminaCap) * drainRate;

        let ctrl = pEff.control - tired;
        let stuff = pEff.stuff - tired;

        if (hasTrait(base, 'fireballer')) stuff += 6;
        if (hasTrait(base, 'control_artist')) ctrl += 8;
        if (hasTrait(base, 'wild_thing')) ctrl -= 10;
        if (hasTrait(base, 'slow_starter') && rs.inning <= 2) { ctrl -= 6; stuff -= 6; }
        if (hasTrait(base, 'closer_mentality') && rs.inning >= 9) { ctrl += 6; stuff += 8; }
        if (hasTrait(base, 'lefty_specialist') && b.bats === 'L') stuff += 10;

        let eye = bs.eye;
        let contact = bs.contact;
        if (hasTrait(b, 'eye_master')) eye += 10;
        if (hasTrait(b, 'free_swinger')) contact -= 8;
        if (hasTrait(b, 'lefty_killer') && base.throws === 'L') contact += 8;

        const pitch = generatePitchProfile(base, stuff);

        const ps = { control: ctrl, stuff };
        let skill = (contact - 50) / 250 - (ps.stuff - 50) / 300;
        if (hasTrait(base, 'strikeout_king')) skill -= 0.04;

        const inZone = R() < 0.45 + (ps.control - 50) / 250;
        let kind;
        if (inZone) {
          if (R() >= 0.65) kind = 'STRIKE_LOOK';
          else if (R() > 0.82 + skill) kind = 'STRIKE_SWING';
          else kind = R() < 0.35 ? 'FOUL' : 'IN_PLAY';
        } else {
          if (R() >= 0.30 - (eye - 50) / 200) kind = 'BALL';
          else if (R() > 0.55 + skill) kind = 'STRIKE_SWING';
          else kind = R() < 0.6 ? 'FOUL' : 'IN_PLAY';
        }
        k.emit('PITCH_RESULT', {
          kind,
          ...pitch,
          batterId: b.id, batter: b.name,
          pitcherId: base.id, pitcher: base.name,
        });
        if (kind === 'IN_PLAY') {
          const batted = resolveBattedBall(b, { ...bs, contact, eye }, base, ps);
          k.emit('BATTED', { ...batted, batterId: b.id, batter: b.name });
        }
      });
    },
  };

  window.BMK.resolver = resolver;
})();
