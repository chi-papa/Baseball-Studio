(() => {
  'use strict';

  const TEAM_DEFS = [
    { key: 'royal',    name: 'ロイヤル・クラウンズ',   color: '#1d4ed8', style: 'balanced' },
    { key: 'gale',     name: 'ゲイル・ファルコンズ',   color: '#059669', style: 'speed'    },
    { key: 'meteor',   name: 'メテオ・キャノンズ',     color: '#dc2626', style: 'power'    },
    { key: 'master',   name: 'マスター・グリフィンズ', color: '#7c3aed', style: 'craft'    },
    { key: 'blaze',    name: 'ブレイズ・サムライズ',   color: '#b45309', style: 'clutch'   },
    { key: 'astral',   name: 'アストラル・コメッツ',   color: '#4f46e5', style: 'youth'    },
  ];

  // 固定シード乱数（シャッフル＆能力再配分の再現性を保証）
  function makeRng(seed) {
    let s = seed >>> 0;
    return () => {
      s |= 0; s = (s + 0x6D2B79F5) | 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  const clamp = (v, min = 15, max = 99) => Math.max(min, Math.min(max, Math.round(v)));

  function shuffle(arr, rng) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // コンパクト配列 [name, role, roleDetail, pos, subPos, throws, bats, age, personality, growthType, bio, traits, d1, d2, d3, d4] を復元
  function unpackPlayer(row) {
    const [name, role, roleDetail, pos, subPos, thr, bats, age, personality, growthType, bio, rawTraits, d1, d2, d3, d4] = row;
    const dialogueOverrides = role === 'batter'
      ? {
          homer: d1 ? [d1] : [],
          hit: d2 ? [d2] : [],
          strikeout: d3 ? [d3] : [],
          ...(d4 ? { PINCH_HIT: [d4] } : {}),
        }
      : {
          HALF_START: d1 ? [d1] : [],
          PITCHER_CHANGED: d2 ? [d2] : [],
        };

    return {
      name,
      role,
      roleDetail: (name === 'しにがみ') ? 'CP' : roleDetail,
      pos,
      subPos: Array.isArray(subPos) ? subPos : [],
      throws: thr,
      bats,
      age,
      personality,
      growthType,
      bio,
      _rawTraits: Array.isArray(rawTraits) ? rawTraits : [],
      traits: [],
      stats: {},
      dialogueOverrides,
    };
  }

  // ピンキリ能力生成（S/A/B/C/Dの5段階＋一芸特化＋チームカラー補正）
  function assignPinKiriStats(p, tier, teamStyle, rng) {
    const rand = (min, max) => min + rng() * (max - min);
    const tierRange = {
      S: [80, 96],
      A: [68, 84],
      B: [52, 70],
      C: [38, 56],
      D: [24, 44],
    }[tier];

    const base = () => rand(tierRange[0], tierRange[1]);

    if (p.role === 'batter') {
      let contact = base();
      let power = base();
      let eye = base();
      let fielding = base();
      let arm = base();
      let speed = base();

      // 役割・一芸のメリハリを強くつける
      const archetype = rng();
      if (p.pos === 'C') {
        fielding += rand(8, 18); arm += rand(10, 20); speed -= rand(15, 28);
      } else if (p.pos === 'SS' || p.pos === '2B') {
        fielding += rand(8, 18); speed += rand(6, 16); power -= rand(8, 18);
      } else if (p.pos === '1B' || p.pos === 'DH') {
        power += rand(12, 24); speed -= rand(10, 22); fielding -= rand(8, 18);
      } else if (p.pos === 'CF') {
        speed += rand(10, 22); fielding += rand(6, 14);
      }

      // B/Cランクの控えや一部選手に極端な「一芸特化（ピンキリ）」を付与
      if ((tier === 'B' || tier === 'C') && archetype < 0.35) {
        const spec = Math.floor(rng() * 4);
        if (spec === 0) { power = rand(86, 98); contact = rand(24, 40); eye = rand(22, 38); } // ロマン砲・扇風機
        else if (spec === 1) { speed = rand(90, 99); contact = rand(26, 44); power = rand(18, 30); } // 代走スペシャリスト
        else if (spec === 2) { fielding = rand(88, 97); arm = rand(80, 94); contact = rand(30, 46); power = rand(22, 36); } // 守備職人
        else { contact = rand(84, 94); eye = rand(84, 96); power = rand(26, 40); speed = rand(20, 36); } // いぶし銀・代打の神様
      }

      // チームカラー微補正
      if (teamStyle === 'speed') { speed += 6; fielding += 4; power -= 4; }
      else if (teamStyle === 'power') { power += 8; contact -= 3; speed -= 4; }
      else if (teamStyle === 'craft') { contact += 5; eye += 7; power -= 3; }
      else if (teamStyle === 'youth') { p.age = clamp(p.age - 5, 18, 25); p.growthType = 'late'; }

      p.stats = {
        contact: clamp(contact),
        power: clamp(power),
        eye: clamp(eye),
        fielding: clamp(fielding),
        arm: clamp(arm),
        speed: clamp(speed),
      };
    } else {
      let control = base();
      let stuff = base();
      let stamina = p.roleDetail === 'SP' ? rand(66, 96) : rand(24, 54);
      let fielding = rand(42, 74);
      let arm = rand(52, 88);
      let speed = rand(28, 58);

      // 役割・一芸のメリハリ
      if (p.roleDetail === 'CP' || p.roleDetail === 'SU') {
        stuff += rand(8, 18); stamina = rand(26, 44);
      }
      if ((tier === 'B' || tier === 'C') && rng() < 0.35) {
        const spec = Math.floor(rng() * 3);
        if (spec === 0) { stuff = rand(88, 97); control = rand(20, 36); } // 剛速球・ノーコン
        else if (spec === 1) { control = rand(88, 97); stuff = rand(40, 56); } // 精密機械・軟投派
        else { stamina = rand(90, 99); stuff = rand(52, 68); } // タフネス完投型
      }

      if (teamStyle === 'power') { stuff += 6; control -= 4; }
      else if (teamStyle === 'craft') { control += 7; stuff -= 3; }
      else if (teamStyle === 'youth') { p.age = clamp(p.age - 4, 18, 25); p.growthType = 'late'; }

      p.stats = {
        control: clamp(control),
        stuff: clamp(stuff),
        stamina: clamp(stamina),
        fielding: clamp(fielding),
        arm: clamp(arm),
        speed: clamp(speed),
      };
    }

    // 特殊能力の厳選（全体の約25〜30%のみ付与）
    const traitChance = tier === 'S' ? 0.90 : tier === 'A' ? 0.45 : tier === 'B' ? 0.22 : tier === 'C' ? 0.12 : 0.05;
    if (p._rawTraits.length && rng() < traitChance) {
      const maxTraits = tier === 'S' ? 2 : 1;
      p.traits = p._rawTraits.slice(0, maxTraits);
    } else {
      p.traits = [];
    }
    delete p._rawTraits;
    p.rank = tier;
  }

  function buildLeagueData() {
    const rawAll = [
      ...(window.BMK._RAW_PLAYERS_1 || []),
      ...(window.BMK._RAW_PLAYERS_2 || []),
    ];
    if (!rawAll.length) return { teams: {}, draftPool: [] };

    const rng = makeRng(20261208);
    const all = rawAll.map(unpackPlayer);
    const batters = shuffle(all.filter((p) => p.role === 'batter'), rng);
    const pitchers = shuffle(all.filter((p) => p.role === 'pitcher'), rng);

    const STARTER_POS = ['CF', 'SS', '2B', '1B', 'DH', '3B', 'LF', 'RF', 'C'];
    const teams = {};

    // 各球団のランク配分（30名：S2, A6, B10, C8, D4 でピンキリ化）
    const batterTiers = ['S', 'A', 'A', 'A', 'B', 'B', 'B', 'B', 'B', 'B', 'C', 'C', 'C', 'C', 'C', 'D', 'D'];
    const pitcherTiers = ['S', 'A', 'A', 'A', 'B', 'B', 'B', 'B', 'C', 'C', 'C', 'D', 'D'];

    for (const def of TEAM_DEFS) {
      const tBatters = batters.splice(0, 17);
      const tPitchers = pitchers.splice(0, 13);

      // スタメン9名（ポジション重複なし）＋控え8名
      tBatters.forEach((p, idx) => {
        if (idx < 9) {
          p.roleDetail = 'starter';
          p.pos = STARTER_POS[idx];
        } else {
          p.roleDetail = 'bench';
        }
        assignPinKiriStats(p, batterTiers[idx], def.style, rng);
      });

      // 先発5名＋中継ぎ5名＋セットアッパー2名＋抑え1名
      tPitchers.forEach((p, idx) => {
        p.pos = 'P';
        if (idx < 5) p.roleDetail = 'SP';
        else if (idx < 10) p.roleDetail = 'RP';
        else if (idx < 12) p.roleDetail = 'SU';
        else p.roleDetail = 'CP';
        assignPinKiriStats(p, pitcherTiers[idx], def.style, rng);
      });

      teams[def.key] = {
        name: def.name,
        color: def.color,
        style: def.style,
        members: [...tBatters, ...tPitchers],
      };
    }

    // 残り170名（野手95＋投手75）をドラフト用プールへ（若手中心＋即戦力・原石のピンキリ）
    const draftPool = [...batters, ...pitchers].map((p) => {
      const r = rng();
      const tier = r < 0.05 ? 'S' : r < 0.18 ? 'A' : r < 0.48 ? 'B' : r < 0.80 ? 'C' : 'D';
      p.age = clamp(18 + Math.floor(rng() * 6), 18, 24);
      assignPinKiriStats(p, tier, 'balanced', rng);
      return p;
    });

    return { teams, draftPool };
  }

  window.BMK = window.BMK || {};
  window.BMK.initLeagueData = function initLeagueData() {
    const { teams, draftPool } = buildLeagueData();
    window.BMK.PRESET_TEAMS = teams;
    window.BMK.DRAFT_POOL = draftPool;
  };
})();
