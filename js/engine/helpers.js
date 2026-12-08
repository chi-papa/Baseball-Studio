(() => {
  'use strict';

  const { isObj, isIntIn, isFiniteNumIn } = window.BMK;

  const MAX_INNING = 12;
  const FIELD_POSITIONS = ['P', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF'];
  const LINEUP_POSITIONS = ['CF', '2B', 'RF', '1B', 'DH', '3B', 'LF', 'C', 'SS'];
  const POS_LABEL = {
    P:'投', C:'捕', '1B':'一', '2B':'二', '3B':'三', SS:'遊', LF:'左', CF:'中', RF:'右', DH:'指'
  };

  const DEF_WEIGHTS = {
    P:  { fielding: 0.55, arm: 0.25, speed: 0.20 },
    C:  { fielding: 0.45, arm: 0.45, speed: 0.10 },
    '1B': { fielding: 0.65, arm: 0.15, speed: 0.20 },
    '2B': { fielding: 0.50, arm: 0.15, speed: 0.35 },
    '3B': { fielding: 0.45, arm: 0.40, speed: 0.15 },
    SS: { fielding: 0.45, arm: 0.25, speed: 0.30 },
    LF: { fielding: 0.40, arm: 0.35, speed: 0.25 },
    CF: { fielding: 0.40, arm: 0.20, speed: 0.40 },
    RF: { fielding: 0.40, arm: 0.35, speed: 0.25 },
    DH: { fielding: 0.50, arm: 0.25, speed: 0.25 },
  };

  function calcDefenseRating(player, posOverride) {
    if (!player || !player.stats) return 50;
    const st = player.stats;
    const pos = posOverride || player.pos || 'CF';
    const w = DEF_WEIGHTS[pos] || DEF_WEIGHTS.CF;
    const f = st.fielding ?? 50;
    const a = st.arm ?? 50;
    const sp = st.speed ?? 50;
    return Math.round(f * w.fielding + a * w.arm + sp * w.speed);
  }

  const PERSONALITIES = ['hotblooded', 'cool', 'crafty', 'cheerful', 'stoic'];
  const PERSONALITY_LABEL = {
    hotblooded: '熱血', cool: 'クール', crafty: '職人', cheerful: '元気', stoic: '求道'
  };
  const GROWTH_TYPES = ['early', 'normal', 'late'];

  const LABEL = {
    single:'ヒット', double:'二塁打', triple:'三塁打', homer:'ホームラン',
    groundout:'ゴロアウト', flyout:'フライアウト', sacfly:'犠牲フライ',
    strikeout:'三振', walk:'四球', doubleplay:'併殺打',
  };
  const PITCH_LABEL = {
    BALL:'ボール', STRIKE_LOOK:'見逃し', STRIKE_SWING:'空振り',
    FOUL:'ファウル', IN_PLAY:'打球！',
  };

  function getPlayer(k, id) {
    return k.get('roster').players[id];
  }

  function getFieldersMap(k, teamId) {
    const ro = k.get('roster');
    const tm = ro.teams[teamId];
    const map = {};
    map.P = ro.players[tm.pitcher];
    for (const pid of tm.lineup) {
      const p = ro.players[pid];
      if (p && p.pos && p.pos !== 'DH') map[p.pos] = p;
    }
    return map;
  }

  function matchup(k) {
    const r = k.get('rules'), ro = k.get('roster');
    const off = r.half === 'top' ? 'away' : 'home';
    const def = off === 'away' ? 'home' : 'away';
    const batterId = ro.teams[off].lineup[r.order[off]];
    const pitcherId = ro.teams[def].pitcher;
    return {
      batter: ro.players[batterId],
      pitcher: ro.players[pitcherId],
    };
  }

  function validateTeamMembersArray(arr) {
    if (!Array.isArray(arr) || arr.length !== 13) {
      throw new Error('チームデータは13名分の配列（野手9名＋先発1名＋救援3名）である必要があります');
    }
    const seenPos = new Set();
    const seenNames = new Set();
    const validBatterPos = new Set(['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH']);

    for (let i = 0; i < 13; i++) {
      const m = arr[i];
      if (!isObj(m) || typeof m.name !== 'string' || !m.name.trim() || m.name.length > 20) {
        throw new Error(`${i + 1}人目の選手名が不正です`);
      }
      if (seenNames.has(m.name)) throw new Error(`選手名が重複しています: ${m.name}`);
      seenNames.add(m.name);

      if (!isIntIn(m.age, 15, 60)) throw new Error(`${m.name} の年齢が不正です`);
      if (!PERSONALITIES.includes(m.personality)) throw new Error(`${m.name} の性格が不正です`);
      if (!GROWTH_TYPES.includes(m.growthType)) throw new Error(`${m.name} の成長タイプが不正です`);
      if (!isObj(m.stats)) throw new Error(`${m.name} のstatsが不正です`);

      if (i < 9) {
        if (m.role !== 'batter' || !validBatterPos.has(m.pos)) {
          throw new Error(`${i + 1}番打者(${m.name})のrole/posが不正です`);
        }
        if (seenPos.has(m.pos)) throw new Error(`守備位置(${m.pos})が重複しています`);
        seenPos.add(m.pos);
        for (const key of ['contact', 'power', 'eye', 'fielding', 'arm', 'speed']) {
          if (!isFiniteNumIn(m.stats[key], 0, 100)) throw new Error(`${m.name} の ${key} が範囲外です`);
        }
      } else {
        if (m.role !== 'pitcher' || m.pos !== 'P') {
          throw new Error(`${i + 1}人目の投手(${m.name})のrole/posはpitcher/Pにしてください`);
        }
        for (const key of ['control', 'stuff', 'stamina', 'fielding', 'arm', 'speed']) {
          if (!isFiniteNumIn(m.stats[key], 0, 100)) throw new Error(`${m.name} の ${key} が範囲外です`);
        }
      }
    }
    return true;
  }

  Object.assign(window.BMK, {
    MAX_INNING,
    FIELD_POSITIONS,
    LINEUP_POSITIONS,
    POS_LABEL,
    DEF_WEIGHTS,
    calcDefenseRating,
    PERSONALITIES,
    PERSONALITY_LABEL,
    GROWTH_TYPES,
    LABEL,
    PITCH_LABEL,
    getPlayer,
    getFieldersMap,
    matchup,
    validateTeamMembersArray,
  });
})();
