(() => {
  'use strict';

  const { isObj, isIntIn, isFiniteNumIn } = window.BMK;

  const MAX_INNING = 12;
  const FIELD_POSITIONS = ['P', 'C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF'];
  const LINEUP_POSITIONS = ['CF', '2B', 'RF', '1B', 'DH', '3B', 'LF', 'C', 'SS'];
  const POS_LABEL = {
    P:'投', C:'捕', '1B':'一', '2B':'二', '3B':'三', SS:'遊', LF:'左', CF:'中', RF:'右', DH:'指'
  };

  const CONDITION_LABEL = {
    2: '絶好調', 1: '好調', 0: '普通', '-1': '不調', '-2': '絶不調'
  };
  const CONDITION_ICON = {
    2: '▲', 1: '△', 0: 'ー', '-1': '▽', '-2': '▼'
  };

  const TRAIT_LABEL = {
    clutch: 'チャンス◎', slugger: 'アーチスト', contact_hitter: '安打製造機',
    pinch_hitter: '代打の神様', speedster: '韋駄天', gold_glove: '守備職人',
    cannon_arm: '強肩', eye_master: '選球眼◎', mood_maker: 'ムード○', lefty_killer: '対左◎',
    free_swinger: '扇風機', sluggish: '鈍足', streaky: 'ムラっ気', error_prone: 'エラー癖',
    fireballer: '剛速球', strikeout_king: 'ドクターK', groundballer: 'ゴロP',
    iron_arm: '鉄腕', ice_veins: 'ピンチ◎', control_artist: '精密機械',
    lefty_specialist: '対左◎', closer_mentality: '守護神',
    wild_thing: '四球癖', gopher_ball: '一発病', slow_starter: 'スロー', glass_cannon: 'スタミナ難',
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

  function hasTrait(player, trait) {
    return Boolean(player && Array.isArray(player.traits) && player.traits.includes(trait));
  }

  // 調子による実効能力補正（絶好調+10 / 好調+5 / 普通0 / 不調-5 / 絶不調-10）
  function getEffectiveStats(player) {
    if (!player || !player.stats) return {};
    const cond = Number.isInteger(player.condition) ? player.condition : 0;
    const mult = hasTrait(player, 'streaky') ? 7 : 5;
    const delta = cond * mult;
    const clamp = (v) => Math.max(10, Math.min(99, Math.round(v)));
    const st = player.stats;
    if (player.role === 'pitcher') {
      return {
        control: clamp(st.control + delta),
        stuff: clamp(st.stuff + delta),
        stamina: clamp(st.stamina + Math.round(delta * 0.5)),
        fielding: st.fielding,
        arm: st.arm,
        speed: st.speed,
      };
    }
    return {
      contact: clamp(st.contact + delta),
      power: clamp(st.power + delta),
      eye: clamp(st.eye + Math.round(delta * 0.8)),
      fielding: clamp(st.fielding + Math.round(delta * 0.4)),
      arm: st.arm,
      speed: clamp(st.speed + Math.round(delta * 0.4)),
    };
  }

  function calcDefenseRating(player, posOverride) {
    if (!player || !player.stats) return 50;
    const st = player.stats;
    const pos = posOverride || player.pos || 'CF';
    const w = DEF_WEIGHTS[pos] || DEF_WEIGHTS.CF;
    const f = st.fielding ?? 50;
    const a = st.arm ?? 50;
    const sp = st.speed ?? 50;
    let score = Math.round(f * w.fielding + a * w.arm + sp * w.speed);
    if (hasTrait(player, 'gold_glove')) score = Math.min(99, score + 6);
    if (hasTrait(player, 'error_prone')) score = Math.max(15, score - 8);
    return score;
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

  // 13名（旧形式）および30名（プロ野球形式）の両方を検証
  function validateTeamMembersArray(arr) {
    if (!Array.isArray(arr) || (arr.length !== 13 && arr.length !== 30)) {
      throw new Error('チームデータは13名または30名の配列である必要があります');
    }
    const seenPos = new Set();
    const seenNames = new Set();
    const validBatterPos = new Set(['C', '1B', '2B', '3B', 'SS', 'LF', 'CF', 'RF', 'DH']);
    const batterCount = arr.length === 30 ? 17 : 9;

    for (let i = 0; i < arr.length; i++) {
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

      if (i < batterCount) {
        if (m.role !== 'batter' || !validBatterPos.has(m.pos)) {
          throw new Error(`野手(${m.name})のrole/posが不正です`);
        }
        if (i < 9) {
          if (seenPos.has(m.pos)) throw new Error(`スタメン守備位置(${m.pos})が重複しています`);
          seenPos.add(m.pos);
        }
        for (const key of ['contact', 'power', 'eye', 'fielding', 'arm', 'speed']) {
          if (!isFiniteNumIn(m.stats[key], 0, 100)) throw new Error(`${m.name} の ${key} が範囲外です`);
        }
      } else {
        if (m.role !== 'pitcher' || m.pos !== 'P') {
          throw new Error(`投手(${m.name})のrole/posはpitcher/Pにしてください`);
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
    CONDITION_LABEL,
    CONDITION_ICON,
    TRAIT_LABEL,
    DEF_WEIGHTS,
    hasTrait,
    getEffectiveStats,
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
