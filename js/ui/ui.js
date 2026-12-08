(() => {
  'use strict';

  const {
    isObj, FIELD_POSITIONS, POS_LABEL, PERSONALITY_LABEL,
    CONDITION_ICON, TRAIT_LABEL,
    LABEL, PITCH_LABEL, calcDefenseRating, getFieldersMap, matchup,
  } = window.BMK;

  const ui = {
    name: 'ui',
    requires: ['rules', 'stats', 'assets', 'dialogue'],
    init(k) {
      const $ = (id) => document.getElementById(id);
      const ns = 'http://www.w3.org/2000/svg';
      const r = k.get('rules');
      const lampsB = Array.from($('lampsB').children);
      const lampsS = Array.from($('lampsS').children);
      const lampsO = Array.from($('lampsO').children);
      const playBtns = [$('bPitch'), $('bAtBat'), $('bGame'), $('bAuto')];

      let animRaf = null;
      let lastPlay = { text: 'プレイボール！', style: '' };
      let pendingAnim = null;

      const crowdGroup = $('crowdDots');
      if (crowdGroup && !crowdGroup.childNodes.length) {
        const crowdColors = ['#f87171', '#60a5fa', '#facc15', '#e2e8f0', '#4ade80'];
        for (let i = 0; i < 65; i++) {
          const t = (i + 0.5) / 65;
          const cx = 36 + t * 528;
          const arch = Math.sin(t * Math.PI) * 145;
          const cy = 152 - arch + ((i * 7) % 14);
          const dot = document.createElementNS(ns, 'rect');
          dot.setAttribute('x', cx.toFixed(1));
          dot.setAttribute('y', cy.toFixed(1));
          dot.setAttribute('width', '4');
          dot.setAttribute('height', '4');
          dot.setAttribute('fill', crowdColors[i % crowdColors.length]);
          crowdGroup.appendChild(dot);
        }
      }

      const POS_COORDS = {
        P:  { x: 300, y: 274 },
        C:  { x: 300, y: 386 },
        '1B': { x: 404, y: 266 },
        '2B': { x: 348, y: 214 },
        '3B': { x: 196, y: 266 },
        SS: { x: 252, y: 214 },
        LF: { x: 156, y: 146 },
        CF: { x: 300, y: 108 },
        RF: { x: 444, y: 146 },
      };

      const BASE_COORDS = [
        { x: 416, y: 280 },
        { x: 300, y: 186 },
        { x: 184, y: 280 },
      ];

      const tabBtns = Array.from(document.querySelectorAll('.tab-btn'));
      const panes = {
        away: $('pane-away'),
        home: $('pane-home'),
        'def-away': $('pane-def-away'),
        'def-home': $('pane-def-home'),
        draft: $('pane-draft'),
      };
      for (const btn of tabBtns) {
        btn.onclick = () => {
          const target = btn.dataset.tab;
          for (const b of tabBtns) b.classList.toggle('active', b === btn);
          for (const [key, el] of Object.entries(panes)) {
            if (el) el.classList.toggle('active', key === target);
          }
        };
      }

      const fmtCond = (c) => CONDITION_ICON[c ?? 0] || 'ー';
      const fmtTraits = (arr) => (arr && arr.length) ? arr.map((t) => TRAIT_LABEL[t] || t).join('・') : '-';

      const setLamps = (els, count) => {
        for (let i = 0; i < els.length; i++) els[i].classList.toggle('on', i < count);
      };

      const appendCell = (tr, text, cls) => {
        const el = document.createElement(tr.parentNode.tagName === 'THEAD' ? 'th' : 'td');
        el.textContent = text;
        if (cls) el.className = cls;
        tr.appendChild(el);
      };

      const renderLineScore = () => {
        const ro = k.get('roster');
        const cols = Math.max(9, r.inning);
        const head = $('lsHead'), away = $('lsAway'), home = $('lsHome');
        head.replaceChildren(); away.replaceChildren(); home.replaceChildren();

        appendCell(head, 'TEAM');
        appendCell(away, ro.teams.away.name, 'team');
        appendCell(home, ro.teams.home.name, 'team');

        for (let i = 1; i <= cols; i++) {
          appendCell(head, String(i));
          const aVal = r.innings.away[i - 1];
          const hVal = r.innings.home[i - 1];
          const aCur = !r.over && r.inning === i && r.half === 'top' ? 'cur' : '';
          const hCur = !r.over && r.inning === i && r.half === 'bottom' ? 'cur' : '';
          appendCell(away, aVal === undefined ? '' : String(aVal), aCur);
          appendCell(home, hVal === undefined ? '' : String(hVal), hCur);
        }

        appendCell(head, 'R');
        appendCell(head, 'H');
        appendCell(away, String(r.score.away), 'total');
        appendCell(away, String(r.hits.away), 'hits');
        appendCell(home, String(r.score.home), 'total');
        appendCell(home, String(r.hits.home), 'hits');
      };

      const fmtAvg = (h, ab) => (ab ? (h / ab).toFixed(3).replace(/^0/, '') : '.---');
      const fmtIp = (outs) => `${Math.floor(outs / 3)}.${outs % 3}`;

      const buildTable = (tbl, headers, rows) => {
        if (!tbl) return;
        tbl.replaceChildren();
        const thead = document.createElement('thead');
        const hr = document.createElement('tr');
        for (const h of headers) {
          const th = document.createElement('th');
          th.textContent = h;
          hr.appendChild(th);
        }
        thead.appendChild(hr);
        tbl.appendChild(thead);

        const tbody = document.createElement('tbody');
        for (const row of rows) {
          const tr = document.createElement('tr');
          for (const cell of row) {
            const td = document.createElement('td');
            if (isObj(cell) && cell.pos) {
              const tag = document.createElement('span');
              tag.className = 'pos-tag';
              tag.textContent = POS_LABEL[cell.pos] || cell.pos;
              td.appendChild(tag);
              td.appendChild(document.createTextNode(cell.name));
            } else {
              td.textContent = String(cell);
            }
            tr.appendChild(td);
          }
          tbody.appendChild(tr);
        }
        tbl.appendChild(tbody);
      };

      const renderTables = () => {
        const ro = k.get('roster');
        const st = k.get('stats');
        $('tabLblAway').textContent = `${ro.teams.away.name} 成績`;
        $('tabLblHome').textContent = `${ro.teams.home.name} 成績`;
        $('tabDefAway').textContent = `${ro.teams.away.name} 名鑑`;
        $('tabDefHome').textContent = `${ro.teams.home.name} 名鑑`;

        for (const [team, batId, pitId, defId] of [
          ['away', 'batAway', 'pitAway', 'defTblAway'],
          ['home', 'batHome', 'pitHome', 'defTblHome'],
        ]) {
          const tm = ro.teams[team];
          const batRows = tm.lineup.map((pid) => {
            const p = ro.players[pid];
            const d = st.batters[pid] || { pa: 0, ab: 0, h: 0, hr: 0, rbi: 0, bb: 0, so: 0 };
            return [{ pos: p.pos, name: `${p.name} ${fmtCond(p.condition)}` }, d.pa, d.ab, d.h, d.hr, d.rbi, d.bb, d.so, fmtAvg(d.h, d.ab)];
          });
          buildTable($(batId), ['選手/調子', '打席', '打数', '安打', '本', '打点', '四球', '三振', '打率'], batRows);

          const pitIds = st.pitcherOrder[team].length ? st.pitcherOrder[team] : [tm.pitcher];
          const pitRows = pitIds.map((pid) => {
            const p = ro.players[pid];
            const d = st.pitchers[pid] || { outs: 0, pitches: 0, h: 0, bb: 0, so: 0, r: 0 };
            return [{ pos: 'P', name: `${p.name} ${fmtCond(p.condition)}` }, fmtIp(d.outs), d.pitches, d.h, d.so, d.bb, d.r];
          });
          buildTable($(pitId), ['投手/調子', '回', '球数', '被安', '奪三', '与四', '失点'], pitRows);

          // 全30名名鑑（スタメン＋控え＋ローテ＋ブルペン）
          const seen = new Set();
          const allIds = [...tm.lineup, ...tm.bench, ...tm.rotation, ...tm.bullpen].filter((id) => {
            if (seen.has(id)) return false;
            seen.add(id);
            return true;
          });
          const defRows = allIds.map((pid) => {
            const p = ro.players[pid];
            const mainStat = p.role === 'pitcher'
              ? `威${p.stats.stuff}/制${p.stats.control}`
              : `ミ${p.stats.contact}/パ${p.stats.power}`;
            return [
              { pos: p.pos, name: `${p.name}(${p.age})` },
              `${p.rank || 'B'}/${p.roleDetail}`,
              fmtCond(p.condition),
              mainStat,
              `守${calcDefenseRating(p, p.pos)}/走${p.stats.speed}`,
              fmtTraits(p.traits),
            ];
          });
          buildTable($(defId), ['位置/選手', '格/枠', '調子', '主要能力', '守備/走力', '特殊能力'], defRows);
        }

        // ドラフト候補プール（初回のみ上位50名を描画）
        const draftTbl = $('draftTbl');
        const pool = window.BMK.DRAFT_POOL || [];
        if (draftTbl && !draftTbl.childNodes.length && pool.length) {
          const rankOrder = { S: 0, A: 1, B: 2, C: 3, D: 4 };
          const sorted = pool.slice().sort((a, b) => (rankOrder[a.rank] ?? 9) - (rankOrder[b.rank] ?? 9)).slice(0, 50);
          const rows = sorted.map((p) => {
            const mainStat = p.role === 'pitcher'
              ? `威${p.stats.stuff}/制${p.stats.control}/ス${p.stats.stamina}`
              : `ミ${p.stats.contact}/パ${p.stats.power}/走${p.stats.speed}`;
            return [
              { pos: p.pos, name: `${p.name}(${p.age})` },
              p.rank,
              p.role === 'pitcher' ? '投手' : '野手',
              mainStat,
              fmtTraits(p.traits),
              p.bio || '-',
            ];
          });
          buildTable(draftTbl, ['位置/候補名', '格', '区分', '主要能力', '特殊能力', '寸評'], rows);
        }
      };

      const createFieldPlayerNode = (x, y, color, role, badgeText, subText, pose = 'idle') => {
        const g = document.createElementNS(ns, 'g');
        g.setAttribute('transform', `translate(${x}, ${y})`);

        const sh = document.createElementNS(ns, 'ellipse');
        sh.setAttribute('cx', '0'); sh.setAttribute('cy', '2');
        sh.setAttribute('rx', '9'); sh.setAttribute('ry', '3.5');
        sh.setAttribute('fill', 'rgba(0,0,0,0.42)');
        g.appendChild(sh);

        const icon = k.assets.makePixelSvg(color, role, pose);
        icon.setAttribute('x', '-12');
        icon.setAttribute('y', '-22');
        icon.setAttribute('width', '24');
        icon.setAttribute('height', '24');
        g.appendChild(icon);

        const plateW = Math.max(46, badgeText.length * 7 + 8);
        const plate = document.createElementNS(ns, 'rect');
        plate.setAttribute('x', (-plateW / 2).toFixed(1));
        plate.setAttribute('y', '4');
        plate.setAttribute('width', plateW.toFixed(1));
        plate.setAttribute('height', subText ? '21' : '12');
        plate.setAttribute('rx', '3');
        plate.setAttribute('fill', 'rgba(15, 23, 42, 0.82)');
        plate.setAttribute('stroke', 'rgba(255,255,255,0.2)');
        plate.setAttribute('stroke-width', '0.7');
        g.appendChild(plate);

        const txt = document.createElementNS(ns, 'text');
        txt.setAttribute('x', '0');
        txt.setAttribute('y', '12.5');
        txt.setAttribute('text-anchor', 'middle');
        txt.setAttribute('fill', '#f8fafc');
        txt.setAttribute('font-size', '8.5');
        txt.setAttribute('font-weight', '700');
        txt.textContent = badgeText;
        g.appendChild(txt);

        if (subText) {
          const sub = document.createElementNS(ns, 'text');
          sub.setAttribute('x', '0');
          sub.setAttribute('y', '21.5');
          sub.setAttribute('text-anchor', 'middle');
          sub.setAttribute('fill', '#fbbf24');
          sub.setAttribute('font-size', '7.5');
          sub.setAttribute('font-family', 'ui-monospace, monospace');
          sub.textContent = subText;
          g.appendChild(sub);
        }
        return g;
      };

      const renderFieldActors = (highlightZone = null, swingPose = false) => {
        const ro = k.get('roster');
        const off = r.half === 'top' ? 'away' : 'home';
        const def = off === 'away' ? 'home' : 'away';
        const offColor = ro.teams[off].color;
        const defColor = ro.teams[def].color;

        const fieldersLayer = $('fieldersLayer');
        fieldersLayer.replaceChildren();
        const fielders = getFieldersMap(k, def);
        for (const pos of FIELD_POSITIONS) {
          const p = fielders[pos];
          const coord = POS_COORDS[pos];
          if (!p || !coord) continue;
          const dx = highlightZone === pos ? (pos.includes('L') ? 8 : (pos.includes('R') ? -8 : 0)) : 0;
          const dy = highlightZone === pos ? -6 : 0;
          const totalDef = calcDefenseRating(p, pos);
          const node = createFieldPlayerNode(
            coord.x + dx,
            coord.y + dy,
            defColor,
            pos === 'P' ? 'pitcher' : 'fielder',
            `${POS_LABEL[pos]} ${p.name}`,
            `守${totalDef} ${fmtCond(p.condition)}`
          );
          fieldersLayer.appendChild(node);
        }

        const runnersLayer = $('runnersLayer');
        runnersLayer.replaceChildren();
        for (let i = 0; i < 3; i++) {
          const runObj = r.bases[i];
          if (!runObj) continue;
          const p = ro.players[runObj.id];
          const bc = BASE_COORDS[i];
          const node = createFieldPlayerNode(
            bc.x,
            bc.y,
            offColor,
            'batter',
            `${i + 1}走 ${runObj.name}`,
            p ? `走${p.stats.speed}` : ''
          );
          runnersLayer.appendChild(node);
        }

        const batterLayer = $('batterLayer');
        batterLayer.replaceChildren();
        if (!r.over) {
          const m = matchup(k);
          const bNode = createFieldPlayerNode(
            282,
            362,
            offColor,
            'batter',
            m.batter.name,
            `走${m.batter.stats.speed} ${fmtCond(m.batter.condition)}`,
            swingPose ? 'swing' : 'idle'
          );
          batterLayer.appendChild(bNode);
        }
      };

      const playBallAnimation = (anim) => {
        if (animRaf) cancelAnimationFrame(animRaf);
        const trail = $('ballTrail');
        const ball = $('ballActor');
        const shadow = $('ballShadow');

        const pitchStart = { x: 300, y: 272 };
        const homePos = { x: 300, y: 360 };
        const hasHit = anim && typeof anim.tx === 'number' && typeof anim.ty === 'number';
        const duration = hasHit ? 680 : 320;
        const t0 = performance.now();

        trail.setAttribute('opacity', '0');
        ball.setAttribute('opacity', '1');
        shadow.setAttribute('opacity', '1');

        if (hasHit) {
          const ctrlX = (homePos.x + anim.tx) / 2;
          const arcLift = anim.trajectory === 'grounder' ? 0 : (anim.trajectory === 'homer' ? 115 : 58);
          const ctrlY = Math.min(homePos.y, anim.ty) - arcLift;
          trail.setAttribute('d', `M ${homePos.x} ${homePos.y} Q ${ctrlX} ${ctrlY} ${anim.tx} ${anim.ty}`);
          trail.setAttribute('stroke', anim.trajectory === 'homer' ? '#fde047' : (anim.isOut ? '#fca5a5' : '#60a5fa'));
        }

        const step = (now) => {
          const elapsed = now - t0;
          const p = Math.min(1, elapsed / duration);

          if (!hasHit || p < 0.35) {
            const pt = hasHit ? (p / 0.35) : p;
            const bx = pitchStart.x + (homePos.x - pitchStart.x) * pt;
            const by = pitchStart.y + (homePos.y - pitchStart.y) * pt;
            ball.setAttribute('transform', `translate(${bx.toFixed(1)}, ${by.toFixed(1)})`);
            shadow.setAttribute('cx', bx.toFixed(1));
            shadow.setAttribute('cy', (by + 4).toFixed(1));
          } else {
            const ht = (p - 0.35) / 0.65;
            const ctrlX = (homePos.x + anim.tx) / 2;
            const arcLift = anim.trajectory === 'grounder' ? 0 : (anim.trajectory === 'homer' ? 115 : 58);
            const ctrlY = Math.min(homePos.y, anim.ty) - arcLift;

            const inv = 1 - ht;
            const bx = inv * inv * homePos.x + 2 * inv * ht * ctrlX + ht * ht * anim.tx;
            const by = inv * inv * homePos.y + 2 * inv * ht * ctrlY + ht * ht * anim.ty;
            const groundY = homePos.y + (anim.ty - homePos.y) * ht;

            trail.setAttribute('opacity', Math.min(0.95, ht * 1.4).toFixed(2));
            ball.setAttribute('transform', `translate(${bx.toFixed(1)}, ${by.toFixed(1)})`);
            shadow.setAttribute('cx', bx.toFixed(1));
            shadow.setAttribute('cy', (groundY + 3).toFixed(1));
          }

          if (p < 1) {
            animRaf = requestAnimationFrame(step);
          } else {
            animRaf = null;
          }
        };

        animRaf = requestAnimationFrame(step);
      };

      const render = () => {
        renderLineScore();
        renderTables();

        for (const btn of playBtns) btn.disabled = r.over;

        const bgSpec = k.assets.getImage('ground_top');
        const bgImg = $('fieldBgImg');
        if (bgSpec && bgSpec.src) {
          bgImg.src = bgSpec.src;
          bgImg.style.display = 'block';
        }

        if (r.over) {
          const ro = k.get('roster');
          const res = r.winner === 'draw' ? '引き分け' : (r.winner === 'home' ? `${ro.teams.home.name} 勝利` : `${ro.teams.away.name} 勝利`);
          $('inningBadge').textContent = `試合終了（${res}）`;
        } else {
          $('inningBadge').textContent = `${r.inning}回${r.half === 'top' ? '表' : '裏'}`;
        }

        const banner = $('playBanner');
        banner.textContent = lastPlay.text;
        banner.className = 'play-banner' + (lastPlay.style ? ` ${lastPlay.style}` : '');

        setLamps(lampsB, r.over ? 0 : r.balls);
        setLamps(lampsS, r.over ? 0 : r.strikes);
        setLamps(lampsO, r.over ? 0 : r.outs);

        const ro = k.get('roster');
        const off = r.half === 'top' ? 'away' : 'home';
        const def = off === 'away' ? 'home' : 'away';
        const m = matchup(k);
        const pn = k.get('stats').pitches[m.pitcher.id] || 0;

        $('curPitcher').textContent = `${m.pitcher.name} [${m.pitcher.rank || 'B'}] ${fmtCond(m.pitcher.condition)}（${pn}球）`;
        $('curPitcherMeta').textContent = `${m.pitcher.age}歳 / 球威${m.pitcher.stats.stuff} 制球${m.pitcher.stats.control} / 特能:${fmtTraits(m.pitcher.traits)}`;
        k.assets.renderActor($('pitcherSprite'), m.pitcher, ro.teams[def].color);

        $('curBatter').textContent = `${m.batter.name} [${POS_LABEL[m.batter.pos]}/${m.batter.rank || 'B'}] ${fmtCond(m.batter.condition)}`;
        $('curBatterMeta').textContent = `${m.batter.age}歳 / ミ${m.batter.stats.contact} パ${m.batter.stats.power} 走${m.batter.stats.speed} / 特能:${fmtTraits(m.batter.traits)}`;
        k.assets.renderActor($('batterSprite'), m.batter, ro.teams[off].color);

        $('speechSpeaker').textContent = k.dialogue.last.speaker;
        $('speechText').textContent = k.dialogue.last.text;

        renderFieldActors(pendingAnim?.zone || null, Boolean(pendingAnim?.tx));
        if (pendingAnim) {
          playBallAnimation(pendingAnim);
          pendingAnim = null;
        }
      };

      k.on('PITCH_RESULT', ({ kind }) => {
        lastPlay = { text: PITCH_LABEL[kind] || kind, style: '' };
        if (kind !== 'IN_PLAY') pendingAnim = { tx: null, ty: null };
      });

      k.on('BATTED', (ev) => {
        const isOut = ev.result === 'groundout' || ev.result === 'flyout' || ev.result === 'doubleplay' || ev.result === 'sacfly';
        pendingAnim = { tx: ev.tx, ty: ev.ty, trajectory: ev.trajectory, zone: ev.zone, isOut };
      });

      k.on('AT_BAT_END', ({ batter, result, zone }) => {
        const posTxt = zone ? `（${POS_LABEL[zone]}方向）` : '';
        const style = result === 'homer' ? 'hr' : (['single', 'double', 'triple'].includes(result) ? 'hit' : 'out');
        lastPlay = { text: `${batter}：${LABEL[result]}${posTxt}`, style };
      });

      k.on('PITCHER_CHANGED', ({ out, in: inName }) => {
        lastPlay = { text: `投手交代：${out} → ${inName}`, style: '' };
      });

      k.on('BATTER_CHANGED', ({ out, in: inName }) => {
        lastPlay = { text: `代打起用：${out} → ${inName}`, style: 'hit' };
      });

      k.on('GROWTH_APPLIED', ({ changes }) => {
        const outEl = $('out');
        if (outEl && changes && changes.length) {
          outEl.textContent = `【試合後の成長・変化】\n${changes.join('\n')}`;
        }
      });

      k.on('GAME_END', ({ winner, score }) => {
        const ro = k.get('roster');
        const res = winner === 'draw' ? '引き分け' : (winner === 'home' ? `${ro.teams.home.name} 勝利` : `${ro.teams.away.name} 勝利`);
        lastPlay = { text: `試合終了 ${res}（${score.away} - ${score.home}）`, style: 'hr' };
      });

      k.on('STATE_RESTORED', () => {
        lastPlay = { text: r.over ? '試合終了（復元）' : 'セーブデータ復元完了', style: '' };
        pendingAnim = null;
        $('ballTrail').setAttribute('opacity', '0');
        $('ballActor').setAttribute('opacity', '0');
        $('ballShadow').setAttribute('opacity', '0');
        render();
      });

      k.on('SIM_STEP', render);
      k.on('GAME_END', render);
      k.on('ASSETS_LOADED', render);
      k.on('KERNEL_READY', render);
    },
  };

  window.BMK.ui = ui;
})();
