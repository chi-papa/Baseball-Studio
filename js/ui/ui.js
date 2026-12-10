(() => {
  'use strict';

  const {
    isObj, FIELD_POSITIONS, POS_LABEL,
    CONDITION_ICON, TRAIT_LABEL, hasTrait,
    LABEL, PITCH_LABEL, calcDefenseRating, getFieldersMap, matchup,
  } = window.BMK;

  const PITCH_SHORT = {
    straight: '直', curve: 'カ', shoot: 'シュ', fork: 'フ',
    changeup: 'チ', slider: 'ス', sinker: 'シン', twoseam: 'ツ',
    knuckle: 'ナ', slowcurve: '遅カ',
  };

  // 数値(0-100) → SS〜E ランク変換＆カラー
  const toGrade = (v) => {
    const n = Number(v ?? 50);
    if (n >= 95) return 'SS';
    if (n >= 85) return 'S';
    if (n >= 75) return 'A';
    if (n >= 65) return 'B';
    if (n >= 50) return 'C';
    if (n >= 35) return 'D';
    return 'E';
  };

  const GRADE_COLOR = {
    SS: '#f472b6',
    S:  '#fb7185',
    A:  '#fb923c',
    B:  '#facc15',
    C:  '#4ade80',
    D:  '#60a5fa',
    E:  '#94a3b8',
  };

  // ラベル＋色付きランクの断片を作成（テーブル・ライブ一覧用）
  const createStatFrag = (items) => {
    const frag = document.createDocumentFragment();
    items.forEach((item, idx) => {
      if (idx > 0) frag.appendChild(document.createTextNode(' '));
      if (item.label) {
        const lbl = document.createElement('span');
        lbl.textContent = item.label;
        lbl.style.color = '#94a3b8';
        frag.appendChild(lbl);
      }
      const g = toGrade(item.val);
      const valEl = document.createElement('span');
      valEl.textContent = g;
      valEl.style.color = GRADE_COLOR[g];
      valEl.style.fontWeight = '900';
      if (g === 'SS') {
        valEl.style.textShadow = '0 0 6px rgba(244,114,182,0.75)';
      }
      frag.appendChild(valEl);
    });
    return frag;
  };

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
      let hrFxRaf = null;
      let changeTimer1 = null;
      let changeTimer2 = null;
      let lastPlay = { text: 'プレイボール！', style: '' };
      let lastPitchHud = { type: '---', speed: '---' };
      let prevHalf = r.half;
      let prevInning = r.inning;

      let prePlaySnap = null;
      let pendingPitch = null;
      let pendingBatted = null;
      let pendingAtBat = null;

      window.BMK.uiBusy = false;

      // チェンジ幕間オーバーレイをフィールド内に生成
      const stageEl = $('stadiumStage');
      let changeOverlay = $('changeOverlay');
      if (stageEl && !changeOverlay) {
        changeOverlay = document.createElement('div');
        changeOverlay.id = 'changeOverlay';
        Object.assign(changeOverlay.style, {
          position: 'absolute',
          inset: '0',
          zIndex: '9',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '4px',
          background: 'rgba(6, 12, 22, 0.72)',
          backdropFilter: 'blur(2px)',
          opacity: '0',
          pointerEvents: 'none',
          transition: 'opacity 0.24s ease',
        });

        const title = document.createElement('div');
        title.id = 'changeTitle';
        Object.assign(title.style, {
          fontSize: 'clamp(22px, 6vw, 34px)',
          fontWeight: '900',
          letterSpacing: '0.14em',
          color: '#fde047',
          textShadow: '0 2px 12px rgba(0,0,0,0.95)',
        });
        title.textContent = 'CHANGE!!';

        const sub = document.createElement('div');
        sub.id = 'changeSub';
        Object.assign(sub.style, {
          fontSize: 'clamp(12px, 3.2vw, 15px)',
          fontWeight: '800',
          color: '#f8fafc',
          padding: '3px 12px',
          borderRadius: '999px',
          background: 'rgba(15, 23, 42, 0.85)',
          border: '1px solid rgba(250, 204, 21, 0.45)',
        });

        changeOverlay.append(title, sub);
        stageEl.appendChild(changeOverlay);
      }

      const clearChangeCurtain = () => {
        if (changeTimer1) { clearTimeout(changeTimer1); changeTimer1 = null; }
        if (changeTimer2) { clearTimeout(changeTimer2); changeTimer2 = null; }
        if (changeOverlay) changeOverlay.style.opacity = '0';
        window.BMK.uiBusy = false;
      };

      const crowdDots = [];
      const crowdGroup = $('crowdDots');
      if (crowdGroup && !crowdGroup.childNodes.length) {
        const crowdColors = ['#f87171', '#60a5fa', '#facc15', '#e2e8f0', '#4ade80'];
        for (let i = 0; i < 72; i++) {
          const t = (i + 0.5) / 72;
          const cx = 34 + t * 532;
          const arch = Math.sin(t * Math.PI) * 145;
          const cy = 152 - arch + ((i * 7) % 14);
          if (cx > 238 && cx < 362 && cy < 56) continue;
          const dot = document.createElementNS(ns, 'rect');
          dot.setAttribute('x', cx.toFixed(1));
          dot.setAttribute('y', cy.toFixed(1));
          dot.setAttribute('width', '4.2');
          dot.setAttribute('height', '4.2');
          dot.setAttribute('rx', '1');
          dot.setAttribute('fill', crowdColors[i % crowdColors.length]);
          crowdGroup.appendChild(dot);
          crowdDots.push({ el: dot, x: cx, y: cy, phase: i * 0.45 });
        }
      }

      const POS_COORDS = {
        P:    { x: 300, y: 274 },
        C:    { x: 300, y: 386 },
        '1B': { x: 404, y: 266 },
        '2B': { x: 348, y: 214 },
        '3B': { x: 196, y: 266 },
        SS:   { x: 252, y: 214 },
        LF:   { x: 156, y: 146 },
        CF:   { x: 300, y: 108 },
        RF:   { x: 444, y: 146 },
      };

      const BASE_PATH = [
        { x: 294, y: 362 },
        { x: 408, y: 282 },
        { x: 300, y: 194 },
        { x: 192, y: 282 },
        { x: 300, y: 364 },
      ];

      const BASE_COORDS = [
        { x: 416, y: 280 },
        { x: 300, y: 186 },
        { x: 184, y: 280 },
      ];

      const PITCH_COLORS = {
        'ストレート':     '#e0f2fe',
        'カーブ':         '#c084fc',
        'シュート':       '#f472b6',
        'フォーク':       '#34d399',
        'チェンジアップ': '#fb923c',
        'スライダー':     '#38bdf8',
        'シンカー':       '#2dd4bf',
        'ツーシーム':     '#fda4af',
        'ナックル':       '#fde047',
        'スローカーブ':   '#a78bfa',
      };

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
      const fmtAvg = (h, ab) => (ab ? (h / ab).toFixed(3).replace(/^0/, '') : '.---');
      const fmtIp = (outs) => `${Math.floor(outs / 3)}.${outs % 3}`;
      const fmtEra = (rRuns, outs) => {
        if (!outs) return rRuns > 0 ? '99.99' : '-.--';
        return ((rRuns * 27) / outs).toFixed(2);
      };
      const fmtK9 = (so, outs) => {
        if (!outs) return '-.--';
        return ((so * 27) / outs).toFixed(2);
      };
      const getTopArsenalItems = (pitches) => {
        if (!isObj(pitches)) return [];
        return Object.entries(pitches)
          .filter(([, v]) => v > 0)
          .sort((a, b) => b[1] - a[1])
          .slice(0, 4)
          .map(([key, v]) => ({ label: PITCH_SHORT[key] || key, val: v }));
      };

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

      const renderMiniScore = () => {
        const el = $('miniScoreHud');
        if (!el) return;
        const ro = k.get('roster');
        const aName = ro.teams.away.name || '先';
        const hName = ro.teams.home.name || '後';
        const aInit = Array.from(aName)[0] || '先';
        const hInit = Array.from(hName)[0] || '後';

        el.replaceChildren();

        const aTag = document.createElement('span');
        aTag.className = 'ms-init';
        aTag.style.background = ro.teams.away.color || '#2563eb';
        aTag.textContent = aInit;

        const aNum = document.createElement('span');
        aNum.textContent = String(r.score.away);

        const sep = document.createElement('span');
        sep.className = 'ms-sep';
        sep.textContent = '-';

        const hNum = document.createElement('span');
        hNum.textContent = String(r.score.home);

        const hTag = document.createElement('span');
        hTag.className = 'ms-init';
        hTag.style.background = ro.teams.home.color || '#dc2626';
        hTag.textContent = hInit;

        el.append(aTag, aNum, sep, hNum, hTag);
      };

      const renderLiveRoster = () => {
        const orderEl = $('liveOrderList');
        const bpEl = $('liveBullpenList');
        const benchEl = $('liveBenchList');
        if (!orderEl || !bpEl || !benchEl) return;

        const ro = k.get('roster');
        const st = k.get('stats');
        const off = r.half === 'top' ? 'away' : 'home';
        const def = off === 'away' ? 'home' : 'away';
        const offTeam = ro.teams[off];
        const defTeam = ro.teams[def];

        const curIdx = (r.batterIdx?.[off] ?? 0) % 9;
        const nextIdx = (curIdx + 1) % 9;

        const orderTitle = $('liveOrderTitle');
        if (orderTitle) orderTitle.textContent = `打順：${offTeam.name}`;
        const bpTitle = $('liveBullpenTitle');
        if (bpTitle) bpTitle.textContent = `投手陣：${defTeam.name}`;
        const benchTitle = $('liveBenchTitle');
        if (benchTitle) benchTitle.textContent = `控え野手：${offTeam.name}`;

        const makeRow = (cls, numTxt, posTxt, nameTxt, metaContent) => {
          const li = document.createElement('li');
          li.className = 'live-item' + (cls ? ` ${cls}` : '');

          const left = document.createElement('div');
          left.className = 'live-left';
          if (numTxt) {
            const num = document.createElement('span');
            num.className = 'live-num';
            num.textContent = numTxt;
            left.appendChild(num);
          }
          if (posTxt) {
            const pos = document.createElement('span');
            pos.className = 'pos-tag';
            pos.textContent = posTxt;
            left.appendChild(pos);
          }
          const name = document.createElement('span');
          name.className = 'live-name';
          name.textContent = nameTxt;
          left.appendChild(name);

          const meta = document.createElement('span');
          meta.className = 'live-meta';
          if (metaContent instanceof Node) {
            meta.appendChild(metaContent);
          } else {
            meta.textContent = String(metaContent || '');
          }

          li.append(left, meta);
          return li;
        };

        orderEl.replaceChildren();
        offTeam.lineup.forEach((pid, idx) => {
          const p = ro.players[pid];
          const d = st.batters[pid] || { ab: 0, h: 0, hr: 0 };
          const cls = !r.over && idx === curIdx ? 'active' : (!r.over && idx === nextIdx ? 'next' : '');
          const hrTxt = d.hr > 0 ? ` ${d.hr}本` : '';
          const meta = `${d.h}/${d.ab}${hrTxt}`;
          orderEl.appendChild(makeRow(cls, String(idx + 1), POS_LABEL[p.pos] || p.pos, `${p.name} ${fmtCond(p.condition)}`, meta));
        });

        bpEl.replaceChildren();
        const curP = ro.players[defTeam.pitcher];
        if (curP) {
          const pd = st.pitchers[curP.id] || { pitches: 0, so: 0 };
          bpEl.appendChild(makeRow('pitching', '投', '現', `${curP.name} ${fmtCond(curP.condition)}`, `${pd.pitches}球 K${pd.so}`));
        }
        const bullpen = defTeam.bullpen || [];
        if (bullpen.length) {
          bullpen.slice(0, 6).forEach((pid) => {
            const p = ro.players[pid];
            if (!p) return;
            const metaFrag = createStatFrag([
              { label: '威', val: p.stats.stuff },
              { label: '回', val: p.stats.spin ?? 50 },
            ]);
            bpEl.appendChild(makeRow('', '控', p.roleDetail || 'RP', `${p.name} ${fmtCond(p.condition)}`, metaFrag));
          });
        } else {
          bpEl.appendChild(makeRow('', '', '', 'ブルペン待機なし', ''));
        }

        benchEl.replaceChildren();
        const bench = offTeam.bench || [];
        if (bench.length) {
          bench.slice(0, 5).forEach((pid) => {
            const p = ro.players[pid];
            if (!p) return;
            const metaFrag = createStatFrag([
              { label: 'ミ', val: p.stats.contact },
              { label: '長', val: p.stats.power },
            ]);
            benchEl.appendChild(makeRow('', '', POS_LABEL[p.pos] || p.pos, `${p.name} ${fmtCond(p.condition)}`, metaFrag));
          });
        } else {
          benchEl.appendChild(makeRow('', '', '', '控え野手なし', ''));
        }
      };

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
            if (cell instanceof Node) {
              td.appendChild(cell);
            } else if (isObj(cell) && cell.pos) {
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
            return [
              { pos: p.pos, name: `${p.name} ${fmtCond(p.condition)}` },
              fmtAvg(d.h, d.ab), d.hr, d.rbi, d.h, d.ab, d.bb, d.so,
            ];
          });
          buildTable($(batId), ['選手/調子', '打率', '本塁打', '打点', '安打', '打数', '四球', '三振'], batRows);

          const pitIds = st.pitcherOrder[team].length ? st.pitcherOrder[team] : [tm.pitcher];
          const pitRows = pitIds.map((pid) => {
            const p = ro.players[pid];
            const d = st.pitchers[pid] || { outs: 0, pitches: 0, h: 0, bb: 0, so: 0, r: 0 };
            return [
              { pos: 'P', name: `${p.name} ${fmtCond(p.condition)}` },
              fmtEra(d.r, d.outs),
              fmtK9(d.so, d.outs),
              fmtIp(d.outs),
              d.pitches, d.h, d.so, d.bb, d.r,
            ];
          });
          buildTable($(pitId), ['投手/調子', '防御率', '奪三振率', '回', '球数', '被安', '奪三', '与四', '失点'], pitRows);

          const seen = new Set();
          const allIds = [...tm.lineup, ...(tm.bench || []), ...(tm.rotation || []), ...(tm.bullpen || [])].filter((id) => {
            if (seen.has(id)) return false;
            seen.add(id);
            return true;
          });
          const defRows = allIds.map((pid) => {
            const p = ro.players[pid];
            const mainFrag = p.role === 'pitcher'
              ? createStatFrag([
                  { label: '威', val: p.stats.stuff },
                  { label: '制', val: p.stats.control },
                  { label: '回', val: p.stats.spin ?? 50 },
                ])
              : createStatFrag([
                  { label: 'ミ', val: p.stats.contact },
                  { label: '長', val: p.stats.power },
                  { label: '速', val: p.stats.exitVelo ?? 50 },
                ]);
            const subFrag = p.role === 'pitcher'
              ? createStatFrag([
                  { label: 'ピ', val: p.stats.pinch ?? 50 },
                  ...getTopArsenalItems(p.pitches),
                ])
              : createStatFrag([
                  { label: 'チャ', val: p.stats.chance ?? 50 },
                  { label: '圧', val: p.stats.pressure ?? 50 },
                  { label: 'バ', val: p.stats.bunt ?? 50 },
                ]);
            return [
              { pos: p.pos, name: `${p.name}(${p.age})` },
              `${p.rank || 'B'}/${p.roleDetail || '-'}`,
              fmtCond(p.condition),
              mainFrag,
              subFrag,
              fmtTraits(p.traits),
            ];
          });
          buildTable($(defId), ['位置/選手', '格/枠', '調子', '主要能力', '詳細/持ち球', '特殊能力'], defRows);
        }

        const draftTbl = $('draftTbl');
        const pool = window.BMK.DRAFT_POOL || [];
        if (draftTbl && !draftTbl.childNodes.length && pool.length) {
          const rankOrder = { S: 0, A: 1, B: 2, C: 3, D: 4 };
          const sorted = pool.slice().sort((a, b) => (rankOrder[a.rank] ?? 9) - (rankOrder[b.rank] ?? 9)).slice(0, 50);
          const rows = sorted.map((p) => {
            const mainFrag = p.role === 'pitcher'
              ? createStatFrag([
                  { label: '威', val: p.stats.stuff },
                  { label: '制', val: p.stats.control },
                  { label: 'ス', val: p.stats.stamina },
                ])
              : createStatFrag([
                  { label: 'ミ', val: p.stats.contact },
                  { label: '長', val: p.stats.power },
                  { label: '走', val: p.stats.speed },
                ]);
            return [
              { pos: p.pos, name: `${p.name}(${p.age})` },
              p.rank,
              p.role === 'pitcher' ? '投手' : '野手',
              mainFrag,
              fmtTraits(p.traits),
              p.bio || '-',
            ];
          });
          buildTable(draftTbl, ['位置/候補名', '格', '区分', '主要能力', '特殊能力', '寸評'], rows);
        }
      };

      // フィールド上の選手プレート（サブ表示もランク＋色分け対応）
      const createFieldPlayerNode = (x, y, color, role, badgeText, subSpec, pose = 'idle', isHot = false, opts = {}) => {
        const g = document.createElementNS(ns, 'g');
        g.setAttribute('transform', `translate(${x.toFixed(1)}, ${y.toFixed(1)})`);

        if (isHot) {
          const aura = document.createElementNS(ns, 'ellipse');
          aura.setAttribute('cx', '0'); aura.setAttribute('cy', '2');
          aura.setAttribute('rx', '13'); aura.setAttribute('ry', '5.5');
          aura.setAttribute('fill', 'none');
          aura.setAttribute('stroke', '#facc15');
          aura.setAttribute('stroke-width', '1.4');
          aura.setAttribute('opacity', '0.7');
          g.appendChild(aura);
        }

        const sh = document.createElementNS(ns, 'ellipse');
        sh.setAttribute('cx', '0'); sh.setAttribute('cy', '2');
        sh.setAttribute('rx', '9.5'); sh.setAttribute('ry', '3.8');
        sh.setAttribute('fill', 'rgba(0,0,0,0.42)');
        g.appendChild(sh);

        const iconSlot = document.createElementNS(ns, 'g');
        const setSprite = (nextRole, nextPose, nextOpts = opts) => {
          iconSlot.replaceChildren();
          const icon = k.assets.makePixelSvg(color, nextRole, nextPose, nextOpts);
          icon.setAttribute('x', '-12');
          icon.setAttribute('y', '-22');
          icon.setAttribute('width', '24');
          icon.setAttribute('height', '24');
          iconSlot.appendChild(icon);
        };
        setSprite(role, pose, opts);
        g.appendChild(iconSlot);
        g._setSprite = setSprite;

        const hasSub = Boolean(subSpec && subSpec.text);
        const plateW = Math.max(68, badgeText.length * 11.4 + 14);
        const plate = document.createElementNS(ns, 'rect');
        plate.setAttribute('x', (-plateW / 2).toFixed(1));
        plate.setAttribute('y', '4');
        plate.setAttribute('width', plateW.toFixed(1));
        plate.setAttribute('height', hasSub ? '30' : '20');
        plate.setAttribute('rx', '4');
        plate.setAttribute('fill', 'rgba(15, 23, 42, 0.88)');
        plate.setAttribute('stroke', isHot ? 'rgba(250,204,21,0.6)' : 'rgba(255,255,255,0.26)');
        plate.setAttribute('stroke-width', '0.8');
        g.appendChild(plate);

        const txt = document.createElementNS(ns, 'text');
        txt.setAttribute('x', '0');
        txt.setAttribute('y', '18');
        txt.setAttribute('text-anchor', 'middle');
        txt.setAttribute('fill', '#f8fafc');
        txt.setAttribute('font-size', '14');
        txt.setAttribute('font-weight', '700');
        txt.textContent = badgeText;
        g.appendChild(txt);

        if (hasSub) {
          const sub = document.createElementNS(ns, 'text');
          sub.setAttribute('x', '0');
          sub.setAttribute('y', '30');
          sub.setAttribute('text-anchor', 'middle');
          sub.setAttribute('fill', subSpec.color || '#fbbf24');
          sub.setAttribute('font-size', '10');
          sub.setAttribute('font-weight', '800');
          sub.setAttribute('font-family', 'ui-monospace, monospace');
          sub.textContent = subSpec.text;
          g.appendChild(sub);
        }
        return g;
      };

      const renderFieldActors = (overrideState = null) => {
        const ro = k.get('roster');
        const off = overrideState ? overrideState.off : (r.half === 'top' ? 'away' : 'home');
        const def = off === 'away' ? 'home' : 'away';
        const offColor = ro.teams[off].color;
        const defColor = ro.teams[def].color;

        const fieldersLayer = $('fieldersLayer');
        fieldersLayer.replaceChildren();
        const fielders = getFieldersMap(k, def);
        const fielderNodes = {};
        for (const pos of FIELD_POSITIONS) {
          const p = fielders[pos];
          const coord = POS_COORDS[pos];
          if (!p || !coord) continue;
          const totalDef = calcDefenseRating(p, pos);
          const defG = toGrade(totalDef);
          const role = pos === 'P' ? 'pitcher' : (pos === 'C' ? 'catcher' : 'fielder');
          const node = createFieldPlayerNode(
            coord.x,
            coord.y,
            defColor,
            role,
            `${POS_LABEL[pos]} ${p.name}`,
            { text: `守${defG} ${fmtCond(p.condition)}`, color: GRADE_COLOR[defG] },
            'idle',
            p.condition === 2
          );
          fieldersLayer.appendChild(node);
          fielderNodes[pos] = { el: node, x: coord.x, y: coord.y, player: p, role };
        }

        const runnersLayer = $('runnersLayer');
        runnersLayer.replaceChildren();
        const basesSrc = overrideState ? overrideState.bases : r.bases;
        for (let i = 0; i < 3; i++) {
          const runObj = basesSrc[i];
          if (!runObj) continue;
          const p = ro.players[runObj.id];
          const bc = BASE_COORDS[i];
          const spdG = p ? toGrade(p.stats.speed) : '';
          const node = createFieldPlayerNode(
            bc.x,
            bc.y,
            offColor,
            'runner',
            `${i + 1}走 ${runObj.name}`,
            p ? { text: `走${spdG}`, color: GRADE_COLOR[spdG] } : null,
            'run2',
            p?.condition === 2
          );
          runnersLayer.appendChild(node);
        }

        const batterLayer = $('batterLayer');
        batterLayer.replaceChildren();
        const drawBatter = (b, swingPose) => {
          const isLeft = b.bats === 'L';
          const bx = isLeft ? 324 : 276;
          const spdG = toGrade(b.stats.speed);
          return createFieldPlayerNode(
            bx, 362, offColor, 'batter',
            b.name,
            { text: `走${spdG} ${fmtCond(b.condition)}`, color: GRADE_COLOR[spdG] },
            swingPose ? 'swing' : 'idle',
            b.condition === 2,
            { flip: isLeft }
          );
        };

        if (overrideState && overrideState.batter) {
          batterLayer.appendChild(drawBatter(overrideState.batter, Boolean(overrideState.swingPose)));
        } else if (!r.over) {
          const m = matchup(k);
          batterLayer.appendChild(drawBatter(m.batter, false));
        }
        return { fielderNodes, offColor, defColor };
      };

      const renderSideCard = (prefix, role, player, teamObj, orderLabel, st) => {
        const badgeEl = $(`${prefix}TeamBadge`);
        const lblEl = $(`${prefix}RoleLbl`);
        const kEl = $(`${prefix}PitcherK`);
        const nameEl = $(`${prefix}ActorName`);
        const statsEl = $(`${prefix}ActorStats`);
        const spriteEl = $(`${prefix}Sprite`);
        if (!nameEl) return;

        if (badgeEl) badgeEl.textContent = `${orderLabel} ${teamObj.name}`;

        if (role === 'pitcher') {
          const pStat = st.pitchers[player.id] || { outs: 0, pitches: 0, so: 0, r: 0 };
          if (lblEl) { lblEl.textContent = '投手'; lblEl.className = 'lbl pit'; }
          if (kEl) {
            kEl.textContent = `K ${pStat.so}`;
            kEl.style.display = 'block';
          }
          nameEl.textContent = `${player.name} ${fmtCond(player.condition)}`;
          if (statsEl) statsEl.textContent = `防御率 ${fmtEra(pStat.r, pStat.outs)}`;
        } else {
          const bStat = st.batters[player.id] || { ab: 0, h: 0, hr: 0, rbi: 0 };
          if (lblEl) { lblEl.textContent = '打者'; lblEl.className = 'lbl bat'; }
          if (kEl) {
            kEl.textContent = '';
            kEl.style.display = 'none';
          }
          nameEl.textContent = `${player.name} ${fmtCond(player.condition)}`;
          if (statsEl) statsEl.textContent = `打率 ${fmtAvg(bStat.h, bStat.ab)} / ${bStat.hr}本`;
        }
        k.assets.renderActor(spriteEl, player, teamObj.color);
      };

      const renderCurrentMatchupCards = () => {
        const ro = k.get('roster');
        const st = k.get('stats');
        const m = matchup(k);
        if (r.half === 'top') {
          renderSideCard('away', 'batter', m.batter, ro.teams.away, '先攻', st);
          renderSideCard('home', 'pitcher', m.pitcher, ro.teams.home, '後攻', st);
        } else {
          renderSideCard('away', 'pitcher', m.pitcher, ro.teams.away, '先攻', st);
          renderSideCard('home', 'batter', m.batter, ro.teams.home, '後攻', st);
        }
      };

      const playChangeCurtain = () => {
        clearChangeCurtain();
        window.BMK.uiBusy = true;

        const ro = k.get('roster');
        const nextOff = r.half === 'top' ? ro.teams.away.name : ro.teams.home.name;
        const inningTxt = `${r.inning}回${r.half === 'top' ? '表' : '裏'}`;

        const subEl = $('changeSub');
        if (subEl) subEl.textContent = `${inningTxt}　${nextOff}の攻撃`;
        if (changeOverlay) changeOverlay.style.opacity = '1';

        const banner = $('playBanner');
        if (banner) {
          banner.textContent = `チェンジ！ → ${inningTxt}`;
          banner.className = 'play-banner out';
        }

        changeTimer1 = setTimeout(() => {
          renderFieldActors(null);
          renderCurrentMatchupCards();
          renderLiveRoster();
          $('inningBadge').textContent = inningTxt;
          setLamps(lampsB, 0);
          setLamps(lampsS, 0);
          setLamps(lampsO, 0);
        }, 680);

        changeTimer2 = setTimeout(() => {
          if (changeOverlay) changeOverlay.style.opacity = '0';
          window.BMK.uiBusy = false;
          changeTimer1 = null;
          changeTimer2 = null;
        }, 1400);
      };

      const spawnBurstFx = (x, y, color, radius = 26, count = 8) => {
        const layer = $('actionFxLayer');
        if (!layer) return;
        const g = document.createElementNS(ns, 'g');
        const ring = document.createElementNS(ns, 'circle');
        ring.setAttribute('cx', x.toFixed(1));
        ring.setAttribute('cy', y.toFixed(1));
        ring.setAttribute('r', '3');
        ring.setAttribute('fill', 'none');
        ring.setAttribute('stroke', color);
        ring.setAttribute('stroke-width', '2.4');
        g.appendChild(ring);

        const sparks = [];
        for (let i = 0; i < count; i++) {
          const ang = (Math.PI * 2 * i) / count;
          const sp = document.createElementNS(ns, 'circle');
          sp.setAttribute('cx', x.toFixed(1));
          sp.setAttribute('cy', y.toFixed(1));
          sp.setAttribute('r', '2.2');
          sp.setAttribute('fill', color);
          g.appendChild(sp);
          sparks.push({ el: sp, vx: Math.cos(ang) * radius, vy: Math.sin(ang) * radius });
        }
        layer.appendChild(g);

        const t0 = performance.now();
        const dur = 420;
        const anim = (now) => {
          const p = Math.min(1, (now - t0) / dur);
          const ease = 1 - Math.pow(1 - p, 3);
          const op = (1 - p).toFixed(2);
          ring.setAttribute('r', (3 + ease * radius).toFixed(1));
          ring.setAttribute('opacity', op);
          for (const s of sparks) {
            s.el.setAttribute('cx', (x + s.vx * ease).toFixed(1));
            s.el.setAttribute('cy', (y + s.vy * ease).toFixed(1));
            s.el.setAttribute('opacity', op);
          }
          if (p < 1) requestAnimationFrame(anim);
          else g.remove();
        };
        requestAnimationFrame(anim);
      };

      const spawnDustFx = (x, y, isFast = false) => {
        const layer = $('actionFxLayer');
        if (!layer) return;
        const c = document.createElementNS(ns, 'circle');
        c.setAttribute('cx', x.toFixed(1));
        c.setAttribute('cy', (y + 3).toFixed(1));
        c.setAttribute('r', isFast ? '3.5' : '2.8');
        c.setAttribute('fill', isFast ? '#fde047' : '#d6b382');
        c.setAttribute('opacity', '0.75');
        layer.appendChild(c);

        const t0 = performance.now();
        const anim = (now) => {
          const p = Math.min(1, (now - t0) / 340);
          c.setAttribute('r', (3 + p * 6).toFixed(1));
          c.setAttribute('opacity', ((1 - p) * 0.65).toFixed(2));
          if (p < 1) requestAnimationFrame(anim);
          else c.remove();
        };
        requestAnimationFrame(anim);
      };

      const spawnStrikeoutFx = () => {
        const layer = $('actionFxLayer');
        if (!layer) return;
        const txt = document.createElementNS(ns, 'text');
        txt.setAttribute('x', '300');
        txt.setAttribute('y', '345');
        txt.setAttribute('text-anchor', 'middle');
        txt.setAttribute('fill', '#f87171');
        txt.setAttribute('stroke', '#450a0a');
        txt.setAttribute('stroke-width', '3');
        txt.setAttribute('paint-order', 'stroke');
        txt.setAttribute('font-size', '26');
        txt.setAttribute('font-weight', '900');
        txt.textContent = 'K!!';
        layer.appendChild(txt);

        const t0 = performance.now();
        const anim = (now) => {
          const p = Math.min(1, (now - t0) / 680);
          txt.setAttribute('y', (345 - p * 26).toFixed(1));
          txt.setAttribute('opacity', (1 - Math.max(0, (p - 0.5) * 2)).toFixed(2));
          if (p < 1) requestAnimationFrame(anim);
          else txt.remove();
        };
        requestAnimationFrame(anim);
      };

      const sampleBasePath = (startBase, endBase, t, style = 'normal') => {
        const steps = endBase - startBase;
        if (steps <= 0) return BASE_PATH[startBase];
        const scaled = Math.min(steps, Math.max(0, t * steps));
        const seg = Math.min(steps - 1, Math.floor(scaled));
        const localT = scaled - seg;
        const p0 = BASE_PATH[startBase + seg];
        const p1 = BASE_PATH[startBase + seg + 1];
        const freq = style === 'fast' ? 8 : (style === 'slow' ? 3.5 : 5.5);
        const amp = style === 'fast' ? 5.5 : (style === 'slow' ? 2.5 : 4.2);
        const bob = Math.abs(Math.sin(t * steps * Math.PI * freq)) * amp;
        return {
          x: p0.x + (p1.x - p0.x) * localT,
          y: p0.y + (p1.y - p0.y) * localT - bob,
        };
      };

      const buildRunnerAnimations = (snap, result) => {
        if (!snap || !result) return [];
        const ro = k.get('roster');
        const anims = [];
        const b = snap.batter;
        const bases = snap.bases;

        const getStyle = (player) => {
          if (!player) return 'normal';
          if (hasTrait(player, 'speedster') || (player.stats?.speed ?? 50) >= 78) return 'fast';
          if (hasTrait(player, 'sluggish') || (player.stats?.speed ?? 50) <= 38) return 'slow';
          return 'normal';
        };

        const addRunner = (player, name, from, to) => {
          if (to > from) anims.push({ name, from, to, style: getStyle(player), isHot: player?.condition === 2 });
        };

        if (result === 'homer') {
          if (bases[2]) addRunner(ro.players[bases[2].id], bases[2].name, 3, 4);
          if (bases[1]) addRunner(ro.players[bases[1].id], bases[1].name, 2, 4);
          if (bases[0]) addRunner(ro.players[bases[0].id], bases[0].name, 1, 4);
          addRunner(b, b.name, 0, 4);
        } else if (result === 'triple') {
          if (bases[2]) addRunner(ro.players[bases[2].id], bases[2].name, 3, 4);
          if (bases[1]) addRunner(ro.players[bases[1].id], bases[1].name, 2, 4);
          if (bases[0]) addRunner(ro.players[bases[0].id], bases[0].name, 1, 4);
          addRunner(b, b.name, 0, 3);
        } else if (result === 'double') {
          if (bases[2]) addRunner(ro.players[bases[2].id], bases[2].name, 3, 4);
          if (bases[1]) addRunner(ro.players[bases[1].id], bases[1].name, 2, 4);
          if (bases[0]) addRunner(ro.players[bases[0].id], bases[0].name, 1, 3);
          addRunner(b, b.name, 0, 2);
        } else if (result === 'single') {
          if (bases[2]) addRunner(ro.players[bases[2].id], bases[2].name, 3, 4);
          if (bases[1]) addRunner(ro.players[bases[1].id], bases[1].name, 2, 4);
          if (bases[0]) addRunner(ro.players[bases[0].id], bases[0].name, 1, 2);
          addRunner(b, b.name, 0, 1);
        } else if (result === 'walk') {
          if (bases[0] && bases[1] && bases[2]) addRunner(ro.players[bases[2].id], bases[2].name, 3, 4);
          if (bases[0] && bases[1]) addRunner(ro.players[bases[1].id], bases[1].name, 2, 3);
          if (bases[0]) addRunner(ro.players[bases[0].id], bases[0].name, 1, 2);
          addRunner(b, b.name, 0, 1);
        } else if (result === 'sacfly') {
          if (bases[2]) addRunner(ro.players[bases[2].id], bases[2].name, 3, 4);
          addRunner(b, b.name, 0, 1);
        } else if (result === 'groundout' || result === 'doubleplay') {
          if (bases[0]) addRunner(ro.players[bases[0].id], bases[0].name, 1, 2);
          addRunner(b, b.name, 0, 1);
        }
        return anims;
      };

      const clearHrFx = () => {
        if (hrFxRaf) cancelAnimationFrame(hrFxRaf);
        hrFxRaf = null;
        const fxLayer = $('hrFxLayer');
        if (fxLayer) fxLayer.replaceChildren();
        const stand = $('standArc');
        if (stand) stand.setAttribute('fill', '#1e2b38');
        for (const c of crowdDots) c.el.setAttribute('y', c.y.toFixed(1));
        const stage = $('stadiumStage');
        if (stage) stage.classList.remove('hr-shake');
      };

      const triggerHomeRunFx = (hx) => {
        clearHrFx();
        const fxLayer = $('hrFxLayer');
        const stand = $('standArc');
        const stage = $('stadiumStage');
        if (!fxLayer) return;

        if (stage) {
          stage.classList.remove('hr-shake');
          void stage.offsetWidth;
          stage.classList.add('hr-shake');
        }

        const cxMain = Math.max(120, Math.min(480, hx || 300));
        const bursts = [
          { cx: cxMain, cy: 36, delay: 0, color: '#fde047' },
          { cx: Math.max(70, cxMain - 95), cy: 44, delay: 120, color: '#38bdf8' },
          { cx: Math.min(530, cxMain + 95), cy: 44, delay: 200, color: '#f472b6' },
        ];

        const particles = [];
        for (const b of bursts) {
          const ring = document.createElementNS(ns, 'circle');
          ring.setAttribute('cx', b.cx.toFixed(1));
          ring.setAttribute('cy', b.cy.toFixed(1));
          ring.setAttribute('r', '2');
          ring.setAttribute('fill', 'none');
          ring.setAttribute('stroke', b.color);
          ring.setAttribute('stroke-width', '2.6');
          fxLayer.appendChild(ring);
          particles.push({ kind: 'ring', el: ring, ...b });

          for (let i = 0; i < 14; i++) {
            const ang = (Math.PI * 2 * i) / 14;
            const spd = 20 + (i % 3) * 12;
            const spark = document.createElementNS(ns, 'circle');
            spark.setAttribute('cx', b.cx.toFixed(1));
            spark.setAttribute('cy', b.cy.toFixed(1));
            spark.setAttribute('r', '2.8');
            spark.setAttribute('fill', i % 2 === 0 ? b.color : '#ffffff');
            fxLayer.appendChild(spark);
            particles.push({ kind: 'spark', el: spark, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, ...b });
          }
        }

        const bannerTxt = document.createElementNS(ns, 'text');
        bannerTxt.setAttribute('x', '300');
        bannerTxt.setAttribute('y', '42');
        bannerTxt.setAttribute('text-anchor', 'middle');
        bannerTxt.setAttribute('fill', '#fde047');
        bannerTxt.setAttribute('stroke', '#78350f');
        bannerTxt.setAttribute('stroke-width', '4');
        bannerTxt.setAttribute('paint-order', 'stroke');
        bannerTxt.setAttribute('font-size', '30');
        bannerTxt.setAttribute('font-weight', '900');
        bannerTxt.setAttribute('letter-spacing', '2');
        bannerTxt.textContent = 'HOME RUN!!';
        fxLayer.appendChild(bannerTxt);

        const t0 = performance.now();
        const totalMs = 1550;

        const tick = (now) => {
          const elapsed = now - t0;
          const p = Math.min(1, elapsed / totalMs);

          if (stand) {
            const flash = Math.sin(elapsed * 0.025) > 0;
            stand.setAttribute('fill', p < 0.85 ? (flash ? '#473619' : '#2e3f52') : '#1e2b38');
          }
          for (const c of crowdDots) {
            const jump = p < 0.9 ? Math.abs(Math.sin(elapsed * 0.018 + c.phase)) * 7 : 0;
            c.el.setAttribute('y', (c.y - jump).toFixed(1));
          }

          for (const pt of particles) {
            const local = (elapsed - pt.delay) / 850;
            if (local <= 0 || local >= 1) {
              pt.el.setAttribute('opacity', '0');
              continue;
            }
            const ease = 1 - Math.pow(1 - local, 3);
            const alpha = (1 - local).toFixed(2);
            pt.el.setAttribute('opacity', alpha);
            if (pt.kind === 'ring') {
              pt.el.setAttribute('r', (4 + ease * 38).toFixed(1));
            } else {
              const px = pt.cx + pt.vx * ease;
              const py = pt.cy + pt.vy * ease + local * local * 14;
              pt.el.setAttribute('cx', px.toFixed(1));
              pt.el.setAttribute('cy', py.toFixed(1));
            }
          }

          const scale = p < 0.2 ? (0.65 + (p / 0.2) * 0.45) : 1.1;
          const txtAlpha = p > 0.78 ? Math.max(0, 1 - (p - 0.78) / 0.22) : 1;
          bannerTxt.setAttribute('opacity', txtAlpha.toFixed(2));
          bannerTxt.setAttribute('transform', `translate(300, 42) scale(${scale.toFixed(2)}) translate(-300, -42)`);

          if (p < 1) {
            hrFxRaf = requestAnimationFrame(tick);
          } else {
            clearHrFx();
          }
        };
        hrFxRaf = requestAnimationFrame(tick);
      };

      const playSequence = (pitchInfo, battedInfo, atBatInfo, snap, isChangeAfter = false) => {
        if (animRaf) cancelAnimationFrame(animRaf);
        clearHrFx();
        clearChangeCurtain();

        const pitchTrail = $('pitchTrail');
        const ballTrail = $('ballTrail');
        const throwTrail = $('throwTrail');
        const ball = $('ballActor');
        const ballAura = $('ballAura');
        const shadow = $('ballShadow');

        pitchTrail.setAttribute('opacity', '0');
        ballTrail.setAttribute('opacity', '0');
        throwTrail.setAttribute('opacity', '0');
        ball.setAttribute('opacity', '1');
        shadow.setAttribute('opacity', '1');

        const dx = pitchInfo.curveDx || 0;
        const dy = pitchInfo.dropDy || 0;
        const pStart = { x: 300, y: 274 };
        const pEnd = { x: 300 + dx, y: 360 + dy * 0.18 };
        const c1 = { x: 300, y: 318 };
        const c2 = { x: 300 + dx * 0.12, y: 348 + dy * 0.08 };

        const spd = pitchInfo.speedKmh || 148;
        const isFirePitch = spd >= 155 || (snap?.pitcher && hasTrait(snap.pitcher, 'fireballer'));
        const pitchColor = isFirePitch && pitchInfo.pitchType === 'ストレート'
          ? '#fb923c'
          : (PITCH_COLORS[pitchInfo.pitchType] || '#38bdf8');
        pitchTrail.setAttribute('stroke', pitchColor);
        if (ballAura) ballAura.setAttribute('opacity', isFirePitch ? '0.9' : '0');

        const pitchMs = Math.round(Math.max(300, Math.min(580, 620 - (spd - 95) * 4.1)));

        const hasHit = Boolean(battedInfo && typeof battedInfo.tx === 'number');
        const isHomer = battedInfo?.trajectory === 'homer';
        const isOut = battedInfo && ['groundout', 'flyout', 'doubleplay', 'sacfly'].includes(battedInfo.result);
        const isWalk = atBatInfo?.result === 'walk';
        const isStrikeout = atBatInfo?.result === 'strikeout';

        const hitMs = hasHit ? (isHomer ? 1050 : (battedInfo.trajectory === 'grounder' ? 700 : 880)) : (isWalk ? 650 : 0);
        const throwMs = (hasHit && !isHomer) ? 520 : 0;
        const totalMs = pitchMs + hitMs + throwMs;

        if (isChangeAfter) window.BMK.uiBusy = true;

        const { fielderNodes, offColor } = renderFieldActors(snap ? { ...snap, swingPose: false } : null);
        const pitcherNode = fielderNodes.P || null;
        const runnerAnims = buildRunnerAnimations(snap, atBatInfo?.result);

        const runnerActors = [];
        const runnersLayer = $('runnersLayer');

        const chasePos = battedInfo?.zone && fielderNodes[battedInfo.zone] ? battedInfo.zone : null;
        const chaseNode = chasePos ? fielderNodes[chasePos] : null;
        let chaseTarget = null;
        if (chaseNode && hasHit) {
          if (isHomer) {
            chaseTarget = {
              x: chaseNode.x + (battedInfo.tx - chaseNode.x) * 0.45,
              y: Math.max(76, chaseNode.y - 34),
            };
          } else {
            chaseTarget = { x: battedInfo.tx, y: battedInfo.ty };
          }
        }

        const throwTarget = battedInfo?.result === 'groundout'
          ? { x: 406, y: 280 }
          : (battedInfo?.result === 'doubleplay'
            ? { x: 300, y: 196 }
            : (hasHit && !isOut ? { x: 300, y: 204 } : null));

        let pitcherThrew = false;
        let swingTriggered = false;
        let catchTriggered = false;
        let hrTriggered = false;
        let kTriggered = false;
        let lastDustMs = 0;
        const t0 = performance.now();

        const cubic = (p0, p1, p2, p3, t) => {
          const u = 1 - t;
          return {
            x: u*u*u*p0.x + 3*u*u*t*p1.x + 3*u*t*t*p2.x + t*t*t*p3.x,
            y: u*u*u*p0.y + 3*u*u*t*p1.y + 3*u*t*t*p2.y + t*t*t*p3.y,
          };
        };

        const spawnRunningActors = () => {
          if (!runnerAnims.length) return;
          runnersLayer.replaceChildren();
          if (hasHit || isWalk) $('batterLayer').replaceChildren();
          for (const ra of runnerAnims) {
            const p0 = BASE_PATH[ra.from];
            const node = createFieldPlayerNode(p0.x, p0.y, offColor, 'runner', ra.name, null, 'run1', ra.isHot);
            runnersLayer.appendChild(node);
            runnerActors.push({ ...ra, el: node, frame: 'run1' });
          }
        };

        const step = (now) => {
          const elapsed = now - t0;

          if (elapsed <= pitchMs) {
            const pt = Math.min(1, elapsed / pitchMs);
            const cur = cubic(pStart, c1, c2, pEnd, pt);

            if (pitcherNode) {
              if (!pitcherThrew && pt >= 0.15) {
                pitcherThrew = true;
                if (pitcherNode.el._setSprite) pitcherNode.el._setSprite('pitcher', 'throw');
              }
              const stepY = Math.sin(Math.min(1, pt * 2.2) * Math.PI) * 5;
              pitcherNode.el.setAttribute('transform', `translate(${pitcherNode.x.toFixed(1)}, ${(pitcherNode.y + stepY).toFixed(1)})`);
            }

            const segs = 14;
            let dStr = `M ${pStart.x.toFixed(1)} ${pStart.y.toFixed(1)}`;
            for (let i = 1; i <= segs; i++) {
              const sp = cubic(pStart, c1, c2, pEnd, (pt * i) / segs);
              dStr += ` L ${sp.x.toFixed(1)} ${sp.y.toFixed(1)}`;
            }
            pitchTrail.setAttribute('d', dStr);
            pitchTrail.setAttribute('opacity', '0.9');

            const lateDrop = pt > 0.7 ? ((pt - 0.7) / 0.3) * dy * 0.25 : 0;
            const dropLift = Math.max(1, (1 - pt) * 5 - lateDrop);
            ball.setAttribute('transform', `translate(${cur.x.toFixed(1)}, ${(cur.y - dropLift).toFixed(1)})`);
            shadow.setAttribute('cx', cur.x.toFixed(1));
            shadow.setAttribute('cy', (cur.y + 4).toFixed(1));
          } else if (hasHit || isWalk) {
            if (!swingTriggered) {
              swingTriggered = true;
              if (ballAura) ballAura.setAttribute('opacity', '0');
              if (snap && hasHit) {
                const bLayer = $('batterLayer');
                bLayer.replaceChildren();
                const b = snap.batter;
                const isLeft = b.bats === 'L';
                const spdG = toGrade(b.stats.speed);
                bLayer.appendChild(createFieldPlayerNode(
                  isLeft ? 324 : 276, 362, offColor, 'batter', b.name,
                  { text: `走${spdG}`, color: GRADE_COLOR[spdG] },
                  'swing', b.condition === 2, { flip: isLeft }
                ));
                spawnBurstFx(300, 358, isHomer ? '#fde047' : '#ffffff', isHomer ? 42 : 22, isHomer ? 12 : 7);
              }
              spawnRunningActors();
              if (hasHit) {
                const ctrlX = (300 + battedInfo.tx) / 2;
                const arcLift = battedInfo.trajectory === 'grounder' ? 0 : (isHomer ? 130 : 62);
                const ctrlY = Math.min(360, battedInfo.ty) - arcLift;
                ballTrail.setAttribute('d', `M 300 360 Q ${ctrlX.toFixed(1)} ${ctrlY.toFixed(1)} ${battedInfo.tx.toFixed(1)} ${battedInfo.ty.toFixed(1)}`);
                ballTrail.setAttribute('stroke', isHomer ? '#fde047' : (isOut ? '#fca5a5' : '#38bdf8'));
              }
            }

            const fadeP = Math.max(0, 1 - (elapsed - pitchMs) / 260);
            pitchTrail.setAttribute('opacity', fadeP.toFixed(2));

            const postElapsed = elapsed - pitchMs;
            const runT = Math.min(1, postElapsed / Math.max(1, hitMs + throwMs * 0.85));

            const emitDust = (now - lastDustMs) > 130 && runT < 0.95;
            if (emitDust) lastDustMs = now;
            for (const ra of runnerActors) {
              const pos = sampleBasePath(ra.from, ra.to, runT, ra.style);
              ra.el.setAttribute('transform', `translate(${pos.x.toFixed(1)}, ${pos.y.toFixed(1)})`);
              const stepInterval = ra.style === 'fast' ? 95 : (ra.style === 'slow' ? 175 : 130);
              const nextFrame = Math.floor(postElapsed / stepInterval) % 2 === 0 ? 'run1' : 'run2';
              if (nextFrame !== ra.frame && ra.el._setSprite) {
                ra.frame = nextFrame;
                ra.el._setSprite('runner', nextFrame);
              }
              if (emitDust) spawnDustFx(pos.x, pos.y, ra.style === 'fast');
            }

            if (hasHit && postElapsed <= hitMs) {
              const ht = Math.min(1, postElapsed / hitMs);
              const inv = 1 - ht;
              const ctrlX = (300 + battedInfo.tx) / 2;
              const arcLift = battedInfo.trajectory === 'grounder' ? 0 : (isHomer ? 130 : 62);
              const ctrlY = Math.min(360, battedInfo.ty) - arcLift;

              const bx = inv*inv*300 + 2*inv*ht*ctrlX + ht*ht*battedInfo.tx;
              const by = inv*inv*360 + 2*inv*ht*ctrlY + ht*ht*battedInfo.ty;
              const groundY = 360 + (battedInfo.ty - 360) * ht;

              const ballScale = battedInfo.trajectory === 'grounder' ? 1 : (1 + Math.sin(ht * Math.PI) * (isHomer ? 0.65 : 0.35));
              ballTrail.setAttribute('opacity', Math.min(0.95, ht * 1.4).toFixed(2));
              ball.setAttribute('transform', `translate(${bx.toFixed(1)}, ${by.toFixed(1)}) scale(${ballScale.toFixed(2)})`);
              shadow.setAttribute('cx', bx.toFixed(1));
              shadow.setAttribute('cy', (groundY + 3).toFixed(1));

              if (chaseNode && chaseTarget) {
                const isGold = hasTrait(chaseNode.player, 'gold_glove');
                const isClumsy = hasTrait(chaseNode.player, 'error_prone');
                const ease = isGold ? (1 - Math.pow(1 - ht, 3)) : (1 - Math.pow(1 - ht, 2));
                const wobble = isClumsy ? Math.sin(ht * Math.PI * 10) * 3 : 0;
                const fx = chaseNode.x + (chaseTarget.x - chaseNode.x) * ease + wobble;
                const fy = chaseNode.y + (chaseTarget.y - chaseNode.y) * ease - Math.abs(Math.sin(ht * Math.PI * 6)) * 3.8;
                chaseNode.el.setAttribute('transform', `translate(${fx.toFixed(1)}, ${fy.toFixed(1)})`);
              }

              if (isHomer && ht >= 0.92 && !hrTriggered) {
                hrTriggered = true;
                triggerHomeRunFx(battedInfo.tx);
              }
            } else if (hasHit && throwMs > 0) {
              if (!catchTriggered) {
                catchTriggered = true;
                if (chaseNode && chaseNode.role === 'fielder' && chaseNode.el._setSprite) {
                  chaseNode.el._setSprite('fielder', 'catch');
                }
                const isGold = chaseNode && hasTrait(chaseNode.player, 'gold_glove');
                spawnBurstFx(battedInfo.tx, battedInfo.ty, isGold ? '#facc15' : '#7dd3fc', isGold ? 26 : 16, isGold ? 8 : 5);
              }
              const tt = Math.min(1, (postElapsed - hitMs) / throwMs);
              if (throwTarget) {
                const sx = battedInfo.tx, sy = battedInfo.ty;
                const ex = throwTarget.x, ey = throwTarget.y;
                const tx = sx + (ex - sx) * tt;
                const ty = sy + (ey - sy) * tt - Math.sin(tt * Math.PI) * 18;
                throwTrail.setAttribute('d', `M ${sx.toFixed(1)} ${sy.toFixed(1)} L ${tx.toFixed(1)} ${ty.toFixed(1)}`);
                throwTrail.setAttribute('opacity', '0.9');
                ball.setAttribute('transform', `translate(${tx.toFixed(1)}, ${ty.toFixed(1)})`);
                shadow.setAttribute('cx', tx.toFixed(1));
                shadow.setAttribute('cy', (sy + (ey - sy) * tt + 3).toFixed(1));
              }
            }
          }

          if (elapsed < totalMs) {
            animRaf = requestAnimationFrame(step);
          } else {
            animRaf = null;
            if (isStrikeout && !kTriggered) {
              kTriggered = true;
              spawnStrikeoutFx();
            }
            if (ballAura) ballAura.setAttribute('opacity', '0');
            throwTrail.setAttribute('opacity', '0');

            if (isChangeAfter) {
              setTimeout(() => {
                playChangeCurtain();
              }, isStrikeout ? 450 : 280);
            } else {
              renderFieldActors(null);
            }
          }
        };

        animRaf = requestAnimationFrame(step);
      };

      const render = () => {
        renderLineScore();
        renderMiniScore();
        renderTables();

        for (const btn of playBtns) btn.disabled = r.over;

        const bgSpec = k.assets.getImage('ground_top');
        const bgImg = $('fieldBgImg');
        if (bgSpec && bgSpec.src) {
          bgImg.src = bgSpec.src;
          bgImg.style.display = 'block';
        }

        const isChange = !r.over && (r.half !== prevHalf || r.inning !== prevInning);
        prevHalf = r.half;
        prevInning = r.inning;

        const banner = $('playBanner');
        banner.textContent = lastPlay.text;
        banner.className = 'play-banner' + (lastPlay.style ? ` ${lastPlay.style}` : '');

        const ptEl = $('pitchTypeLbl');
        const psEl = $('pitchSpeedVal');
        if (ptEl) ptEl.textContent = lastPitchHud.type;
        if (psEl) psEl.textContent = String(lastPitchHud.speed);

        $('speechSpeaker').textContent = k.dialogue.last.speaker;
        $('speechText').textContent = k.dialogue.last.text;

        if (pendingPitch) {
          const pInfo = pendingPitch;
          const bInfo = pendingBatted;
          const aInfo = pendingAtBat;
          const snap = prePlaySnap;
          pendingPitch = null;
          pendingBatted = null;
          pendingAtBat = null;
          prePlaySnap = null;

          if (!isChange) {
            if (r.over) {
              const ro = k.get('roster');
              const res = r.winner === 'draw' ? '引き分け' : (r.winner === 'home' ? `${ro.teams.home.name} 勝利` : `${ro.teams.away.name} 勝利`);
              $('inningBadge').textContent = `試合終了（${res}）`;
            } else {
              $('inningBadge').textContent = `${r.inning}回${r.half === 'top' ? '表' : '裏'}`;
            }
            setLamps(lampsB, r.over ? 0 : r.balls);
            setLamps(lampsS, r.over ? 0 : r.strikes);
            setLamps(lampsO, r.over ? 0 : r.outs);
            renderCurrentMatchupCards();
            renderLiveRoster();
          }

          playSequence(pInfo, bInfo, aInfo, snap, isChange);
        } else {
          clearChangeCurtain();
          if (r.over) {
            const ro = k.get('roster');
            const res = r.winner === 'draw' ? '引き分け' : (r.winner === 'home' ? `${ro.teams.home.name} 勝利` : `${ro.teams.away.name} 勝利`);
            $('inningBadge').textContent = `試合終了（${res}）`;
          } else {
            $('inningBadge').textContent = `${r.inning}回${r.half === 'top' ? '表' : '裏'}`;
          }
          setLamps(lampsB, r.over ? 0 : r.balls);
          setLamps(lampsS, r.over ? 0 : r.strikes);
          setLamps(lampsO, r.over ? 0 : r.outs);
          renderCurrentMatchupCards();
          renderLiveRoster();
          renderFieldActors(null);
        }
      };

      k.on('PITCH_RESULT', (ev) => {
        const off = r.half === 'top' ? 'away' : 'home';
        const m = matchup(k);
        prePlaySnap = {
          off,
          bases: r.bases.map((b) => (b ? { ...b } : null)),
          batter: m.batter,
          pitcher: m.pitcher,
        };
        pendingPitch = {
          kind: ev.kind,
          pitchType: ev.pitchType || 'ストレート',
          speedKmh: ev.speedKmh || 148,
          curveDx: ev.curveDx || 0,
          dropDy: ev.dropDy || 0,
        };
        lastPitchHud = {
          type: pendingPitch.pitchType,
          speed: pendingPitch.speedKmh,
        };
        lastPlay = {
          text: `${PITCH_LABEL[ev.kind] || ev.kind}`,
          style: '',
        };
      });

      k.on('BATTED', (ev) => {
        pendingBatted = {
          result: ev.result,
          zone: ev.zone,
          trajectory: ev.trajectory,
          tx: ev.tx,
          ty: ev.ty,
        };
      });

      k.on('AT_BAT_END', ({ batter, result, zone }) => {
        pendingAtBat = { batter, result, zone };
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
        if (animRaf) cancelAnimationFrame(animRaf);
        clearHrFx();
        clearChangeCurtain();
        prevHalf = r.half;
        prevInning = r.inning;
        lastPlay = { text: r.over ? '試合終了（復元）' : 'セーブデータ復元完了', style: '' };
        pendingPitch = null;
        pendingBatted = null;
        pendingAtBat = null;
        $('pitchTrail').setAttribute('opacity', '0');
        $('ballTrail').setAttribute('opacity', '0');
        $('throwTrail').setAttribute('opacity', '0');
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
