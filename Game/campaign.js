// 章、編成とスキルの進行
(function (root) {
'use strict';
const CHAPTERS = [
  { name: '毛布は城から出さない', ending: '「大鬼には椅子を返してもらったよ。次の砦にも毛布を送っておこう」', stages: [
    ['1-1', 0, 2, 130, '窓の下の足音', '「聞こえたら出てね。足音のする方を、窓から見てるよ」'],
    ['1-2', 0, 2, 150, 'お茶の時間', '「壁で遠回りさせたら、お茶をいれる時間くらいは稼げるかな」'],
    ['1-3', 1, 3, 185, '湖に浮かべた作戦', '「橋の向こうに盾が見える。剣士にも声をかけてくれる？」'],
    ['1-4', 3, 3, 205, '木立のお客さま', '「苔かぶとが門をかじってる？ 窓からだと植木鉢に見えるよ」'],
    ['1-5', 0, 4, 240, '大鬼と来客用の椅子', '「大鬼が来た？ 一番大きな椅子は、まだ出さなくていいよ」'],
  ] },
  { name: '遠征先にも毛布を', ending: '「星見の城にも毛布が届いたよ。あれ、お茶の缶が見当たらないな」', stages: [
    ['2-1', 2, 3, 240, '雪の日の支度', '「温かいスープと対空部隊。両方いるね」'],
    ['2-2', 3, 3, 265, '苔かぶとの訪問', '「あの鎧、座布団を敷いても固そう」'],
    ['2-3', 1, 4, 285, '湖畔の二重奏', '「両方の橋が鳴ってる。お茶はあとで！」'],
    ['2-4', 4, 4, 310, '暖炉いらずの砦', '「この砦だけ、毛布は一枚で足りそう」'],
    ['2-5', 5, 5, 340, '窓辺の星と火山竜', '「星は窓から。火山竜は城門の外から見たいな」'],
  ] },
  { name: '消えたお茶の葉', ending: '「お茶泥棒が茶葉を返しに来たよ。二人で飲んだら、結局また空になっちゃった」', stages: [
    ['3-1', 0, 3, 285, '空っぽのお茶缶', '「昨日は満杯だったよ。ぼくが飲んだのは、たったの六杯」'],
    ['3-2', 1, 4, 315, '桟橋に落ちた茶葉', '「船で追うの？ ぼくは窓から手を振る係で」'],
    ['3-3', 3, 4, 342, '森のお茶会', '「お茶に誘うなら、先にお茶を返してほしいな」'],
    ['3-4', 2, 4, 365, '台所の白い足あと', '「雪かと思ったら小麦粉だ。今日のパンは足あと形かな」'],
    ['3-5', 3, 5, 395, 'お茶泥棒の返事', '「返しに来たって？ 門を叩けば開けるのに。たぶん」'],
  ] },
  { name: '風の強い見張り番', ending: '「旗を結び直したよ。竜が風よけになってくれたから、お礼にお茶に誘おう」', stages: [
    ['4-1', 0, 4, 350, '飛んでいく毛布', '「毛布を取りに行く？ ぼくは棚の予備を使うよ」'],
    ['4-2', 1, 4, 380, '橋の上の向かい風', '「コウモリは橋を渡らないよ。屋根の上にも弓兵を」'],
    ['4-3', 2, 5, 408, '窓よ、開かないで', '「窓を閉めてくれたら、見張りはここで続けられるよ」'],
    ['4-4', 4, 5, 432, '火口に舞う旗', '「旗がちぎれそうだ。ぼくのマフラーは使わないでね」'],
    ['4-5', 5, 5, 460, '風に踏ん張る竜', '「風であんなに困ってるなら、こっちに来なくてもいいんだよ」'],
  ] },
  { name: 'おとなりの竜', ending: '「竜とお隣さんになったよ。これで夜中にやかんを温めてもらえるね」', stages: [
    ['5-1', 4, 4, 410, '竜のやかん番', '「少し温めてって頼んだら、やかんが歩き出したよ」'],
    ['5-2', 3, 5, 438, 'ふまれた花壇', '「お花を植え直そう。足あとに何本入ると思う？」'],
    ['5-3', 1, 5, 462, 'バケツのお届けもの', '「そんなに大きなバケツを運べるなら、橋も守れそう」'],
    ['5-4', 2, 5, 485, '雪に残った足あと', '「歩いたあとだけ春みたい。窓から見てると、ちょっと歩きたくなるね」'],
    ['5-5', 4, 6, 510, '火山竜へのおすそ分け', '「お茶は大きい桶で。おやつは城からお出しします」'],
  ] },
  { name: '静かな家に帰るまで', ending: '「今夜は窓を開けて寝てみようかな。毛布は二枚、用意してからね」', stages: [
    ['6-1', 0, 5, 465, '朝の城門修理', '「門が直ったら、しばらく開けないでおこう」'],
    ['6-2', 2, 5, 495, '雪道に届く荷物', '「これは毛布。こっちも毛布。荷ほどきが楽でしょ？」'],
    ['6-3', 1, 5, 522, '湖の向こうから灯り', '「お隣から荷物が来たよ。お礼のお茶を半分送ろう」'],
    ['6-4', 3, 6, 550, '夕方の飾りつけ', '「門のリボンだけ手伝うよ。内側からならね」'],
    ['6-5', 5, 6, 580, '窓から見える六つの灯り', '「どの城にも灯りがついた。今夜はお茶を一杯だけ」'],
  ] },
];
// 1章は教える順番どおりに、この兵を置くまで戦闘を始めない
const PREP_UNITS = {
  '1-1': ['archer'],
  '1-2': ['wall', 'archer'],
  '1-3': ['archer', 'sword'],
};
const STAGES = CHAPTERS.flatMap((chapter, c) => chapter.stages.map(([id, map, goal, coins, title, line], i) => ({
  id, map, goal, coins, title, line, ending: i === 4 ? chapter.ending : null, boss: i === 4, reward: i === 4 ? 5 + c : 2 + c,
  required: PREP_UNITS[id] || [],
  difficulty: c * 5 + i, variant: i === 0 && c === 0 ? null : 3109 + c * 811 + i * 149,
})));
const RESULT_DIALOGUE = {
  // 落城、★1、★2、★3の順。
  '1-1': [
    'びっくりした。窓を閉めるね。次は足あとが見えるところに、最初の弓兵を置こう',
    '最後の一体、窓の真下にいたよ！ あそこまで来る前に、矢をもう一発届かせたいね',
    '門にこつんって音がしたよ。次は坂の曲がり角も見張ってみようか',
    'あれ、もう静かだ。窓を開けたら、聞こえるのは虫の声だけになってた',
  ],
  '1-2': [
    'すごい音がしたね。地図、こっちにもあるよ。敵が曲がった先に弓兵を置いてみない？',
    '間に合った！ 門の前だけで迎えると、最後の敵まで射つ時間が短いんだね',
    '坂の途中で敵を足止めできそう。壁を選んで、足あとが伸びるマスを探してみよう',
    '坂の曲がり角まで敵がいなくなったよ。窓を開けても、もう足音でびくっとしなくていいんだ',
  ],
  '1-3': [
    '左の橋から盾の兵が抜けてきたよ。次は足あとに剣士の射程が重なるか、先に見ておこう',
    '最後まで橋板が鳴ってたね。右の道まで弓の射程が届いているか、次は確かめよう',
    '門に近づく足音が少し残ってたね。両方の道に矢が届く高台なら、もう一発間に合いそう',
    '二本とも守れたね。水の上を渡ってきたのは、夕風だけだったよ',
  ],
  '1-4': [
    '苔かぶとが門を破ったよ。次は苔かぶとが通る道に剣士を寄せて、早めに兵を強化しよう',
    '門の裏まで苔がついてる。次は硬い背中を狙える兵を、もう少し早く強くしたいね',
    'あの背中、矢が刺さる前に跳ね返してたよ。剣士のそばを通るよう、壁で道を曲げてみようか',
    '苔かぶとの列が森へ戻っていくよ。植木鉢のお客さまって呼ぶのは、ここだけの話ね',
  ],
  '1-5': [
    '大鬼が門に着いたら床まで揺れたね。次は道を延ばして、近づく時間を稼ごう',
    '門が残った！ 修理代が足りると、あの大きな足音にも少し落ち着いていられそう',
    '大鬼の歩幅、思ったより大きかったよ。弓兵を少し手前から撃てる位置に置いてみよう',
    '大鬼、あの椅子のことは気づかずに帰ったね。ぼくは座るたびに足が床に届かないんだけど',
  ],
  '2-1': [
    '雪に気を取られてたら、屋根の向こうから来たね。弓兵は空も狙えるよ',
    '屋根から雪が落ちるくらい揺れた！ 次は城へ飛んでくる道にも弓兵を置こう',
    '雪の上の足あとだけじゃ、空から来た相手の進路は見えないね。次は弓兵を一人増やそう',
    '雪が積もる音って聞こえないんだね。見張り台には、毛布をもう一枚出そう',
  ],
  '2-2': [
    '鎧の列がそのまま門に来たよ。剣士やうさぎ槍がいれば、厚い鎧にも届く',
    '最後に来た苔かぶと、背中が岩みたいだった。鎧を貫ける部隊、編成にいたっけ？',
    '苔まみれになったけど門は立ってる。次は曲がり角に、鎧に強い兵を置いてみよう',
    '苔かぶとが帰っていく。背中にきのこが生えた子だけ、最後までのんびり歩いてるね',
  ],
  '2-3': [
    '灯りが片方へ寄ったとき、もう一方を渡られたよ。橋ごとに目を配ろう',
    '片方の橋を渡りきられそうだったね。二本目にも、敵を待てる場所を作りたい',
    '灯りのある橋は守りやすかったね。見えにくいほうにも矢が届くか試してみよう',
    '橋の足音が止んだら、水が岸に当たる音が聞こえてきたよ',
  ],
  '2-4': [
    '火のこが溶岩をひとっ飛びしてきたよ。道の守りに加えて、空を見る兵がいるね',
    'ずいぶん熱かった。壁の向こうから飛び越えてくる火のこには、弓兵が頼りだね',
    '火のこが門まで来たとき、暖炉より近くにいたよ。弓の射程をもう少し重ねてみよう',
    '谷の向こうへ火のこが帰っていく。こうして窓から見るぶんには、きれいなんだけどね',
  ],
  '2-5': [
    '火山竜が見張り台の近くまで来たね。次は大物に、もっと手前から矢を届かせよう',
    '床に敷いた毛布がずれちゃった。竜の歩幅に負けないよう、早いうちに弓を強くしたいね',
    '竜が門まで近づくと、灯りも揺れるんだね。次は後ろにも一人、見張りが欲しいな',
    '星見の城に灯りが残ってる。あの窓なら、竜が帰ったあとの星までよく見えそうだね',
  ],
  '3-1': [
    'お茶缶はあとで探そう。先に城へ向かう足あとを、弓兵から見える場所に集めたいね',
    'いろんな足あとが城門まで続いてる。走る相手が曲がる場所に、もう一人置けないかな',
    '窓から見たら、ひとりだけ走り方が違ったよ。泥棒はお茶缶より足が速いんだね',
    '缶は空っぽなのに、怪しい足あとだけは豊作だ。窓から見えるぶんは数えたよ',
  ],
  '3-2': [
    '桟橋から急に城へ向きを変えたね。逃げる相手より、門を目指す足あとを先に見よう',
    '桟橋は無事だったけど、門に寄る足も速かった。岸に曲がるところを見張りたいな',
    '湖を見ていたら、茶葉が風で散っちゃった。次は兵の射程を桟橋から門の手前までつなげよう',
    '桟橋が無事でよかった。茶葉を一枚だけ拾って、誰のだったか匂いを調べようか',
  ],
  '3-3': [
    '木立の間から来た敵が、気づいたら門の前だったね。曲がり角から見直そう',
    'なんとか守れた。切り株のあたりで長く待ち伏せできたら、門はもう少し楽だったかも',
    '木で見えない場所、思ったより多いね。曲がり角ひとつぶん、見張りを増やせるかな',
    '切り株のまわりにみんな戻ってきたよ。いちばんよく見える席、とってあるかな',
  ],
  '3-4': [
    '小麦粉で白くなった道を走ってきたね。見失いやすい曲がり角にも兵を置こう',
    '台所にいる間に門が危なかったよ。雪道から飛んでくる敵も見ておきたいね',
    '台所でこぼしたのは小麦粉。城へ抜けたのは敵。どっちの足あとも、今度は見落とさないよ',
    'あの足あと、やっぱり小麦粉だったよ。パンにするときは、爪の形までつけようかな',
  ],
  '3-5': [
    '袋を持った子だけ追ってたら、大きいのが来たね。先に城門へ向かう敵を止めよう',
    '門が閉まっていてよかった。大きな相手には、城へ着くまで長く歩いてもらおう',
    '走る足と大きな足、音が違ったよ。次は足の遅いほうに、手前から攻撃が届くといいね',
    '袋を抱えた泥棒が門の前にいる。今度はちゃんとノックしてるよ。開ける前に話を聞こうか',
  ],
  '4-1': [
    '毛布が飛ぶ方ばかり見てたよ。次は風の向きと、敵の足あとの向きを分けて見よう',
    '門はぎりぎり無事だね。抜けてきた敵を受け止められるよう、城の手前にも兵が欲しい',
    '遠くの毛布は見えたのに、敵が抜けた道には気づかなかった。次は曲がり角にも目を向けよう',
    '飛んでいった毛布、旗に引っかかってたよ。あれだけ高いと、ぼくの手じゃ絶対届かない',
  ],
  '4-2': [
    'コウモリは橋を歩いてくれないね。次は空を狙える弓兵を途中に置いておこう',
    '橋を守ってる間に屋根が危なかった。地上と空を両方狙える位置があると助かるね',
    '水の音で羽音が聞こえなかったよ。弓兵なら、橋から離れた空にも目が届くかな',
    '橋が静かになった。風の音だけなら、少し目を閉じてもいい？',
  ],
  '4-3': [
    '窓を閉めたら、足音も聞こえなくなっちゃった。次は雪道の先まで見える場所を探そう',
    '窓より門のほうが揺れてたよ。次は近くまで来た敵にも矢が届くようにしておこう',
    '雪の入口から何体か抜けてきたね。高いところに弓兵がいれば、もう少し遠くまで届きそう',
    '窓も門も閉まった。今日はこの部屋が、城でいちばん静かだよ',
  ],
  '4-4': [
    '旗を見上げてる間に火のこが飛んできたね。地上の道だけに兵を寄せないようにしよう',
    '門の手当てが間に合うかひやひやした。コインを少し残しておくと安心だね',
    '旗より低く飛ぶ火のこもいるんだね。城門近くに、空を見られる弓兵を足したいな',
    '旗がちぎれずに残ってる。マフラーもこの首にある。両方無事でよかった',
  ],
  '4-5': [
    '竜が踏ん張ったまま門まで来たね。次はもっと手前から竜を狙えるようにしよう',
    '風で門が軽くなったみたいに揺れたよ。城の近くにも、撃てる兵を残したいね',
    '竜は足取りがゆっくりだった。曲がり角を増やすと、もう少し長く攻撃できそう',
    '風が弱まったら、竜が翼をほどいて帰っていったよ。羽ばたくたびに旗が逆に揺れた',
  ],
  '5-1': [
    'やかんを見てたら火のこが目の前に来たよ。次は弓兵を、溶岩の向こうにも届く位置へ',
    '床にやかんを置いてよかった。門が揺れても倒れなかったよ。次は修理用のコインも取っておこう',
    '火のこが谷を近道してきたね。空を撃てる兵同士で射程をつなげたいな',
    'やかんが静かになった。竜には次から「弱火で」って頼もう。ぼくも火加減はよくわかんないけど',
  ],
  '5-2': [
    '花壇の横を一気に抜けられたね。次は道が曲がるところにも兵を置いておこう',
    '門のほうへ押し寄せたときは、花どころじゃなかったよ。硬い相手にも通る攻撃が欲しい',
    '花壇は守れたね。奥まった道のほうにも、弓が届く場所を探してみよう',
    'あの大きな足あとに花を植えたら、一株だけでも立派な花壇になりそうだ',
  ],
  '5-3': [
    'バケツが通るほど広いと、敵も渡ってくるね。橋の両側に目を配ろう',
    '橋は落ちずに済んだよ。城へ曲がる最後の道にも兵を残したいな',
    '渡った先の道まで見えにくかったね。次は橋と道を一緒に狙える場所を探そう',
    '橋は無事。バケツも無事。あの大きさなら、雨の日にぼくが入れそうだね',
  ],
  '5-4': [
    '足あとが雪で消えても、敵は来るね。飛んでくる敵には弓兵を置いておこう',
    '門の取っ手ががたがた鳴ってた。あれが鳴る前に、城の近くの高台から狙えないかな',
    '足あとが途中で途切れたときは飛び越えたのかも。次は空の進み方も見てみよう',
    '雪に竜の足あとだけあったかい色で残ってる。あそこに小さい春が来たみたい',
  ],
  '5-5': [
    '竜の歩いたところから見直そう。壁で遠回りできれば、大きな的を狙う時間が増えるよ',
    '門を残せてよかった。大物が前へ出てくるまでに、弓兵をもう一段強くしたいね',
    '竜が門まで来たら床の桶まで揺れたよ。次はもう少し手前から当てられるといいな',
    '竜は桶をつまんで帰ったよ。あの手だと、重たい贈り物も小さな荷物に見えるね',
  ],
  '6-1': [
    '直したばかりの門でも、押し寄せると持たなかったね。城へ曲がるところで足を止めよう',
    '新しい蝶番が鳴ってたよ。きいって音、修理が要る音かな。兵の位置から見直そう',
    '門の木は傷ついたけど、開け閉めはできそう。城の手前の射程を見直そう',
    '門の開け閉め、今日は一度も試さずに済んだね。これぞ上出来、ってことにしよう',
  ],
  '6-2': [
    '雪道の向こうから急に来たね。荷物を運ぶ道と、敵が入り込む道を先に確認しよう',
    '守れたけど、荷物の影から出てきた敵に追いつくのが大変だった。早く狙える高台を探そう',
    '荷物は届いたよ。次は門の近くに、速い敵を迎える兵をもう一人置きたいな',
    '箱を開けたら、やっぱり毛布が入ってた。これで見張り台にも好きな色を選んでもらえるね',
  ],
  '6-3': [
    '灯りを追ってたら、別の橋から来たよ。入口ごとに、どの兵が見るか決めてみよう',
    '灯りが一つずつ消えそうで、指で数え直してた。速い敵が走った道、兵を足せるかな',
    '守れた橋と抜けられた橋、足音が違ったね。次は薄かった岸を先に固めてみよう',
    '湖の向こうから灯りが揺れてる。こっちの窓の灯りも見えたらいいな',
  ],
  '6-4': [
    '門の飾りはやり直せるよ。次は門から少し離れた曲がり角で敵を食い止めよう',
    'リボンがよくあの門についていられたね。次は強化代か修理代を、少し取っておきたい',
    '片方のリボンだけ、ほどけかけてる。結び直すついでに、そっちの道の見張りも増やそう',
    'リボン、全部色が違うんだね。扉のこっち側から結んだから、外からどう見えるか知らなかった',
  ],
  '6-5': [
    '窓の灯りはつけ直して待ってる。次は竜に早く届く位置と、足の速い敵を止める位置を分けよう',
    '灯りが消える寸前だったよ。城へ来る最後の道にも兵を残しておくと、立て直せそうだね',
    '六つの灯りは見えてるよ。次は竜の前に走り抜けた敵を、もう少し手前で止められそう',
    '六つの灯りがそろった。窓辺にいると、誰かも同じ景色を見てる気がするね',
  ],
};
function resultComment(stage, stars) {
  return '「' + RESULT_DIALOGUE[stage.id][stars] + '」';
}
// 仲間は物語で加わる。王冠を使えば先に迎えられる。
// [加わる面, 先に迎える王冠, ひと言]
const RECRUITS = {
  sword:   ['1-2', 3, '鎧ごと斬る。空には届かない'],
  longbow: ['1-4', 4, 'とても遠くまで届く。空にも'],
  cannon:  ['2-1', 5, 'まとめて当てる。地上だけ'],
  spikes:  ['2-3', 4, '道をふさぐ壁が、近くの敵を刺す'],
  frost:   ['2-5', 6, 'まわりの敵の足を遅くする'],
  hare:    ['3-2', 6, '鎧を貫く槍。射程はふつう'],
  cat:     ['3-4', 7, '地上と空の2体を同時に射つ'],
  warden:  ['4-2', 7, '根の波で地上の敵を遅くする'],
  fox:     ['4-4', 8, '雷が近くの敵へ3体まで伝わる'],
  lantern: ['5-2', 9, '地上も空もまとめて焼く'],
};
const BASIC = ['archer', 'wall'];
const FORMATION_ORDER = ['archer', 'sword', 'hare', 'longbow', 'cat', 'cannon', 'fox', 'lantern', 'frost', 'warden', 'wall', 'spikes'];
function orderUnits(ids) {
  return FORMATION_ORDER.filter(id => ids.includes(id));
}
const FORMATION_LIMIT = 5;
// 訓練: 王冠で兵をずっと強くする(何度でも使い道がある)
const TRAIN_MAX = 5;
const TRAIN_STEP = 0.12;               // 【訓練1段で上がる威力の割合】
const TRAIN_COST = [3, 5, 8, 12, 17];  // 【訓練の王冠(段ごと)】
// 宝箱: 1日1回はただ、あとは動画で2回まで
const CHEST_FREE = 1, CHEST_ADS = 2, CHEST_CROWNS = 3;
const REPLAY_CROWNS = 1;               // 【クリア済みの面をもう一度守ったときの王冠】
const STAR_HP = 0.5;
const STAR_RULES = ['最後の波まで城を守る', '城の体力を半分以上残す', '城に一度も触れさせない'];
const ENDLESS_NEEDS = [null, null, [1, 5], [2, 6], [3, 8], [4, 10]];
const ENDLESS_OPEN = '1-5';
function giftAt(stageId) { return Object.keys(RECRUITS).find(id => RECRUITS[id][0] === stageId) || null; }
function newProgress(saved = {}) {
  saved ||= {};
  const progress = {
    crowns: Math.max(0, Number(saved.crowns) || 0) + Math.max(0, Number(saved.stars) || 0), stars: 0,
    skills: saved.skills || {}, train: saved.train || {},
    clears: Object.fromEntries(Object.entries(saved.clears || {}).map(([id, clear]) => [id, { ...clear, stars: clear.stars || 1 }])),
    endlessBest: saved.endlessBest || {},
    chest: saved.chest || {}, formation: [...BASIC],
    pendingClear: saved.pendingClear || null, seenGift: saved.seenGift || {},
  };
  if (Array.isArray(saved.formation)) setFormation(progress, saved.formation);
  // 古い保存: クリア済みの面で加わる仲間は迎えて、空きがあれば出撃メンバーにも入れる
  for (const id of Object.keys(progress.clears)) {
    const gift = giftAt(id);
    if (!gift || progress.skills[gift] && progress.seenGift[gift]) continue;
    progress.skills[gift] = true; progress.seenGift[gift] = true;
    joinFormation(progress, gift);
  }
  return progress;
}
function stageOpen(progress, id) {
  const i = STAGES.findIndex((s) => s.id === id);
  return i === 0 || i > 0 && !!progress.clears[STAGES[i - 1].id];
}
function nextStage(progress) {
  return STAGES.find(stage => !progress.clears[stage.id]) || STAGES[STAGES.length - 1];
}
function skillOwned(progress, id) { return BASIC.includes(id) || !!progress.skills[id]; }
function recruitEarly(progress, id) {
  const r = RECRUITS[id];
  if (!r || skillOwned(progress, id) || progress.crowns < r[1]) return false;
  progress.crowns -= r[1]; progress.skills[id] = true;
  joinFormation(progress, id);
  return true;
}
function joinFormation(progress, id) {
  if (progress.formation.includes(id)) return;
  if (progress.formation.length < FORMATION_LIMIT) setFormation(progress, [...progress.formation, id]);
}
function trainLevel(progress, id) { return Math.min(TRAIN_MAX, Math.max(0, Number(progress.train[id]) || 0)); }
function trainCost(progress, id) { const lv = trainLevel(progress, id); return lv >= TRAIN_MAX || id === 'wall' ? null : TRAIN_COST[lv]; }
function trainUnit(progress, id) {
  const cost = trainCost(progress, id);
  if (cost == null || !skillOwned(progress, id) || progress.crowns < cost) return false;
  progress.crowns -= cost; progress.train[id] = trainLevel(progress, id) + 1;
  return true;
}
function trainMap(progress) { return Object.fromEntries(Object.keys(progress.train).map(id => [id, trainLevel(progress, id)])); }
function normalizeFormation(progress, ids, required = []) {
  const valid = [...new Set(Array.isArray(ids) ? ids : [])].filter(id => skillOwned(progress, id));
  const must = [...new Set(['archer', ...required])].filter(id => skillOwned(progress, id));
  const optional = valid.filter(id => !must.includes(id)).slice(0, FORMATION_LIMIT - must.length);
  return orderUnits([...must, ...optional]);
}
function setFormation(progress, ids) {
  progress.formation = normalizeFormation(progress, ids);
  return progress.formation;
}
function storyStars(st, maxHearts) {
  return st.damageTaken === 0 ? 3 : st.hearts >= maxHearts * STAR_HP ? 2 : 1;
}
// 守りきったときの王冠。初回は面の報酬、星が増えたら1つずつ、2回目以降も少し。
function clearStage(progress, id, stars = 1) {
  const stage = STAGES.find((s) => s.id === id);
  if (!stage || !stageOpen(progress, id)) return { crowns: 0, first: false, gift: null, newStars: 0 };
  const score = Math.min(3, Math.max(1, stars));
  const old = progress.clears[id];
  let crowns, first = !old, gift = null, newStars;
  if (old) {
    newStars = Math.max(0, score - (old.stars || 1));
    old.stars = Math.max(old.stars || 1, score);
    crowns = REPLAY_CROWNS + newStars;
  } else {
    newStars = score;
    progress.clears[id] = { reward: stage.reward, stars: score };
    crowns = stage.reward + score - 1;
    gift = giftAt(id);
    if (gift && !progress.skills[gift]) progress.skills[gift] = true;
    else gift = gift && !progress.seenGift[gift] ? gift : null;
    if (gift) { progress.seenGift[gift] = true; joinFormation(progress, gift); }
  }
  progress.crowns += crowns;
  progress.pendingClear = { id, crowns, doubled: false };
  return { crowns, first, gift, joined: !!gift && progress.formation.includes(gift), newStars };
}
// 結果画面の動画: もらった王冠をもう一度
function doubleStage(progress) {
  const p = progress.pendingClear;
  if (!p || p.doubled) return 0;
  p.doubled = true;
  progress.crowns += p.crowns;
  return p.crowns;
}
function localDay(date = new Date()) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-');
}
function chestState(progress, day = localDay()) {
  const used = progress.chest[day] || { free: 0, ads: 0 };
  return { free: CHEST_FREE - (used.free || 0), ads: CHEST_ADS - (used.ads || 0), crowns: CHEST_CROWNS };
}
function openChest(progress, byAd, day = localDay()) {
  const s = chestState(progress, day);
  if (byAd ? s.ads <= 0 : s.free <= 0) return 0;
  for (const key of Object.keys(progress.chest)) if (key !== day) delete progress.chest[key];
  const used = progress.chest[day] ||= { free: 0, ads: 0 };
  used[byAd ? 'ads' : 'free']++;
  progress.crowns += CHEST_CROWNS;
  return CHEST_CROWNS;
}
function endlessOpen(progress) { return !!progress.clears[ENDLESS_OPEN]; }
function endlessAward(progress, id, best) {
  const target = Math.floor(best / 5), previous = progress.endlessBest[id] || 0;
  if (target <= previous) return 0;
  progress.endlessBest[id] = target;
  progress.crowns += target - previous;
  return target - previous;
}
// 王冠で今すぐできること(ホームの印に使う)
function crownTodo(progress) {
  const recruit = Object.keys(RECRUITS).some(id => !skillOwned(progress, id) && progress.crowns >= RECRUITS[id][1]);
  const train = FORMATION_ORDER.some(id => skillOwned(progress, id) && trainCost(progress, id) != null && progress.crowns >= trainCost(progress, id));
  return recruit || train;
}
const api = { CHAPTERS, STAGES, RECRUITS, BASIC, FORMATION_LIMIT, FORMATION_ORDER, ENDLESS_NEEDS, ENDLESS_OPEN, STAR_RULES, TRAIN_MAX, TRAIN_STEP,
  CHEST_FREE, CHEST_ADS, CHEST_CROWNS,
  newProgress, stageOpen, nextStage, giftAt, resultComment, skillOwned, recruitEarly, joinFormation, trainLevel, trainCost, trainUnit, trainMap,
  orderUnits, normalizeFormation, setFormation, storyStars, clearStage, doubleStage, localDay, chestState, openChest, endlessOpen, endlessAward, crownTodo };
if (typeof module !== 'undefined') module.exports = api; else root.SC = api;
})(this);
