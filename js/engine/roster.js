(() => {
  'use strict';

  const {
    isObj, isNonNegInt, isIntIn, isFiniteNumIn, safeClone,
    FIELD_POSITIONS, LINEUP_POSITIONS, PERSONALITIES, GROWTH_TYPES,
  } = window.BMK;

  const PITCH_KEYS = [
    'straight', 'curve', 'shoot', 'fork', 'changeup',
    'slider', 'sinker', 'twoseam', 'knuckle', 'slowcurve',
  ];

  const clamp100 = (v) => Math.max(0, Math.min(100, Math.round(v)));

  const roster = {
    name: 'roster',
    init(k) {
      const rate = () => Math.round(35 + k.rng() * 40);
      const pickFrom = (arr) => arr[Math.floor(k.rng() * arr.length)];
      const rollCondition = () => {
        const r = k.rng();
        if (r < 0.12) return -2;
        if (r < 0.30) return -1;
        if (r < 0.70) return 0;
        if (r < 0.88) return 1;
        return 2;
      };

      // 投手の10球種能力を自動生成（ストレートのほか、3〜5球種を主力持ち球として割り振り）
      const generatePitchArsenal = (stuff, control, traits, overridesPitches) => {
        const pitches = {};
        const baseStraight = clamp100(stuff * 0.75 + 15 + (k.rng() - 0.5) * 14);
        pitches.straight = baseStraight;

        const breakingKeys = PITCH_KEYS.slice(1);
        // 持ち球の個数（3〜5個）
        const count = 3 + Math.floor(k.rng() * 3);
        const chosen = new Set();
        while (chosen.size < count) {
          chosen.add(breakingKeys[Math.floor(k.rng() * breakingKeys.length)]);
        }

        for (const key of breakingKeys) {
          if (chosen.has(key)) {
            const val = (stuff * 0.45 + control * 0.35) + (k.rng() - 0.35) * 34;
            pitches[key] = clamp100(Math.max(25, val));
          } else {
            // 持ち球以外は0（投げない）
            pitches[key] = 0;
          }
        }

        if (Array.isArray(traits) && traits.includes('groundballer')) {
          pitches.sinker = Math.max(pitches.sinker, clamp100(55 + k.rng() * 30));
          pitches.twoseam = Math.max(pitches.twoseam, clamp100(55 + k.rng() * 30));
        }

        if (isObj(overridesPitches)) {
          for (const key of PITCH_KEYS) {
            if (typeof overridesPitches[key] === 'number') {
              pitches[key] = clamp100(overridesPitches[key]);
            }
          }
        }
        return pitches;
      };

      const players = Object.create(null);
      let seq = 1;

      const createPlayer = (role, name, teamId, overrides = {}) => {
        const id = overrides.id || `p_${String(seq++).padStart(4, '0')}`;
        const growthType = overrides.growthType || pickFrom(GROWTH_TYPES);
        const peakAge = growthType === 'early' ? 25 : (growthType === 'late' ? 31 : 28);
        const pos = overrides.pos || (role === 'pitcher' ? 'P' : 'CF');
        const traits = Array.isArray(overrides.traits) ? [...overrides.traits] : [];
        const ovStats = overrides.stats || {};

        let stats;
        let pitches = null;

        if (role === 'pitcher') {
          const control = ovStats.control ?? rate();
          const stuff = ovStats.stuff ?? rate();
          const stamina = ovStats.stamina ?? rate();
          const spin = ovStats.spin ?? clamp100(stuff * 0.65 + 18 + (k.rng() - 0.5) * 24);
          const pinch = ovStats.pinch ?? clamp100(45 + (traits.includes('ice_veins') ? 28 : 0) + (k.rng() - 0.5) * 40);
          stats = {
            control, stuff, stamina, spin, pinch,
            fielding: ovStats.fielding ?? rate(),
            arm: ovStats.arm ?? rate(),
            speed: ovStats.speed ?? rate(),
          };
          pitches = generatePitchArsenal(stuff, control, traits, overrides.pitches);
        } else {
          const contact = ovStats.contact ?? rate();
          const power = ovStats.power ?? rate();
          const eye = ovStats.eye ?? rate();
          const exitVelo = ovStats.exitVelo ?? clamp100(power * 0.72 + contact * 0.18 + (k.rng() - 0.5) * 18);
          const bunt = ovStats.bunt ?? clamp100(45 + (100 - power) * 0.25 + (k.rng() - 0.5) * 32);
          const chance = ovStats.chance ?? clamp100(45 + (traits.includes('clutch') ? 28 : 0) + (k.rng() - 0.5) * 40);
          const pressure = ovStats.pressure ?? clamp100(45 + (traits.includes('clutch') ? 20 : 0) + (k.rng() - 0.5) * 42);
          stats = {
            contact, power, exitVelo, bunt, chance, pressure, eye,
            fielding: ovStats.fielding ?? rate(),
            arm: ovStats.arm ?? rate(),
            speed: ovStats.speed ?? rate(),
          };
        }

        const base = {
          id,
          name,
          role,
          roleDetail: overrides.roleDetail || (role === 'pitcher' ? 'SP' : 'starter'),
          pos,
          subPos: Array.isArray(overrides.subPos) ? [...overrides.subPos] : [],
          throws: overrides.throws || 'R',
          bats: overrides.bats || 'R',
          age: overrides.age ?? Math.round(20 + k.rng() * 12),
          rank: overrides.rank || 'B',
          condition: overrides.condition ?? rollCondition(),
          bio: overrides.bio || '',
          visual: {
            spriteId: overrides.spriteId || (role === 'pitcher' ? 'pitcher_default' : 'batter_default'),
            teamColor: teamId || 'fa',
          },
          stats,
          pitches,
          personality: overrides.personality || pickFrom(PERSONALITIES),
          traits,
          dialogueOverrides: isObj(overrides.dialogueOverrides) ? safeClone(overrides.dialogueOverrides) : {},
          lifecycle: { growthType, peakAge, exp: 0, status: 'active' },
          contract: { teamId: teamId || null, salary: 2000, yearsLeft: 2, serviceYears: 1 },
          career: role === 'pitcher'
            ? { seasons: 1, games: 0, outs: 0, pitches: 0, so: 0, r: 0 }
            : { seasons: 1, games: 0, pa: 0, ab: 0, h: 0, hr: 0, rbi: 0 },
        };
        players[id] = base;
        return id;
      };

      const buildTeamFromSpec = (slotId, fallbackLabel, fallbackPrefix, fallbackColor, spec) => {
        if (spec && Array.isArray(spec.members) && (spec.members.length === 13 || spec.members.length === 30)) {
          const is30 = spec.members.length === 30;
          const batters = spec.members.slice(0, is30 ? 17 : 9);
          const pitchers = spec.members.slice(is30 ? 17 : 9);

          const toId = (m) => createPlayer(m.role, m.name, slotId, {
            roleDetail: m.roleDetail,
            pos: m.pos,
            subPos: m.subPos,
            throws: m.throws,
            bats: m.bats,
            age: m.age,
            rank: m.rank,
            bio: m.bio,
            personality: m.personality,
            growthType: m.growthType,
            traits: m.traits,
            stats: m.stats,
            pitches: m.pitches,
            dialogueOverrides: m.dialogueOverrides,
          });

          const lineup = batters.slice(0, 9).map(toId);
          const bench = batters.slice(9).map(toId);
          const spList = is30 ? pitchers.slice(0, 5).map(toId) : [toId(pitchers[0])];
          const bpList = is30 ? pitchers.slice(5).map(toId) : pitchers.slice(1).map(toId);

          return {
            id: slotId,
            name: spec.name || fallbackLabel,
            color: spec.color || fallbackColor,
            budget: 30000,
            lineup,
            bench,
            rotation: spList,
            pitcher: spList[0],
            bullpen: bpList,
          };
        }

        const spId = createPlayer('pitcher', `${fallbackPrefix}先発`, slotId, { pos: 'P', roleDetail: 'SP' });
        return {
          id: slotId,
          name: fallbackLabel,
          color: fallbackColor,
          budget: 30000,
          lineup: LINEUP_POSITIONS.map((pos, i) =>
            createPlayer('batter', `${fallbackPrefix}${i + 1}番`, slotId, { pos, roleDetail: 'starter' })
          ),
          bench: [],
          rotation: [spId],
          pitcher: spId,
          bullpen: Array.from({ length: 3 }, (_, i) =>
            createPlayer('pitcher', `${fallbackPrefix}救援${i + 1}`, slotId, { pos: 'P', roleDetail: 'RP' })
          ),
        };
      };

      const opts = k._buildOptions || {};
      const awayTeam = buildTeamFromSpec('away', 'ビジター', 'V', '#2563eb', opts.awaySpec || null);
      const homeTeam = buildTeamFromSpec('home', 'ホーム', 'H', '#dc2626', opts.homeSpec || null);

      const validPos = new Set([...FIELD_POSITIONS, 'DH']);
      const validPlayer = (p) =>
        isObj(p) && typeof p.id === 'string' && p.id.length > 0 &&
        typeof p.name === 'string' && p.name.length > 0 &&
        (p.role === 'batter' || p.role === 'pitcher') &&
        validPos.has(p.pos) &&
        isIntIn(p.age, 15, 60) &&
        isIntIn(p.condition ?? 0, -2, 2) &&
        isObj(p.visual) && typeof p.visual.spriteId === 'string' &&
        isObj(p.stats) &&
        isFiniteNumIn(p.stats.fielding, 0, 100) &&
        isFiniteNumIn(p.stats.arm, 0, 100) &&
        isFiniteNumIn(p.stats.speed, 0, 100) &&
        Object.values(p.stats).every((v) => isFiniteNumIn(v, 0, 100)) &&
        (p.pitches === null || p.pitches === undefined || (isObj(p.pitches) && Object.values(p.pitches).every((v) => isFiniteNumIn(v, 0, 100)))) &&
        PERSONALITIES.includes(p.personality) &&
        isObj(p.lifecycle) && (p.lifecycle.status === 'active' || p.lifecycle.status === 'retired');

      const validTeam = (t) =>
        isObj(t) && typeof t.id === 'string' && typeof t.name === 'string' &&
        Array.isArray(t.lineup) && t.lineup.length === 9 && t.lineup.every((id) => typeof id === 'string') &&
        Array.isArray(t.bench) && t.bench.length <= 20 && t.bench.every((id) => typeof id === 'string') &&
        Array.isArray(t.rotation) && t.rotation.length <= 10 && t.rotation.every((id) => typeof id === 'string') &&
        typeof t.pitcher === 'string' &&
        Array.isArray(t.bullpen) && t.bullpen.length <= 20 && t.bullpen.every((id) => typeof id === 'string');

      const ro = k.slice('roster', {
        nextPlayerId: seq,
        players,
        teams: { away: awayTeam, home: homeTeam },
        freeAgents: [],
      }, (d) =>
        isNonNegInt(d.nextPlayerId) &&
        isObj(d.players) && Object.values(d.players).every(validPlayer) &&
        isObj(d.teams) && validTeam(d.teams.away) && validTeam(d.teams.home) &&
        Array.isArray(d.freeAgents) &&
        d.teams.away.lineup.every((id) => Boolean(d.players[id])) &&
        d.teams.home.lineup.every((id) => Boolean(d.players[id])) &&
        Boolean(d.players[d.teams.away.pitcher]) &&
        Boolean(d.players[d.teams.home.pitcher])
      );

      k.rosterApi = {
        createCustomPlayer(role, name, teamId, overrides = {}) {
          const id = createPlayer(role, name, teamId, {
            ...overrides,
            id: overrides.id || `p_${String(ro.nextPlayerId++).padStart(4, '0')}`,
          });
          return ro.players[id];
        },
        setLineupSlot(teamId, slotIdx, playerId) {
          if (!isIntIn(slotIdx, 0, 8) || !ro.players[playerId]) throw new Error('不正な打順または選手IDです');
          ro.teams[teamId].lineup[slotIdx] = playerId;
          ro.players[playerId].contract.teamId = teamId;
          ro.players[playerId].visual.teamColor = teamId;
        },
        setPitcher(teamId, playerId) {
          if (!ro.players[playerId]) throw new Error('不正な投手IDです');
          ro.teams[teamId].pitcher = playerId;
          ro.players[playerId].contract.teamId = teamId;
          ro.players[playerId].visual.teamColor = teamId;
        },
      };

      k.on('SUBSTITUTE_PITCHER', ({ team: t, pitcherId }) => {
        const r = k.get('rules');
        if (r && r.over) return;
        const tm = ro.teams[t];
        if (!tm || !tm.bullpen.length) return;
        const oldId = tm.pitcher;
        let nextId = null;
        if (pitcherId && tm.bullpen.includes(pitcherId)) {
          tm.bullpen.splice(tm.bullpen.indexOf(pitcherId), 1);
          nextId = pitcherId;
        } else {
          nextId = tm.bullpen.shift();
        }
        tm.pitcher = nextId;
        k.emit('PITCHER_CHANGED', {
          team: t,
          outId: oldId,
          out: ro.players[oldId].name,
          inId: nextId,
          in: ro.players[nextId].name,
        });
      });

      k.on('PINCH_HIT', ({ team: t, slotIdx, benchId }) => {
        const r = k.get('rules');
        if (r && r.over) return;
        const tm = ro.teams[t];
        if (!tm || !isIntIn(slotIdx, 0, 8) || !tm.bench.includes(benchId)) return;
        const outId = tm.lineup[slotIdx];
        const outPos = ro.players[outId].pos;
        tm.bench.splice(tm.bench.indexOf(benchId), 1);
        tm.lineup[slotIdx] = benchId;
        ro.players[benchId].pos = outPos;
        ro.players[benchId].roleDetail = 'starter';
        k.emit('BATTER_CHANGED', {
          team: t,
          slotIdx,
          outId,
          out: ro.players[outId].name,
          inId: benchId,
          in: ro.players[benchId].name,
        });
      });
    },
  };

  window.BMK.roster = roster;
})();
