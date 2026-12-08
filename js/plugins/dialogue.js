(() => {
  'use strict';

  const { PERSONALITY_LABEL, getPlayer } = window.BMK;

  const dialogue = {
    name: 'dialogue',
    requires: ['roster'],
    init(k) {
      const TABLE = {
        hotblooded: {
          HALF_START: ['よっしゃあ！気合入れていくぞ！', '絶対に抑えてやる！'],
          homer: ['やったぜ！完璧な手応えだ！', 'これが俺のフルスイングだ！'],
          hit: ['よしっ！次につなぐぞ！'],
          strikeout: ['くそっ、次は絶対に打つ！'],
          PITCHER_CHANGED: ['ここからは俺に任せろ！'],
        },
        cool: {
          HALF_START: ['…淡々と投げるだけだ。', '冷静にいこう。'],
          homer: ['…捉えたな。', '狙い通りだ。'],
          hit: ['悪くない当たりだ。'],
          strikeout: ['…読みを外されたか。'],
          PITCHER_CHANGED: ['仕事は果たす。'],
        },
        crafty: {
          HALF_START: ['さて、どう料理してやろうか。', '打者の反応をよく見よう。'],
          homer: ['甘い球は見逃さないよ。'],
          hit: ['コースに逆らわず運べたね。'],
          strikeout: ['うーん、今の変化球はキレてたな。'],
          PITCHER_CHANGED: ['流れを断ち切るとしようか。'],
        },
        cheerful: {
          HALF_START: ['さあ、楽しくいこうぜ！', 'みんな声出していこう！'],
          homer: ['いえーい！最高の一発！'],
          hit: ['ナイスバッティング！'],
          strikeout: ['あちゃー、やられちゃった！'],
          PITCHER_CHANGED: ['元気よくいっきまーす！'],
        },
        stoic: {
          HALF_START: ['一球一球、集中するのみ。'],
          homer: ['日々の鍛錬の成果だ。'],
          hit: ['まだ満足はできない。'],
          strikeout: ['自分のスイングが鈍っていた…。'],
          PITCHER_CHANGED: ['全力で腕を振るだけだ。'],
        },
      };

      let counter = 0;
      const pickLine = (player, key) => {
        if (!player) return null;
        const custom = player.dialogueOverrides && player.dialogueOverrides[key];
        const pool = (Array.isArray(custom) && custom.length) ? custom : (TABLE[player.personality]?.[key] || null);
        if (!pool || !pool.length) return null;
        return pool[(counter++) % pool.length];
      };

      k.dialogue = { last: { speaker: '実況', text: 'プレイボール！' } };

      const speak = (player, key) => {
        const text = pickLine(player, key);
        if (!text) return;
        k.dialogue.last = { speaker: `${player.name}（${PERSONALITY_LABEL[player.personality]}）`, text };
        k.emit('DIALOGUE_SPOKEN', k.dialogue.last);
      };

      k.on('HALF_START', ({ pitcherId }) => speak(getPlayer(k, pitcherId), 'HALF_START'));
      k.on('PITCHER_CHANGED', ({ inId }) => speak(getPlayer(k, inId), 'PITCHER_CHANGED'));
      k.on('AT_BAT_END', ({ batterId, result }) => {
        const key = (result === 'single' || result === 'double' || result === 'triple') ? 'hit' : result;
        speak(getPlayer(k, batterId), key);
      });
    },
  };

  window.BMK.dialogue = dialogue;
})();
