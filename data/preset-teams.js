(() => {
  'use strict';

  const PRESET_TEAMS = {
    royal: {
      name: '王道バランス軍',
      color: '#1d4ed8',
      members: [
        {"name":"韋駄天翔","role":"batter","pos":"CF","age":24,"personality":"cheerful","growthType":"early","stats":{"contact":68,"power":42,"eye":60,"fielding":78,"arm":66,"speed":92},"dialogueOverrides":{"homer":["足だけじゃないぜ！","場外まで走ってくる！"],"hit":["出たらこっちのもんだ！"],"strikeout":["次は塁に出る！"]}},
        {"name":"守屋堅太","role":"batter","pos":"SS","age":27,"personality":"cool","growthType":"normal","stats":{"contact":72,"power":38,"eye":70,"fielding":90,"arm":82,"speed":76},"dialogueOverrides":{"homer":["たまにはこういう日も"],"hit":["想定通りです"],"strikeout":["修正します"]}},
        {"name":"巧田精一","role":"batter","pos":"2B","age":31,"personality":"crafty","growthType":"normal","stats":{"contact":84,"power":45,"eye":82,"fielding":80,"arm":60,"speed":70},"dialogueOverrides":{"homer":["狙い通りの一振りさ"],"hit":["隙間は見えてるんでね","ここなら空いてる"]}},
        {"name":"轟豪太郎","role":"batter","pos":"1B","age":29,"personality":"hotblooded","growthType":"normal","stats":{"contact":74,"power":94,"eye":66,"fielding":52,"arm":55,"speed":40},"dialogueOverrides":{"homer":["うおおお！見たか！！","燃えてきたぜぇ！"],"hit":["まだまだ熱くなるぞ！"],"strikeout":["くそっ！次は叩き込む！"]}},
        {"name":"鉄壁護","role":"batter","pos":"C","age":34,"personality":"stoic","growthType":"late","stats":{"contact":62,"power":64,"eye":78,"fielding":88,"arm":90,"speed":30},"dialogueOverrides":{"homer":["……当然だ"],"hit":["…………"],"strikeout":["……次だ"]}},
        {"name":"遠矢強肩","role":"batter","pos":"RF","age":26,"personality":"cheerful","growthType":"early","stats":{"contact":70,"power":72,"eye":58,"fielding":74,"arm":94,"speed":72},"dialogueOverrides":{"homer":["いえーい！飛んだ飛んだ！"],"hit":["ナイスバッチ、オレ！"],"strikeout":["あちゃー！惜しい！"]}},
        {"name":"古参渋蔵","role":"batter","pos":"LF","age":40,"personality":"stoic","growthType":"late","stats":{"contact":80,"power":58,"eye":88,"fielding":56,"arm":50,"speed":34},"dialogueOverrides":{"homer":["まだ衰えとらんぞ"],"hit":["長年の勘じゃ"],"strikeout":["今のは見送りじゃ"]}},
        {"name":"堅実三郎","role":"batter","pos":"3B","age":28,"personality":"cool","growthType":"normal","stats":{"contact":66,"power":60,"eye":64,"fielding":82,"arm":78,"speed":58},"dialogueOverrides":{"homer":["計算の内です"],"hit":["淡々といきます"],"strikeout":["切り替えます"]}},
        {"name":"若葉伸太","role":"batter","pos":"DH","age":20,"personality":"hotblooded","growthType":"late","stats":{"contact":54,"power":76,"eye":44,"fielding":36,"arm":42,"speed":62},"dialogueOverrides":{"homer":["やった！オレ主役だ！","見てくれたか！？"],"hit":["もっと打てる！"],"strikeout":["くそー！悔しい！"]}},
        {"name":"不動大黒","role":"pitcher","pos":"P","age":30,"personality":"stoic","growthType":"normal","stats":{"control":82,"stuff":78,"stamina":90,"fielding":60,"arm":70,"speed":44},"dialogueOverrides":{"HALF_START":["淡々と投げるだけだ"],"PITCHER_CHANGED":["あとは頼んだ"]}},
        {"name":"継投巧","role":"pitcher","pos":"P","age":33,"personality":"crafty","growthType":"late","stats":{"control":88,"stuff":62,"stamina":48,"fielding":66,"arm":58,"speed":40},"dialogueOverrides":{"HALF_START":["ひと芝居打ちますか"],"PITCHER_CHANGED":["流れ、変えてきます"]}},
        {"name":"烈火投真","role":"pitcher","pos":"P","age":25,"personality":"hotblooded","growthType":"early","stats":{"control":60,"stuff":88,"stamina":52,"fielding":50,"arm":76,"speed":48},"dialogueOverrides":{"HALF_START":["全力でいくぞ！"],"PITCHER_CHANGED":["任せろ！燃えるぜ！"]}},
        {"name":"氷室零","role":"pitcher","pos":"P","age":27,"personality":"cool","growthType":"normal","stats":{"control":76,"stuff":94,"stamina":38,"fielding":54,"arm":84,"speed":46},"dialogueOverrides":{"HALF_START":["九回、締めます"],"PITCHER_CHANGED":["終わらせましょう"]}}
      ]
    },
    speed: {
      name: '俊足堅守疾風団',
      color: '#059669',
      members: [
        {"name":"疾風駆","role":"batter","pos":"CF","age":23,"personality":"cheerful","growthType":"early","stats":{"contact":70,"power":40,"eye":62,"fielding":80,"arm":68,"speed":94},"dialogueOverrides":{"homer":["風になった！"],"hit":["もう二塁も狙うぜ！"],"strikeout":["次は走って返す！"]}},
        {"name":"滑込早人","role":"batter","pos":"SS","age":25,"personality":"cool","growthType":"normal","stats":{"contact":74,"power":36,"eye":68,"fielding":92,"arm":80,"speed":86},"dialogueOverrides":{"homer":["珍しい当たりです"],"hit":["次の塁をいただきます"],"strikeout":["修正点は把握済み"]}},
        {"name":"韋駄川走","role":"batter","pos":"2B","age":27,"personality":"crafty","growthType":"normal","stats":{"contact":80,"power":38,"eye":78,"fielding":84,"arm":64,"speed":88},"dialogueOverrides":{"homer":["足以外もあるのさ"],"hit":["隙だらけだね"],"strikeout":["わざと見たんだよ"]}},
        {"name":"堅守岩男","role":"batter","pos":"1B","age":30,"personality":"stoic","growthType":"normal","stats":{"contact":72,"power":78,"eye":70,"fielding":76,"arm":60,"speed":50},"dialogueOverrides":{"homer":["……見ていたか"],"hit":["……ふむ"],"strikeout":["……次だ"]}},
        {"name":"跳躍高志","role":"batter","pos":"LF","age":26,"personality":"hotblooded","growthType":"early","stats":{"contact":68,"power":62,"eye":56,"fielding":82,"arm":72,"speed":84},"dialogueOverrides":{"homer":["飛んだぁぁ！"],"hit":["まだまだ走るぞ！"],"strikeout":["悔しい！次こそ！"]}},
        {"name":"快足翼","role":"batter","pos":"RF","age":22,"personality":"cheerful","growthType":"late","stats":{"contact":64,"power":48,"eye":58,"fielding":78,"arm":84,"speed":90},"dialogueOverrides":{"homer":["翼が生えた！"],"hit":["ナイスラン、オレ！"],"strikeout":["うわー惜しい！"]}},
        {"name":"軽業猿彦","role":"batter","pos":"3B","age":28,"personality":"crafty","growthType":"normal","stats":{"contact":66,"power":52,"eye":64,"fielding":86,"arm":82,"speed":74},"dialogueOverrides":{"homer":["ひょいっとね"],"hit":["軽いもんだよ"],"strikeout":["ありゃ、外れたか"]}},
        {"name":"要石守","role":"batter","pos":"C","age":33,"personality":"stoic","growthType":"late","stats":{"contact":60,"power":50,"eye":74,"fielding":90,"arm":92,"speed":36},"dialogueOverrides":{"homer":["……偶然だ"],"hit":["…………"],"strikeout":["……反省する"]}},
        {"name":"盗塁王次","role":"batter","pos":"DH","age":24,"personality":"hotblooded","growthType":"early","stats":{"contact":62,"power":44,"eye":60,"fielding":40,"arm":44,"speed":93},"dialogueOverrides":{"homer":["走らなくていい！最高！"],"hit":["盗んでやる！"],"strikeout":["くそっ、次は出る！"]}},
        {"name":"走破耐","role":"pitcher","pos":"P","age":29,"personality":"stoic","growthType":"normal","stats":{"control":80,"stuff":72,"stamina":88,"fielding":74,"arm":66,"speed":52},"dialogueOverrides":{"HALF_START":["守りを信じて投げる"],"PITCHER_CHANGED":["あとは任せた"]}},
        {"name":"継投速","role":"pitcher","pos":"P","age":26,"personality":"cheerful","growthType":"early","stats":{"control":70,"stuff":74,"stamina":50,"fielding":68,"arm":70,"speed":58},"dialogueOverrides":{"HALF_START":["いくよー！"],"PITCHER_CHANGED":["バトンタッチ！"]}},
        {"name":"守護神凪","role":"pitcher","pos":"P","age":31,"personality":"cool","growthType":"normal","stats":{"control":84,"stuff":80,"stamina":42,"fielding":70,"arm":72,"speed":46},"dialogueOverrides":{"HALF_START":["静かに終わらせる"],"PITCHER_CHANGED":["流れは止めます"]}},
        {"name":"閃光止","role":"pitcher","pos":"P","age":27,"personality":"crafty","growthType":"late","stats":{"control":78,"stuff":84,"stamina":40,"fielding":64,"arm":78,"speed":50},"dialogueOverrides":{"HALF_START":["一瞬で決めます"],"PITCHER_CHANGED":["幕引きはお任せを"]}}
      ]
    },
    power: {
      name: '超重量大砲軍',
      color: '#dc2626',
      members: [
        {"name":"当太郎","role":"batter","pos":"CF","age":25,"personality":"cheerful","growthType":"early","stats":{"contact":60,"power":82,"eye":46,"fielding":62,"arm":70,"speed":66},"dialogueOverrides":{"homer":["とんでったー！"],"hit":["当たればデカい！"],"strikeout":["ぶんぶん丸だぜ！"]}},
        {"name":"振抜勇","role":"batter","pos":"2B","age":27,"personality":"hotblooded","growthType":"normal","stats":{"contact":58,"power":78,"eye":48,"fielding":60,"arm":58,"speed":62},"dialogueOverrides":{"homer":["フルスイング最高！"],"hit":["もっと飛ばす！"],"strikeout":["くそ！振り負けた！"]}},
        {"name":"怪力弾","role":"batter","pos":"3B","age":29,"personality":"hotblooded","growthType":"normal","stats":{"contact":62,"power":90,"eye":52,"fielding":58,"arm":76,"speed":44},"dialogueOverrides":{"homer":["燃えろぉぉ！"],"hit":["次は柵越えだ！"],"strikeout":["力みすぎたか！"]}},
        {"name":"大砲王","role":"batter","pos":"1B","age":31,"personality":"stoic","growthType":"normal","stats":{"contact":70,"power":95,"eye":64,"fielding":48,"arm":52,"speed":32},"dialogueOverrides":{"homer":["……当然の結果だ"],"hit":["……悪くない"],"strikeout":["……次は捉える"]}},
        {"name":"場外龍","role":"batter","pos":"LF","age":28,"personality":"cool","growthType":"late","stats":{"contact":64,"power":90,"eye":56,"fielding":50,"arm":56,"speed":42},"dialogueOverrides":{"homer":["場外で十分です"],"hit":["飛ばせば勝ちです"],"strikeout":["少し力みました"]}},
        {"name":"特大号","role":"batter","pos":"DH","age":34,"personality":"crafty","growthType":"late","stats":{"contact":66,"power":88,"eye":72,"fielding":34,"arm":40,"speed":28},"dialogueOverrides":{"homer":["予告通りだよ"],"hit":["甘い球は見逃さない"],"strikeout":["釣られたふりさ"]}},
        {"name":"飛距離男","role":"batter","pos":"RF","age":26,"personality":"cheerful","growthType":"early","stats":{"contact":56,"power":84,"eye":44,"fielding":64,"arm":82,"speed":60},"dialogueOverrides":{"homer":["見て見てあの弾道！"],"hit":["ナイス飛距離！"],"strikeout":["空振りも豪快！"]}},
        {"name":"守備捨蔵","role":"batter","pos":"SS","age":24,"personality":"stoic","growthType":"early","stats":{"contact":52,"power":60,"eye":50,"fielding":70,"arm":78,"speed":64},"dialogueOverrides":{"homer":["……打ってしまった"],"hit":["……よし"],"strikeout":["……精進する"]}},
        {"name":"肩強丸","role":"batter","pos":"C","age":30,"personality":"hotblooded","growthType":"normal","stats":{"contact":54,"power":72,"eye":52,"fielding":66,"arm":90,"speed":30},"dialogueOverrides":{"homer":["肩だけじゃねえぞ！"],"hit":["打って刺す！"],"strikeout":["次は打つ！絶対！"]}},
        {"name":"剛腕嵐","role":"pitcher","pos":"P","age":28,"personality":"hotblooded","growthType":"normal","stats":{"control":52,"stuff":90,"stamina":78,"fielding":50,"arm":84,"speed":46},"dialogueOverrides":{"HALF_START":["打てるもんなら打て！"],"PITCHER_CHANGED":["あとは頼むぜ！"]}},
        {"name":"豪速球太","role":"pitcher","pos":"P","age":24,"personality":"cheerful","growthType":"early","stats":{"control":48,"stuff":86,"stamina":46,"fielding":52,"arm":80,"speed":48},"dialogueOverrides":{"HALF_START":["ズバーンといくよ！"],"PITCHER_CHANGED":["いっちょやるか！"]}},
        {"name":"荒球魔","role":"pitcher","pos":"P","age":29,"personality":"crafty","growthType":"normal","stats":{"control":44,"stuff":84,"stamina":44,"fielding":56,"arm":74,"speed":42},"dialogueOverrides":{"HALF_START":["どこに行くかな？"],"PITCHER_CHANGED":["ひと暴れしますか"]}},
        {"name":"大魔神","role":"pitcher","pos":"P","age":32,"personality":"stoic","growthType":"late","stats":{"control":62,"stuff":93,"stamina":36,"fielding":54,"arm":88,"speed":40},"dialogueOverrides":{"HALF_START":["……終わりだ"],"PITCHER_CHANGED":["……任せろ"]}}
      ]
    },
    veteran: {
      name: '熟練ベテランズ',
      color: '#7c3aed',
      members: [
        {"name":"老獪巧","role":"batter","pos":"2B","age":38,"personality":"crafty","growthType":"late","stats":{"contact":88,"power":40,"eye":90,"fielding":78,"arm":58,"speed":46},"dialogueOverrides":{"homer":["年の功ってやつさ"],"hit":["そこが空いてるよ"],"strikeout":["見極めたつもりが…"]}},
        {"name":"円熟悟","role":"batter","pos":"SS","age":36,"personality":"cool","growthType":"late","stats":{"contact":82,"power":42,"eye":84,"fielding":86,"arm":74,"speed":52},"dialogueOverrides":{"homer":["偶然の産物です"],"hit":["堅実にいきます"],"strikeout":["想定内です"]}},
        {"name":"熟練颯","role":"batter","pos":"CF","age":35,"personality":"cheerful","growthType":"late","stats":{"contact":78,"power":50,"eye":76,"fielding":80,"arm":72,"speed":60},"dialogueOverrides":{"homer":["まだまだ若いもんには負けん！"],"hit":["ベテランの味だね！"],"strikeout":["あらら、老眼かな"]}},
        {"name":"名人芯","role":"batter","pos":"1B","age":39,"personality":"stoic","growthType":"late","stats":{"contact":90,"power":66,"eye":86,"fielding":60,"arm":50,"speed":30},"dialogueOverrides":{"homer":["……芯で捉えた"],"hit":["……狙い通り"],"strikeout":["……見送りだ"]}},
        {"name":"古強者","role":"batter","pos":"3B","age":37,"personality":"hotblooded","growthType":"late","stats":{"contact":80,"power":70,"eye":72,"fielding":74,"arm":78,"speed":38},"dialogueOverrides":{"homer":["老兵は死なず！"],"hit":["まだ燃えとるわい！"],"strikeout":["ぐぬぬ、次じゃ！"]}},
        {"name":"達人眼","role":"batter","pos":"LF","age":41,"personality":"crafty","growthType":"late","stats":{"contact":84,"power":44,"eye":94,"fielding":54,"arm":48,"speed":28},"dialogueOverrides":{"homer":["球が止まって見えた"],"hit":["ボール球は振らんよ"]}},
        {"name":"長老打","role":"batter","pos":"RF","age":40,"personality":"stoic","growthType":"late","stats":{"contact":78,"power":62,"eye":80,"fielding":58,"arm":66,"speed":30},"dialogueOverrides":{"homer":["……まだやれる"],"hit":["……経験だ"],"strikeout":["……精進せねば"]}},
        {"name":"参謀匠","role":"batter","pos":"C","age":38,"personality":"cool","growthType":"late","stats":{"contact":70,"power":52,"eye":84,"fielding":88,"arm":80,"speed":26},"dialogueOverrides":{"homer":["配球の延長です"],"hit":["読み通りです"],"strikeout":["読み違えました"]}},
        {"name":"隠居打","role":"batter","pos":"DH","age":42,"personality":"cheerful","growthType":"late","stats":{"contact":82,"power":60,"eye":88,"fielding":30,"arm":34,"speed":22},"dialogueOverrides":{"homer":["隠居はまだ早いのう！"],"hit":["のんびり一本！"],"strikeout":["ほっほっ、惜しい"]}},
        {"name":"緩急翁","role":"pitcher","pos":"P","age":37,"personality":"crafty","growthType":"late","stats":{"control":92,"stuff":66,"stamina":74,"fielding":72,"arm":56,"speed":34},"dialogueOverrides":{"HALF_START":["ゆっくり料理しよう"],"PITCHER_CHANGED":["あとは若いのに"]}},
        {"name":"変化球師","role":"pitcher","pos":"P","age":35,"personality":"cool","growthType":"late","stats":{"control":86,"stuff":70,"stamina":46,"fielding":66,"arm":58,"speed":36},"dialogueOverrides":{"HALF_START":["曲げて終わらせます"],"PITCHER_CHANGED":["私の出番ですね"]}},
        {"name":"曲者游","role":"pitcher","pos":"P","age":34,"personality":"cheerful","growthType":"normal","stats":{"control":80,"stuff":72,"stamina":44,"fielding":62,"arm":60,"speed":40},"dialogueOverrides":{"HALF_START":["どこ投げよっかな！"],"PITCHER_CHANGED":["ひと仕事しますよ！"]}},
        {"name":"老練守","role":"pitcher","pos":"P","age":39,"personality":"stoic","growthType":"late","stats":{"control":90,"stuff":76,"stamina":34,"fielding":68,"arm":62,"speed":30},"dialogueOverrides":{"HALF_START":["……淡々と締める"],"PITCHER_CHANGED":["……任せてもらおう"]}}
      ]
    },
    rookie: {
      name: '未来の新星アカデミー',
      color: '#0284c7',
      members: [
        {"name":"若鷹翔","role":"batter","pos":"CF","age":19,"personality":"cheerful","growthType":"late","stats":{"contact":52,"power":50,"eye":42,"fielding":64,"arm":66,"speed":80},"dialogueOverrides":{"homer":["やった！初めてかも！"],"hit":["ヒット打てた！"],"strikeout":["まだまだ勉強です！"]}},
        {"name":"新星光","role":"batter","pos":"SS","age":20,"personality":"cool","growthType":"late","stats":{"contact":56,"power":44,"eye":50,"fielding":72,"arm":74,"speed":72},"dialogueOverrides":{"homer":["自分でも驚きです"],"hit":["悪くないですね"],"strikeout":["課題が見えました"]}},
        {"name":"期待星","role":"batter","pos":"3B","age":21,"personality":"hotblooded","growthType":"late","stats":{"contact":54,"power":68,"eye":44,"fielding":62,"arm":72,"speed":60},"dialogueOverrides":{"homer":["見たか！これが未来だ！"],"hit":["もっともっと打つ！"],"strikeout":["悔しい！絶対倒す！"]}},
        {"name":"原石強","role":"batter","pos":"1B","age":22,"personality":"stoic","growthType":"late","stats":{"contact":56,"power":76,"eye":46,"fielding":50,"arm":52,"speed":42},"dialogueOverrides":{"homer":["……まだ伸びる"],"hit":["……感触は良い"],"strikeout":["……練習する"]}},
        {"name":"伸代雄","role":"batter","pos":"LF","age":19,"personality":"cheerful","growthType":"late","stats":{"contact":50,"power":64,"eye":40,"fielding":52,"arm":56,"speed":66},"dialogueOverrides":{"homer":["伸びしろ見せたぞ！"],"hit":["ぐんぐん成長中！"],"strikeout":["次は当てるぞー！"]}},
        {"name":"青空駆","role":"batter","pos":"RF","age":20,"personality":"hotblooded","growthType":"late","stats":{"contact":54,"power":60,"eye":42,"fielding":60,"arm":78,"speed":70},"dialogueOverrides":{"homer":["青空に消えた！"],"hit":["全力疾走だ！"],"strikeout":["くそっ、次こそ！"]}},
        {"name":"駆出新","role":"batter","pos":"2B","age":21,"personality":"crafty","growthType":"late","stats":{"contact":58,"power":40,"eye":56,"fielding":68,"arm":58,"speed":68},"dialogueOverrides":{"homer":["新人の特権ですよ"],"hit":["先輩の癖、見えます"],"strikeout":["見てただけです"]}},
        {"name":"芽吹守","role":"batter","pos":"C","age":22,"personality":"stoic","growthType":"late","stats":{"contact":48,"power":52,"eye":54,"fielding":70,"arm":80,"speed":34},"dialogueOverrides":{"homer":["……運が良かった"],"hit":["……ありがとう"],"strikeout":["……次は打つ"]}},
        {"name":"未完器","role":"batter","pos":"DH","age":18,"personality":"cheerful","growthType":"late","stats":{"contact":44,"power":70,"eye":36,"fielding":30,"arm":38,"speed":56},"dialogueOverrides":{"homer":["え！？入った！？"],"hit":["打てちゃった！"],"strikeout":["あはは、振りすぎた！"]}},
        {"name":"蕾速","role":"pitcher","pos":"P","age":21,"personality":"hotblooded","growthType":"late","stats":{"control":54,"stuff":72,"stamina":64,"fielding":52,"arm":70,"speed":54},"dialogueOverrides":{"HALF_START":["今日が飛躍の日だ！"],"PITCHER_CHANGED":["先輩、あとは頼む！"]}},
        {"name":"若武者","role":"pitcher","pos":"P","age":20,"personality":"cheerful","growthType":"late","stats":{"control":56,"stuff":68,"stamina":46,"fielding":54,"arm":66,"speed":50},"dialogueOverrides":{"HALF_START":["緊張するけど頑張る！"],"PITCHER_CHANGED":["任せてください！"]}},
        {"name":"新米守","role":"pitcher","pos":"P","age":19,"personality":"cool","growthType":"late","stats":{"control":60,"stuff":64,"stamina":40,"fielding":56,"arm":62,"speed":52},"dialogueOverrides":{"HALF_START":["冷静にいきます"],"PITCHER_CHANGED":["全力で抑えます"]}},
        {"name":"初々止","role":"pitcher","pos":"P","age":22,"personality":"stoic","growthType":"late","stats":{"control":58,"stuff":70,"stamina":38,"fielding":50,"arm":68,"speed":48},"dialogueOverrides":{"HALF_START":["……やるだけだ"],"PITCHER_CHANGED":["……行ってきます"]}}
      ]
    },
    showa: {
      name: '昭和熱血学園',
      color: '#b45309',
      members: [
        {"name":"昭和一","role":"batter","pos":"CF","age":26,"personality":"hotblooded","growthType":"normal","stats":{"contact":70,"power":58,"eye":54,"fielding":72,"arm":70,"speed":76},"dialogueOverrides":{"homer":["気合いじゃあぁ！"],"hit":["根性で打った！"],"strikeout":["ええい、もう一丁！"]}},
        {"name":"根性守","role":"batter","pos":"2B","age":24,"personality":"hotblooded","growthType":"early","stats":{"contact":68,"power":44,"eye":58,"fielding":80,"arm":62,"speed":74},"dialogueOverrides":{"homer":["魂のフルスイング！"],"hit":["泥だらけでも打つ！"],"strikeout":["まだ終わらんぞ！"]}},
        {"name":"努力男","role":"batter","pos":"SS","age":27,"personality":"stoic","growthType":"normal","stats":{"contact":72,"power":46,"eye":64,"fielding":86,"arm":78,"speed":68},"dialogueOverrides":{"homer":["……千本ノックの成果"],"hit":["……努力は裏切らん"],"strikeout":["……明日も練習だ"]}},
        {"name":"大和魂","role":"batter","pos":"1B","age":30,"personality":"hotblooded","growthType":"normal","stats":{"contact":76,"power":90,"eye":62,"fielding":56,"arm":58,"speed":40},"dialogueOverrides":{"homer":["これが日本男児じゃあ！"],"hit":["男は黙って右中間！"],"strikeout":["くっ、不覚！"]}},
        {"name":"番長鉄","role":"batter","pos":"3B","age":29,"personality":"cool","growthType":"normal","stats":{"contact":70,"power":74,"eye":60,"fielding":70,"arm":76,"speed":50},"dialogueOverrides":{"homer":["ま、こんなもんだ"],"hit":["シメるとこはシメる"],"strikeout":["ツイてなかったな"]}},
        {"name":"学ラン斬","role":"batter","pos":"LF","age":22,"personality":"crafty","growthType":"early","stats":{"contact":66,"power":62,"eye":56,"fielding":60,"arm":58,"speed":66},"dialogueOverrides":{"homer":["ケンカ殺法じゃ！"],"hit":["喧嘩上等ヒット！"],"strikeout":["今のはノーカンじゃ"]}},
        {"name":"応援団","role":"batter","pos":"RF","age":25,"personality":"cheerful","growthType":"normal","stats":{"contact":64,"power":66,"eye":52,"fielding":66,"arm":80,"speed":62},"dialogueOverrides":{"homer":["フレーフレー俺ー！"],"hit":["エールをありがとう！"],"strikeout":["声援に応えたかった！"]}},
        {"name":"親分肝","role":"batter","pos":"C","age":35,"personality":"stoic","growthType":"late","stats":{"contact":62,"power":68,"eye":72,"fielding":84,"arm":86,"speed":28},"dialogueOverrides":{"homer":["……当たり前じゃ"],"hit":["……ふん"],"strikeout":["……次は逃さん"]}},
        {"name":"突撃隊","role":"batter","pos":"DH","age":28,"personality":"hotblooded","growthType":"normal","stats":{"contact":58,"power":80,"eye":46,"fielding":38,"arm":44,"speed":52},"dialogueOverrides":{"homer":["突撃成功じゃあ！"],"hit":["ぶち抜いたるわ！"],"strikeout":["玉砕かぁぁ！"]}},
        {"name":"魔球星","role":"pitcher","pos":"P","age":29,"personality":"hotblooded","growthType":"normal","stats":{"control":68,"stuff":84,"stamina":80,"fielding":58,"arm":76,"speed":46},"dialogueOverrides":{"HALF_START":["魔球をお見舞いじゃ！"],"PITCHER_CHANGED":["ワシの出番じゃな！"]}},
        {"name":"特訓鬼","role":"pitcher","pos":"P","age":27,"personality":"stoic","growthType":"normal","stats":{"control":74,"stuff":70,"stamina":56,"fielding":64,"arm":70,"speed":44},"dialogueOverrides":{"HALF_START":["……特訓の成果を見せる"],"PITCHER_CHANGED":["……行ってくる"]}},
        {"name":"巨星飛","role":"pitcher","pos":"P","age":31,"personality":"cheerful","growthType":"normal","stats":{"control":66,"stuff":78,"stamina":48,"fielding":60,"arm":74,"speed":42},"dialogueOverrides":{"HALF_START":["いっくぞー！"],"PITCHER_CHANGED":["ええとこ見せたる！"]}},
        {"name":"夕焼守","role":"pitcher","pos":"P","age":33,"personality":"cool","growthType":"late","stats":{"control":80,"stuff":86,"stamina":38,"fielding":58,"arm":80,"speed":38},"dialogueOverrides":{"HALF_START":["日が暮れる前に終わる"],"PITCHER_CHANGED":["幕を下ろします"]}}
      ]
    },
    galaxy: {
      name: '銀河コズミックス',
      color: '#4f46e5',
      members: [
        {"name":"彗星翔","role":"batter","pos":"CF","age":24,"personality":"cheerful","growthType":"early","stats":{"contact":72,"power":54,"eye":62,"fielding":78,"arm":72,"speed":88},"dialogueOverrides":{"homer":["尾を引いて飛んだ！"],"hit":["光速で一塁へ！"],"strikeout":["軌道が逸れたな！"]}},
        {"name":"宇宙守","role":"batter","pos":"SS","age":26,"personality":"cool","growthType":"normal","stats":{"contact":74,"power":46,"eye":72,"fielding":90,"arm":82,"speed":72},"dialogueOverrides":{"homer":["重力が味方でした"],"hit":["軌道は計算済みです"],"strikeout":["誤差の範囲です"]}},
        {"name":"星屑巧","role":"batter","pos":"2B","age":28,"personality":"crafty","growthType":"normal","stats":{"contact":84,"power":48,"eye":80,"fielding":80,"arm":62,"speed":70},"dialogueOverrides":{"homer":["星の導きってやつさ"],"hit":["隙間を縫ったよ"],"strikeout":["星回りが悪いね"]}},
        {"name":"銀河砲","role":"batter","pos":"1B","age":30,"personality":"hotblooded","growthType":"normal","stats":{"contact":72,"power":92,"eye":64,"fielding":54,"arm":56,"speed":38},"dialogueOverrides":{"homer":["銀河の果てまで飛べぇ！"],"hit":["ビッグバンだぁ！"],"strikeout":["くそっ、ブラックホールか！"]}},
        {"name":"月影","role":"batter","pos":"LF","age":27,"personality":"stoic","growthType":"normal","stats":{"contact":76,"power":64,"eye":74,"fielding":66,"arm":60,"speed":56},"dialogueOverrides":{"homer":["……月夜の一振り"],"hit":["……静かに一本"],"strikeout":["……闇に消えた"]}},
        {"name":"火星矢","role":"batter","pos":"RF","age":25,"personality":"hotblooded","growthType":"early","stats":{"contact":66,"power":74,"eye":52,"fielding":70,"arm":88,"speed":68},"dialogueOverrides":{"homer":["火星まで届けぇ！"],"hit":["燃え上がるぜ！"],"strikeout":["熱くなりすぎた！"]}},
        {"name":"木星壁","role":"batter","pos":"3B","age":29,"personality":"stoic","growthType":"normal","stats":{"contact":64,"power":72,"eye":62,"fielding":84,"arm":80,"speed":44},"dialogueOverrides":{"homer":["……重力は俺にある"],"hit":["……どっしりと"],"strikeout":["……動じぬ"]}},
        {"name":"土星重","role":"batter","pos":"C","age":32,"personality":"cool","growthType":"late","stats":{"contact":62,"power":62,"eye":76,"fielding":88,"arm":86,"speed":30},"dialogueOverrides":{"homer":["輪の外まで行きましたね"],"hit":["堅実に回収します"],"strikeout":["周回遅れですね"]}},
        {"name":"流星打","role":"batter","pos":"DH","age":23,"personality":"cheerful","growthType":"late","stats":{"contact":60,"power":78,"eye":48,"fielding":36,"arm":42,"speed":58},"dialogueOverrides":{"homer":["流れ星キター！"],"hit":["願いが叶った！"],"strikeout":["流れ星、外れた〜"]}},
        {"name":"北斗投","role":"pitcher","pos":"P","age":29,"personality":"cool","growthType":"normal","stats":{"control":84,"stuff":82,"stamina":86,"fielding":64,"arm":72,"speed":48},"dialogueOverrides":{"HALF_START":["七つの星で仕留める"],"PITCHER_CHANGED":["後続に託します"]}},
        {"name":"超新星","role":"pitcher","pos":"P","age":25,"personality":"hotblooded","growthType":"early","stats":{"control":58,"stuff":88,"stamina":50,"fielding":52,"arm":78,"speed":46},"dialogueOverrides":{"HALF_START":["大爆発させてやる！"],"PITCHER_CHANGED":["燃え尽きるまで投げる！"]}},
        {"name":"冥王零","role":"pitcher","pos":"P","age":30,"personality":"stoic","growthType":"normal","stats":{"control":78,"stuff":84,"stamina":44,"fielding":58,"arm":74,"speed":40},"dialogueOverrides":{"HALF_START":["……冥府へ送る"],"PITCHER_CHANGED":["……終わりにしよう"]}},
        {"name":"暗黒点","role":"pitcher","pos":"P","age":28,"personality":"crafty","growthType":"late","stats":{"control":82,"stuff":90,"stamina":36,"fielding":56,"arm":80,"speed":42},"dialogueOverrides":{"HALF_START":["闇に引きずり込むよ"],"PITCHER_CHANGED":["光は吸い込みます"]}}
      ]
    }
  };

  window.BMK = window.BMK || {};
  window.BMK.PRESET_TEAMS = PRESET_TEAMS;
})();
