(() => {
  'use strict';

  const {
    matchup, calcDefenseRating, getFieldersMap, getPlayer,
    hasTrait, getEffectiveStats,
  } = window.BMK;

  const PITCH_SPECS = {
    straight:  { name: 'ストレート',     speedDiff: 0,   dx: 0,   dy: 0,  weight: 1.8 },
    curve:     { name: 'カーブ',         speedDiff: -22, dx: 12,  dy: 10, weight: 0.9 },
    shoot:     { name: 'シュート',       speedDiff: -4,  dx: -11, dy: 2,  weight: 0.9 },
    fork:      { name: 'フォーク',       speedDiff: -10, dx: 2,   dy: 15, weight: 1.0 },
    changeup:  { name: 'チェンジアップ', speedDiff: -18, dx: -5,  dy: 8,  weight: 0.9 },
    slider:    { name: 'スライダー',     speedDiff: -11, dx: 14,  dy: 3,  weight: 1.1 },
    sinker:    { name: 'シンカー',       speedDiff: -12, dx: -10, dy: 11, weight: 0.9 },
    twoseam:   { name: 'ツーシーム',     speedDiff: -3,  dx: -7,  dy: 4,  weight: 1.0 },
    knuckle:   { name: 'ナックル',       speedDiff: -34, dx: 0,   dy: 12, weight: 0.7 },
    slowcurve: { name: 'スローカーブ',   speedDiff: -40, dx: 11,  dy: 15, weight: 0.7 },
  };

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

      // 10球種から投手の持ち球能力に応じて選択＆回転(spin)を反映
      const generatePitchProfile = (pitcher, stuff, spin) => {
        const dir = pitcher.throws === 'L' ? 1 : -1;
        const isFire = hasTrait(pitcher, 'fireballer');
        const arsenal = pitcher.pitches || { straight: stuff, slider: 55, fork: 50, curve: 45 };

        const candidates = [];
        let totalW = 0;
        for (const [key, spec] of Object.entries(PITCH_SPECS)) {
          const rating = arsenal[key] || 0;
          if (rating <= 0 && key !== 'straight') continue;
          const w = Math.max(10, rating) * spec.weight;
          candidates.push([key, w, rating || stuff]);
          totalW += w;
        }

        let r = R() * totalW;
        let chosenKey = 'straight';
        let pitchRating = arsenal.straight || stuff;
        for (const [key, w, rating] of candidates) {
          if ((r -= w) <= 0) {
            chosenKey = key;
            pitchRating = rating;
            break;
          }
        }

        const spec = PITCH_SPECS[chosenKey];
        let fastBase = 138 + stuff * 0.16 + (isFire ? 3 : 0);
        const rarity = R();
        if (rarity < 0.008 && stuff >= 88 && isFire) fastBase += 9 + R() * 3;
        else if (rarity < 0.04 && stuff >= 78) fastBase += 5 + R() * 3;

        const jitter = (R() - 0.5) * 4;
        const speedKmh = Math.max(92, Math.min(166, Math.round(fastBase + spec.speedDiff + jitter)));

        // 回転(spin)と球種能力が高いほどキレが増す
        const breakScale = 0.72 + (pitchRating / 100) * 0.35 + ((spin - 50) / 100) * 0.18;
        let curveDx = spec.dx * dir * breakScale;
        if (chosenKey === 'knuckle') {
          curveDx = (R() - 0.5) * 16;
        }
        const dropDy = spec.dy * breakScale;

        return {
          pitchKey: chosenKey,
          pitchType: spec.name,
          pitchRating,
          speedKmh,
          curveDx: Math.round(curveDx),
          dropDy: Math.round(dropDy),
        };
      };

      const resolveBattedBall = (batter, bs, pitcher, ps, ctx) => {
        const defTeam = rs.half === 'top' ? 'home' : 'away';
        const fielders = getFieldersMap(k, defTeam);

        // バント（無死・1死でランナー1塁または2塁、バント能力が高い打者）
        const buntChance = (rs.outs < 2 && (rs.bases[0] || rs.bases[1]) && !rs.bases[2] && (bs.bunt ?? 50) >= 62);
        if (buntChance && R() < 0.14 + ((bs.bunt - 60) / 260)) {
          const z = R() < 0.5 ? INFIELD_ZONES[3] : INFIELD_ZONES[1]; // 3B or 1B
          const safeProb = Math.max(0.08, 0.18 + ((bs.speed ?? 50) - 55) / 220 + ((bs.bunt ?? 50) - 65) / 280);
          if (R() < safeProb) {
            return { result: 'single', zone: z.zone, trajectory: 'grounder', tx: z.x + (R() - 0.5) * 14, ty: z.y + 34 };
          }
          return { result: 'groundout', zone: z.zone, trajectory: 'grounder', tx: z.x, ty: z.y + 28 };
        }

        const stuffSuppress = (ps.stuff - 50) / 100 + ((ps.spin - 50) / 240);
        const exitVelo = bs.exitVelo ?? bs.power ?? 50;
        const veloBonus = (exitVelo - 50) / 100;

        let hitBonus = ctx.situationalMod;
        if (hasTrait(batter, 'contact_hitter')) hitBonus += 0.035;
        if (hasTrait(batter, 'clutch') && ctx.risp) hitBonus += 0.03;
        if (hasTrait(pitcher, 'ice_veins') && ctx.risp) hitBonus -= 0.03;

        const rawHitProb = 0.30 + (bs.contact - 50) / 380 + veloBonus * 0.05 - (ps.stuff - 50) / 380 + hitBonus;
        const isHardHit = R() < rawHitProb;

        if (!isHardHit) {
          const groundBias = hasTrait(pitcher, 'groundballer') ? 0.65 : 0.54;
          if (R() >= groundBias) {
            const z = OUTFIELD_ZONES[Math.floor(R() * OUTFIELD_ZONES.length)];
            const f = fielders[z.zone];
            const defVal = calcDefenseRating(f, z.zone);
            const shallowShift = Math.max(-10, Math.min(26, stuffSuppress * 34 - veloBonus * 10));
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

          const infieldSingleProb = Math.max(0.01, 0.06 + (bSpeed - 50) / 220 + veloBonus * 0.03 - (defVal - 50) / 240 - (fArm - 50) / 280);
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

        // 長打力＋打球速度 vs 球威＋回転
        const hr = Math.max(0.015, 0.12 + (bs.power - 50) / 420 + veloBonus * 0.07 - stuffSuppress * 0.13 + hrBonus);
        const tr = Math.max(0.008, 0.03 + (bs.speed - 50) / 600 - stuffSuppress * 0.02);
        const db = Math.max(0.06, 0.22 + (bs.power - 50) / 500 + veloBonus * 0.06 - stuffSuppress * 0.09);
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

        const depthOffset = (kind === 'triple' ? -36 : (kind === 'double' ? -22 : 16)) + Math.max(-8, stuffSuppress * 16 - veloBonus * 10);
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

        const risp = Boolean(rs.bases[1] || rs.bases[2]);
        const scoreDiff = Math.abs(rs.score.away - rs.score.home);
        const isHighPressure = (rs.inning >= 7 && scoreDiff <= 2) || (risp && rs.outs === 2);

        const staminaCap = 50 + (pEff.stamina ?? 50) * 0.5 + (hasTrait(base, 'iron_arm') ? 15 : 0);
        const drainRate = hasTrait(base, 'glass_cannon') ? 0.75 : 0.5;
        const tired = Math.max(0, (k.get('stats').pitches[base.id] || 0) - staminaCap) * drainRate;

        let ctrl = pEff.control - tired;
        let stuff = pEff.stuff - tired;
        const spin = pEff.spin ?? pEff.stuff ?? 50;
        const pinch = pEff.pinch ?? 50;

        // ピンチ時の投手補正
        if (risp) {
          const pinchMod = (pinch - 50) * 0.16;
          ctrl += pinchMod;
          stuff += pinchMod;
        }

        if (hasTrait(base, 'fireballer')) stuff += 6;
        if (hasTrait(base, 'control_artist')) ctrl += 8;
        if (hasTrait(base, 'wild_thing')) ctrl -= 10;
        if (hasTrait(base, 'slow_starter') && rs.inning <= 2) { ctrl -= 6; stuff -= 6; }
        if (hasTrait(base, 'closer_mentality') && rs.inning >= 9) { ctrl += 6; stuff += 8; }
        if (hasTrait(base, 'lefty_specialist') && b.bats === 'L') stuff += 10;

        let eye = bs.eye;
        let contact = bs.contact;
        const chance = bs.chance ?? 50;
        const pressure = bs.pressure ?? 50;

        // チャンス＆プレッシャー補正
        let situationalMod = 0;
        if (risp) {
          contact += (chance - 50) * 0.18;
          situationalMod += (chance - 50) / 700 - (pinch - 50) / 750;
        }
        if (isHighPressure) {
          contact += (pressure - 50) * 0.15;
          situationalMod += (pressure - 50) / 800;
        }

        if (hasTrait(b, 'eye_master')) eye += 10;
        if (hasTrait(b, 'free_swinger')) contact -= 8;
        if (hasTrait(b, 'lefty_killer') && base.throws === 'L') contact += 8;

        const pitch = generatePitchProfile(base, stuff, spin);

        // 選択球種の能力と回転が空振り・打撃難易度に効く
        const effPitchStuff = stuff * 0.6 + pitch.pitchRating * 0.3 + spin * 0.1;
        const ps = { control: ctrl, stuff: effPitchStuff, spin };
        let skill = (contact - 50) / 250 - (effPitchStuff - 50) / 300;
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
          const batted = resolveBattedBall(b, { ...bs, contact, eye }, base, ps, { risp, situationalMod });
          k.emit('BATTED', { ...batted, batterId: b.id, batter: b.name });
        }
      });
    },
  };

  window.BMK.resolver = resolver;
})();
