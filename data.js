// 部屋を借りるきまりの問題を作る（ブラウザと node の両方で使う）。
// 中身は、民法の賃貸借（第601条〜第622条の2）と借地借家法（下の SRC。e-Gov 法令検索で 2026-11-17 に読んだ）に書いてあることだけ。
// 1問は、部屋を借りている人の場面を見て、法律どおりの答え（だれが直すか・原状回復に入るか・敷金はいくら返るか・更新と解約）を選ぶ。正解したら2段目「これは、どの決まり？」を選ぶ。
// ふつうの傷みとそうでない傷の例は、民法 第621条の「通常の使用及び収益によって生じた損耗並びに経年変化を除く」に、国土交通省「原状回復をめぐるトラブルとガイドライン」の例を当てたもの。
// 人の名前・金額は作り話。一人ずつの相談は答えにしない。乱数 R は呼ぶ回数が毎回同じになるように使う（sort の比較の中では引かない）。
// KINDS・言い回しの並びは最後に足すだけにする（並べ替え・削除をすると過去の日の問題が変わる）。
(function (root) {
  "use strict";
  const LV = ["やさしい", "ふつう", "むずかしい"];
  const CIV = "https://laws.e-gov.go.jp/law/129AC0000000089";
  const SKK = "https://laws.e-gov.go.jp/law/403AC0000000090";

  // 出典（画面の「なぜ」に出す）
  const SRC = {
    m606: ["民法 第606条（賃貸人による修繕等）", CIV],
    m6072: ["民法 第607条の2（賃借人による修繕）", CIV],
    m608: ["民法 第608条（賃借人による費用の償還請求）", CIV],
    m611: ["民法 第611条（賃借物の一部滅失等による賃料の減額等）", CIV],
    m612: ["民法 第612条（賃借権の譲渡及び転貸の制限）", CIV],
    m614: ["民法 第614条（賃料の支払時期）", CIV],
    m617: ["民法 第617条（期間の定めのない賃貸借の解約の申入れ）", CIV],
    m621: ["民法 第621条（賃借人の原状回復義務）", CIV],
    m6222: ["民法 第622条の2（敷金）", CIV],
    s26: ["借地借家法 第26条（建物賃貸借契約の更新等）", SKK],
    s27: ["借地借家法 第27条（解約による建物賃貸借の終了）", SKK],
    s28: ["借地借家法 第28条（建物賃貸借契約の更新拒絶等の要件）", SKK],
    s30: ["借地借家法 第30条（強行規定）", SKK],
    s32: ["借地借家法 第32条（借賃増減請求権）", SKK],
  };

  // 2段目「これは、どの決まり？」の5つ
  const GROUPS = {
    naosu: { name: "こわれたら、だれが直す？", sub: "修繕と費用" },
    modosu: { name: "出るときの原状回復", sub: "ふつうの傷みは入らない" },
    shiki: { name: "敷金", sub: "いつ・いくら返る" },
    yachin: { name: "家賃", sub: "支払い・減る・上げる" },
    owari: { name: "更新と解約", sub: "通知・申入れ・特約・又貸し" },
  };
  const GRP_WHY = {
    naosu: "使うのに必要な修繕は大家の義務です（民法 第606条）。借りた人が直せるときは第607条の2、かかった費用は第608条です。",
    modosu: "出るときは、借りたあとの傷をもとにもどします。ただし、ふつうに使った傷みと古くなった分は除きます（民法 第621条）。",
    shiki: "敷金は、部屋を返したときに、未払いの家賃などを引いた残りを返します（民法 第622条の2）。",
    yachin: "家賃は特に決めがなければ毎月末払い（民法 第614条）。使えない部分があれば減り（第611条）、上げ下げは借地借家法 第32条です。",
    owari: "更新しない通知は満了の1年前から6か月前まで（借地借家法 第26条）。大家からの解約は6か月と正当の事由がいります（第27条・第28条）。",
  };

  // part:ri:begin（shared-workflows の template/parts/data/ri.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  const ri = (R, a, b) => a + Math.floor(R() * (b - a + 1));
  // part:ri:end
  // part:shuffle:begin（shared-workflows の template/parts/data/shuffle.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function shuffle(R, a) { const b = a.slice(); for (let i = b.length - 1; i > 0; i--) { const j = ri(R, 0, i); [b[i], b[j]] = [b[j], b[i]]; } return b; }
  // part:shuffle:end
  // part:pickN:begin（shared-workflows の template/parts/data/pickN.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function pickN(R, a, n) { return shuffle(R, a).slice(0, n); }
  // part:pickN:end
  const MEDIA = { naosu: "修繕", modosu: "原状回復", shiki: "敷金", yachin: "家賃", owari: "更新・解約" };
  const WHO = ["Aさん", "Bさん", "Cさん", "Dさん"];
  const nOpt = (lv) => (lv === 0 ? 3 : 4);
  // 数の選び肢は、正解が大きさの順のどこにでも来るようにえらぶ。上と下に同じ数のまちがいを作ると正解がいつも真ん中になり、真ん中を選ぶだけで当たる（2026-12-22 おもしろさの見直し：4択で最大 89%）
  const numOf = (o) => { const ms = String(o).replace(/(\d),(?=\d{3})/g, "$1").match(/-?\d+(?:\.\d+)?万?/g); return !ms || ms.length !== 1 ? NaN : ms[0].endsWith("万") ? parseFloat(ms[0]) * 1e4 : parseFloat(ms[0]); };
  function choose(R, lv, ans, pool) {
    const cand = [...new Set(pool)].filter((x) => x !== ans), k = nOpt(lv) - 1, a = numOf(ans), v = cand.map(numOf);
    let wrong;
    if (!isNaN(a) && cand.length > k && v.every((x) => !isNaN(x)) && new Set(v).size === v.length && !v.includes(a)) {
      const lo = cand.filter((x, i) => v[i] < a), hi = cand.filter((x, i) => v[i] > a);
      const from = Math.max(0, k - hi.length), to = Math.min(k, lo.length), nl = from + (R() * (to - from + 1) | 0), nh = k - nl; // 正解より小さい選び肢の数を、できる範囲で同じ確率にする
      wrong = [...pickN(R, lo, nl), ...pickN(R, hi, nh)];
    } else wrong = pickN(R, cand, k);
    return shuffle(R, [ans, ...wrong]);
  }
  const yen = (n) => String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",") + "円";
  // 出るときの傷：0 はふつうの傷み・古くなった分（直さなくてよい）、1 は借りた人の不注意など（借りた人が直す）
  const WEAR = [
    ["家具を置いていた床のへこみ", 0, "床のへこみ（家具）"], ["日光で色があせた壁紙", 0, "壁紙の日焼け"], ["冷蔵庫の後ろの壁の黒ずみ（電気やけ）", 0, "冷蔵庫の後ろの黒ずみ"], ["ポスターをとめた画びょうの小さな穴", 0, "画びょうの穴"],
    ["タバコでできた床のこげあと", 1, "タバコのこげ"], ["こぼした飲み物を放っておいてできたカーペットのしみ", 1, "放っておいた飲み物のしみ"], ["引っ越しの荷物をぶつけてできた壁の穴", 1, "荷物をぶつけた壁の穴"], ["飼っていた猫がつけた柱の引っかき傷", 1, "猫の引っかき傷"],
  ];
  const NAOSANAI = "直さなくてよい（ふつうの傷み）", NAOSU = "借りた人が直す（費用を払う）";
  const BROKEN = ["備え付けのエアコンが古くなって動かない", "台所の水道の蛇口から水がもれる", "給湯器がこわれてお湯が出ない", "トイレの水が流れなくなった（使い方はふつう）"];
  const KINDS = [];
  const K = (id, lv, grp, media, name, look, key, why, src, make) => KINDS.push({ id, lv, grp, media, name, look, key, why, src, make });

  // ---- やさしい ----
  K("shuzen", 0, "naosu", "naosu", "修繕は大家の義務", "借りた人のせいでなければ、大家が直します。", "部屋を使うのに必要な修繕は、大家（貸した人）がします。",
    "賃貸人は、賃貸物の使用及び収益に必要な修繕をする義務を負います。借りた人のせいで必要になったときは別です（第606条第1項）。", ["m606"],
    (R, lv) => { const w = ri(R, 0, 3), k = ri(R, 0, BROKEN.length - 1), ans = "大家が直す", o = choose(R, lv, ans, ["借りた人が直す", "管理する人がいなければだれも直さない", "半分ずつ払って直す"]);
      return { q: `${WHO[w]}が借りている部屋で、${BROKEN[k]}。だれが直す？`, opts: o, ans, v: `${k}.${w}:${o.join(".")}`, a: { k } }; });
  K("tsujo", 0, "modosu", "modosu", "ふつうの傷みは直さない", "ふつうに住んでいてできる傷みは、原状回復に入りません。", "ふつうに使ってできた傷みと、古くなった分は、出るときに直さなくてよいです。",
    "原状回復の義務は、通常の使用及び収益によって生じた損耗と経年変化を除いた損傷についてです（第621条）。", ["m621"],
    (R, lv) => { const w = ri(R, 0, 3), k = ri(R, 0, 3), ans = NAOSANAI, o = choose(R, lv, ans, [NAOSU, "大家と半分ずつ直す（費用も半分）", "敷金を全部わたす（返してもらわない）"]);
      return { q: `${WHO[w]}は部屋を出る。${WEAR[k][0]}がある。どうする？`, opts: o, ans, v: `${k}.${w}:${o.join(".")}`, a: { k } }; });
  K("kashitsu", 0, "modosu", "modosu", "不注意の傷は直す", "ふつうの使い方をこえた傷は、借りた人が直します。", "借りたあとに不注意などでつけた傷は、出るときに借りた人がもとにもどします。",
    "賃借人は、受け取った後に生じた損傷（通常の損耗・経年変化を除く）を、賃貸借が終わったときに原状に復する義務を負います（第621条）。", ["m621"],
    (R, lv) => { const w = ri(R, 0, 3), k = ri(R, 4, 7), ans = NAOSU, o = choose(R, lv, ans, [NAOSANAI, "大家が全部直す（借りた人は払わない）", "次に住む人が直す（入る前に）"]);
      return { q: `${WHO[w]}は部屋を出る。${WEAR[k][0]}がある。どうする？`, opts: o, ans, v: `${k}.${w}:${o.join(".")}`, a: { k } }; });
  K("shikiItsu", 0, "shiki", "shiki", "敷金は部屋を返したら", "契約が終わり、部屋を返したときです。", "敷金は、契約が終わって部屋を返したときに、未払いの分などを引いた残りが返ります。",
    "賃貸人は、賃貸借が終わり、賃貸物の返還を受けたときに、敷金から賃借人の債務の額を引いた残りを返します（第622条の2第1項第1号）。", ["m6222"],
    (R, lv) => { const w = ri(R, 0, 3), y = ri(R, 2, 6), ans = "部屋を返したとき（残りを返す）", o = choose(R, lv, ans, ["契約した日の1年後（その日に返す）", "次の人が住んだとき（そのあと返す）", "返さなくてよい（大家のものになる）", "更新するたびに（少しずつ返す）"]);
      return { q: `${WHO[w]}は${y}年住んだ部屋を出る。入るときに大家にあずけた敷金は、いつ返る？`, opts: o, ans, v: `${y}.${w}:${o.join(".")}`, a: {} }; });
  K("tsukimatsu", 0, "yachin", "yachin", "家賃は毎月末", "契約に決めがないときの決まりです。", "家賃の払い方を契約で決めていないときは、建物は毎月末に払います。",
    "賃料は、動産・建物・宅地については毎月末に払います（第614条）。契約で別に決めていれば、その決めによります。", ["m614"],
    (R, lv) => { const w = ri(R, 0, 3), si = ri(R, 0, 1), what = ["部屋", "家"][si], ans = "毎月末", o = choose(R, lv, ans, ["毎月1日", "毎年末", "3か月ごと", "毎月15日"]);
      return { q: `${WHO[w]}の${what}の契約には、家賃をいつ払うか書いていない。民法では、いつ払う？`, opts: o, ans, v: `${si}.${w}:${o.join(".")}`, a: {} }; });
  K("matagashi", 0, "owari", "owari", "又貸しは大家の承諾がいる", "だまって人に貸すと、契約を解除されることがあります。", "借りている部屋をほかの人に又貸しするには、大家の承諾がいります。",
    "賃借人は、賃貸人の承諾を得なければ、賃借物を転貸することができません。違反して使わせたときは、大家は契約を解除できます（第612条）。", ["m612"],
    (R, lv) => { const w = ri(R, 0, 3), m = ri(R, 2, 6), ans = "大家の承諾がいる", o = choose(R, lv, ans, ["自由に貸してよい", "家賃を払っていればよい", "1か月までなら自由"]);
      return { q: `${WHO[w]}は${m}か月留守にするので、借りている部屋を友だちに又貸ししたい。どうなる？`, opts: o, ans, v: `${m}.${w}:${o.join(".")}`, a: { m } }; });

  // ---- ふつう ----
  K("wearWhich", 1, "modosu", "modosu", "どっちの傷？", "ふつうに住んでできたか、不注意でできたか。", "ふつうの傷み・古くなった分は直さなくてよい。不注意などでつけた傷は借りた人が直します。",
    "原状回復は、借りたあとの損傷から、通常の使用でできた損耗と経年変化を除いたものです（第621条）。", ["m621"],
    (R, lv) => { const w = ri(R, 0, 3), k = ri(R, 0, WEAR.length - 1), ans = WEAR[k][1] ? NAOSU : NAOSANAI, o = choose(R, lv, ans, [NAOSU, NAOSANAI, "大家と半分ずつ直す（費用も半分）", "敷金を全部わたす（返してもらわない）"]);
      return { q: `${WHO[w]}は5年住んだ部屋を出る。${WEAR[k][0]}がある。これは？`, opts: o, ans, v: `${k}.${w}:${o.join(".")}`, a: { k } }; });
  K("shikiGaku", 1, "shiki", "shiki", "敷金から未払いの家賃を引く", "返るのは、敷金から未払いの分を引いた残りです。", "敷金から、未払いの家賃など借りた人が払うべき額を引いた残りが返ります。",
    "賃貸人は、敷金の額から、賃貸借に基づいて生じた賃借人の金銭の債務の額を引いた残りを返します（第622条の2第1項）。", ["m6222"],
    (R, lv) => { const w = ri(R, 0, 3), S = [100000, 120000, 150000, 160000, 200000][ri(R, 0, 4)], U = ri(R, 3, 8) * 10000, ans = yen(S - U),
        o = choose(R, lv, ans, [yen(S), yen(S + U), yen(S - 2 * U), yen(U), yen(S - U - 10000)]);
      return { q: `${WHO[w]}は部屋を返した。敷金は${yen(S)}。払っていない家賃が${yen(U)}あり、部屋に直す所はない。敷金はいくら返る？`, opts: o, ans, v: `${S}.${U}.${w}:${o.join(".")}`, a: { S, U } }; });
  K("shikiWear", 1, "shiki", "shiki", "ふつうの傷みは敷金から引かない", "引けるのは、借りた人が直すべき分だけです。", "ふつうの傷みの費用は敷金から引けません。不注意の傷の費用は引けます。",
    "敷金から引けるのは賃借人の債務の額です（第622条の2）。原状回復は、通常の損耗と経年変化を除きます（第621条）。", ["m6222", "m621"],
    (R, lv) => { const w = ri(R, 0, 3), S = [100000, 120000, 150000, 180000][ri(R, 0, 3)], a = ri(R, 0, 3), b = ri(R, 4, 7), A = ri(R, 3, 6) * 10000, C = ri(R, 2, 5) * 10000, ans = yen(S - C),
        o = choose(R, lv, ans, [yen(S - A - C), yen(S - A), yen(S), yen(S - 2 * C), yen(S - C - 10000), yen(S - C + 10000)]);
      return { q: `${WHO[w]}が出た部屋に「${WEAR[a][2]}」（直すと${yen(A)}）と「${WEAR[b][2]}」（直すと${yen(C)}）。敷金${yen(S)}、ほかに払う分はない。いくら返る？`, opts: o, ans, v: `${S}.${a}.${b}.${A}.${C}.${w}:${o.join(".")}`, a: { S, a, b, A, C } }; });
  K("jibun", 1, "naosu", "naosu", "大家が直さないとき", "知らせたのに直さない・急ぐとき、借りた人が直せます。", "大家に知らせたのに相当の期間直さないときや、急ぐときは、借りた人が直してよいです。",
    "修繕が必要なのに、大家に知らせても相当の期間内に直さないとき、または急迫の事情があるときは、賃借人が修繕できます（第607条の2）。", ["m6072"],
    (R, lv) => { const w = ri(R, 0, 3), k = ri(R, 0, BROKEN.length - 1), m = ri(R, 1, 3), ans = "借りた人が直してよい", o = choose(R, lv, ans, ["大家が直すまで待つしかない", "部屋を出るしかない", "家賃を払わなくてよい", "直すと契約が終わる"]);
      return { q: `${WHO[w]}の部屋で${BROKEN[k]}。大家に知らせたが、${m}か月たっても直してくれない。どうなる？`, opts: o, ans, v: `${k}.${m}.${w}:${o.join(".")}`, a: { k, m } }; });
  K("hiyo", 1, "naosu", "naosu", "立てかえた修理代", "大家が払うはずの費用（必要費）は、すぐ請求できます。", "大家が払うべき修理代（必要費）を借りた人が出したときは、すぐに大家に請求できます。",
    "賃借人は、賃借物について賃貸人の負担に属する必要費を支出したときは、直ちにその償還を請求できます（第608条第1項）。", ["m608"],
    (R, lv) => { const w = ri(R, 0, 3), k = ri(R, 0, BROKEN.length - 1), c = ri(R, 2, 9) * 5000, ans = "すぐに大家に請求できる", o = choose(R, lv, ans, ["部屋を出るときまで請求できない", "請求できない", "半分だけ請求できる", "次の更新のときに請求できる"]);
      return { q: `${WHO[w]}の部屋で${BROKEN[k]}。急ぐので自分で直し、${yen(c)}払った（大家が払うべき修理）。この費用は？`, opts: o, ans, v: `${k}.${c}.${w}:${o.join(".")}`, a: { k, c } }; });
  K("genshu", 1, "yachin", "yachin", "使えない部分があれば家賃は減る", "借りた人のせいでなければ、使えない割合だけ減ります。", "部屋の一部が借りた人のせいでなく使えなくなったら、使えない割合に応じて家賃が減ります。",
    "賃借物の一部が使えなくなり、それが賃借人のせいでないときは、賃料は使えない部分の割合に応じて減額されます（第611条第1項）。", ["m611"],
    (R, lv) => { const w = ri(R, 0, 3), k = ri(R, 0, 2), what = ["上の階からの雨もりで、1部屋が使えなくなった", "大家の工事の都合で、1部屋が使えなくなった", "地震で天井がこわれ、1部屋が使えなくなった"][k], ans = "使えない割合に応じて減る",
        o = choose(R, lv, ans, ["変わらない", "全部払わなくてよい", "大家が決めた額になる", "次の月から2倍になる"]);
      return { q: `${WHO[w]}の部屋（同じ広さの3部屋）で、${what}（${WHO[w]}のせいではない）。家賃は？`, opts: o, ans, v: `${k}.${w}:${o.join(".")}`, a: { k } }; });
  K("koshin", 1, "owari", "owari", "通知がなければ更新", "期間が終わる1年前〜6か月前に何も言わなければ…", "期間の満了の1年前から6か月前までに更新しない通知がなければ、同じ条件で更新したとみなされます。",
    "期間の定めがある建物の賃貸借で、満了の1年前から6か月前までに更新しない旨などの通知をしなかったときは、同じ条件で更新したとみなされます（借地借家法 第26条第1項）。", ["s26"],
    (R, lv) => { const w = ri(R, 0, 3), y = ri(R, 2, 3), ans = "同じ条件で更新したとみなされる", o = choose(R, lv, ans, ["契約が終わって出ていく", "家賃が上がって更新される", "大家が自由に決める", "1か月ごとの契約になる"]);
      return { q: `${WHO[w]}の部屋の契約は${y}年。期間が終わる1年前から6か月前まで、大家も${WHO[w]}も何も知らせなかった。どうなる？`, opts: o, ans, v: `${y}.${w}:${o.join(".")}`, a: { y } }; });
  K("kaiyaku3", 1, "owari", "owari", "期間の決めがないとき：借りた人からは3か月", "民法の決まりでは、申入れから3か月で終わります。", "期間を決めていない建物の賃貸借は、借りた人が解約を申し入れると3か月で終わります。",
    "期間を定めなかった賃貸借は、いつでも解約の申入れができ、建物は申入れの日から3か月で終わります（第617条第1項第2号）。大家からの申入れは借地借家法 第27条で6か月です。", ["m617", "s27"],
    (R, lv) => { const w = ri(R, 0, 3), m = ri(R, 1, 12), ans = "3か月", o = choose(R, lv, ans, ["1か月", "6か月", "1年", "すぐ"]);
      return { q: `${WHO[w]}の部屋の契約は期間の決めがない（ほかの決めもない）。${m}月1日に${WHO[w]}から解約を申し入れた。申入れから何か月で終わる？`, opts: o, ans, v: `${m}.${w}:${o.join(".")}`, a: { m } }; });
  K("ownerKaiyaku", 1, "owari", "owari", "大家からの解約は6か月", "大家から申し入れたときは、民法の3か月より長い。", "大家から建物の賃貸借の解約を申し入れたときは、申入れの日から6か月で終わります（正当の事由もいります）。",
    "建物の賃貸人が解約の申入れをしたときは、申入れの日から6か月で終わります（借地借家法 第27条第1項）。申入れには正当の事由がいります（第28条）。", ["s27", "s28"],
    (R, lv) => { const w = ri(R, 0, 3), m = ri(R, 1, 12), ans = "6か月", o = choose(R, lv, ans, ["1か月", "3か月", "1年", "すぐ"]);
      return { q: `${WHO[w]}の部屋の契約は期間の決めがない。${m}月1日に大家から解約の申入れがあった（正当の事由はあるとする）。申入れから何か月で終わる？`, opts: o, ans, v: `${m}.${w}:${o.join(".")}`, a: { m } }; });

  // ---- むずかしい ----
  K("genshuGaku", 2, "yachin", "yachin", "減った家賃を計算する", "使えない割合だけ、家賃から引きます。", "使えない部分の割合だけ家賃が減ります。使えない部分が全体のN分の1なら、家賃のN分の1を引きます。",
    "賃借物の一部が賃借人のせいでなく使えなくなったときは、賃料は使えない部分の割合に応じて減額されます（第611条第1項）。", ["m611"],
    (R, lv) => { const w = ri(R, 0, 3), X = [60000, 72000, 84000, 96000, 120000][ri(R, 0, 4)], n = [2, 3, 4][ri(R, 0, 2)], ans = yen(X - X / n),
        o = choose(R, lv, ans, [yen(X), yen(X / n), yen(X - X / (n + 1)), yen(X - X / n - 5000), yen(X - X / n + 5000)]);
      return { q: `${WHO[w]}の家賃は月${yen(X)}。同じ広さの${n}部屋のうち1部屋が、雨もりで1か月まるごと使えなかった（${WHO[w]}のせいではない）。その月の家賃は？`, opts: o, ans, v: `${X}.${n}.${w}:${o.join(".")}`, a: { X, n } }; });
  K("tokuyaku", 2, "owari", "owari", "借りた人に不利な特約", "借地借家法の決まりより借りた人に不利な特約は無効です。", "大家からの解約を6か月より短くするような、借りた人に不利な特約は無効です。",
    "借地借家法の建物賃貸借の節の規定に反する特約で、建物の賃借人に不利なものは無効です（第30条）。大家からの解約は6か月です（第27条）。", ["s30", "s27"],
    (R, lv) => { const w = ri(R, 0, 3), m = ri(R, 1, 2), ans = "特約は無効で、6か月で終わる", o = choose(R, lv, ans, [`特約どおり${m}か月で終わる`, "特約は無効で、3か月で終わる", "契約全部が無効になる", "特約どおり、すぐ終わる"]);
      return { q: `${WHO[w]}の契約に「大家からの解約は${m}か月前に言えばよい」という特約がある。大家が解約を申し入れた（正当の事由はある）。どうなる？`, opts: o, ans, v: `${m}.${w}:${o.join(".")}`, a: { m } }; });
  K("seito", 2, "owari", "owari", "大家の更新拒絶には正当の事由", "大家が「更新しない」と言うには、正当の事由がいります。", "大家が更新しない通知をするには、双方の事情や立ち退き料の申出などを見て、正当の事由がいります。",
    "大家による更新しない通知や解約の申入れは、双方が建物を使う必要などを考えて、正当の事由があると認められる場合でなければできません（借地借家法 第28条）。", ["s28", "s26"],
    (R, lv) => { const w = ri(R, 0, 3), k = ri(R, 0, 2), why = ["なんとなく別の人に貸したい", "家賃をもっと高くしたい人がいる", "理由は言わない"][k], ans = "正当の事由がなければできない",
        o = choose(R, lv, ans, ["大家ならいつでもできる", "1年前に言えばできる", "家賃を1か月分返せばできる", "借りた人が同意しなければ絶対できない"]);
      return { q: `${WHO[w]}の契約の期間がもうすぐ終わる。大家は「${why}」と、更新しないと通知した。どうなる？`, opts: o, ans, v: `${k}.${w}:${o.join(".")}`, a: { k } }; });
  K("zoka", 2, "yachin", "yachin", "値上げで話がまとまらないとき", "裁判で決まるまでは、自分が相当と思う額でよい。", "家賃の値上げで話がまとまらないときは、裁判で決まるまで、借りた人が相当と思う額を払えばよいです。",
    "増額の協議が調わないときは、請求を受けた人は、増額を正当とする裁判が確定するまで、相当と認める額を払えばよいです。不足があれば年1割の利息をつけて払います（借地借家法 第32条第2項）。", ["s32"],
    (R, lv) => { const w = ri(R, 0, 3), X = ri(R, 6, 10) * 10000, Y = X + ri(R, 1, 3) * 5000, ans = "自分が相当と思う額を払えばよい",
        o = choose(R, lv, ans, [`すぐ${yen(Y)}を払う`, "家賃を払わなくてよい", "部屋を出なければならない", "大家が決めた額を払う"]);
      return { q: `${WHO[w]}の家賃は${yen(X)}。大家から${yen(Y)}への値上げを求められたが、話がまとまらない。裁判で決まるまでは？`, opts: o, ans, v: `${X}.${Y}.${w}:${o.join(".")}`, a: { X, Y } }; });
  K("jutou", 2, "shiki", "shiki", "敷金を家賃に回してとは言えない", "敷金を家賃に回せるのは大家の側だけです。", "家賃を払えないとき、借りた人から「敷金を家賃に回して」とは言えません。大家は回せます。",
    "賃借人が債務を払わないとき、賃貸人は敷金をその弁済に充てられます。賃借人から敷金を充てるよう請求することはできません（第622条の2第2項）。", ["m6222"],
    (R, lv) => { const w = ri(R, 0, 3), S = [100000, 120000, 150000][ri(R, 0, 2)], X = ri(R, 6, 9) * 10000, ans = "借りた人からは求められない",
        o = choose(R, lv, ans, ["借りた人から求めれば、そうなる", "大家は必ずそうしなければならない", "敷金は家賃より先に返る", "敷金の半分だけ回せる"]);
      return { q: `${WHO[w]}は今月の家賃${yen(X)}を払えない。大家に「あずけた敷金${yen(S)}から引いて」と言った。どうなる？`, opts: o, ans, v: `${S}.${X}.${w}:${o.join(".")}`, a: { S, X } }; });
  K("shikiAll", 2, "shiki", "shiki", "敷金の残りを計算する", "未払いの家賃と、借りた人が直す分だけを引きます。", "敷金から、未払いの家賃と、不注意の傷を直す費用を引きます。ふつうの傷みの費用は引きません。",
    "敷金から賃借人の債務の額を引いた残りを返します（第622条の2）。原状回復には、通常の損耗と経年変化は入りません（第621条）。", ["m6222", "m621"],
    (R, lv) => { const w = ri(R, 0, 3), S = [150000, 160000, 180000, 200000][ri(R, 0, 3)], U = ri(R, 2, 6) * 10000, a = ri(R, 0, 3), b = ri(R, 4, 7), A = ri(R, 2, 4) * 10000, C = ri(R, 1, 4) * 10000, ans = yen(S - U - C),
        o = choose(R, lv, ans, [yen(S - U - A - C), yen(S - U), yen(S - C), yen(S - U - A), yen(S), yen(S - U - C - 10000)]);
      return { q: `${WHO[w]}の敷金${yen(S)}・未払い家賃${yen(U)}・「${WEAR[a][2]}」（直すと${yen(A)}）・「${WEAR[b][2]}」（直すと${yen(C)}）。返る額は？`, opts: o, ans, v: `${S}.${U}.${a}.${b}.${A}.${C}.${w}:${o.join(".")}`, a: { S, U, a, b, A, C } }; });
  K("tsuchi", 2, "owari", "owari", "更新しない通知の時期", "期間が終わる1年前から6か月前まで。", "更新しないなら、期間の満了の1年前から6か月前までの間に相手に通知します。",
    "期間の定めがある建物の賃貸借で、更新しない旨の通知は、期間の満了の1年前から6か月前までの間にします（借地借家法 第26条第1項）。", ["s26"],
    (R, lv) => { const w = ri(R, 0, 3), y = ri(R, 2, 3), si = ri(R, 0, 1), who = si ? "大家" : WHO[w], ans = "満了の1年前から6か月前まで",
        o = choose(R, lv, ans, ["満了の1か月前まで", "満了の3か月前まで", "満了の日まで", "満了の2年前から1年前まで"]);
      return { q: `${WHO[w]}の部屋の契約は${y}年。${who}が「期間が終わったら更新しない」と通知するなら、いつまでにする？`, opts: o, ans, v: `${y}.${si}.${w}:${o.join(".")}`, a: { y, si } }; });

  const BY = Object.fromEntries(KINDS.map((k) => [k.id, k]));
  const kindsOf = (lv) => KINDS.filter((k) => k.lv === lv).map((k) => k.id);
  // part:seedOf:begin（shared-workflows の template/parts/data/seedOf.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function seedOf(str) { let h = 2166136261; for (const ch of String(str)) { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); } return h >>> 0; }
  // part:seedOf:end
  // part:rng:begin（shared-workflows の template/parts/data/rng.js の写し。ここでは直さない。node scripts/sync-template.mjs で写す）
  function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  // part:rng:end
  function make(tag) {
    const [kind] = String(tag).split("|"), k = Object.prototype.hasOwnProperty.call(BY, kind) ? BY[kind] : null;
    if (!k) return null;
    const p = k.make(rng(seedOf(tag)), k.lv);
    return { tag, kind, lv: k.lv, name: k.name, look: k.look, key: k.key, why: k.why, grp: k.grp, gwhy: GRP_WHY[k.grp], media: MEDIA[k.media], type: "act", rev: false, src: k.src.map((s) => SRC[s]), ...p };
  }
  const keyOf = (P) => `${P.kind}:${P.q}:${P.opts.slice().sort().join("/")}`;
  function dailyTags(date) {
    const R = rng(seedOf("day:" + date)), e = pickN(R, kindsOf(0), 2), n = pickN(R, kindsOf(1), 2), h = pickN(R, kindsOf(2), 1);
    return [...e, ...n, ...h].map((id, i) => `${id}|${date}:d${i}`);
  }
  function hardOld(date) {
    const dh = dailyTags(date)[4].split("|")[0], R = rng(seedOf("hard:" + date)), h = pickN(R, kindsOf(2).filter((x) => x !== dh), 3);
    return h.map((id, i) => `${id}|${date}:h${i}`);
  }
  // 2026-12-10 からの上級は、前の日の上級に出た種類を出さず、前の2日に出ていない種類を先に選ぶ（それより前の日は変えない）。
  // むずかしいの種類は7つで、前のやり方では上級の44%が前の日の上級と同じ種類だった（2026-12-16 磨く回）。
  const NEW_HARD = "2026-12-10", hmemo = {};
  const dayAdd = (date, n) => new Date(Date.parse(date + "T00:00:00Z") + n * 864e5).toISOString().slice(0, 10);
  function hardTags(date) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(date)) || isNaN(Date.parse(date)) || date < NEW_HARD) return hardOld(date);
    if (hmemo[date]) return hmemo[date].slice();
    let d = NEW_HARD; while (hmemo[d] && d < date) d = dayAdd(d, 1); // 覚えている日の次から、1日ずつ作る（前の日を呼び返さない）
    for (; d <= date; d = dayAdd(d, 1)) {
      const kOf = (x) => (x < NEW_HARD ? hardOld(x) : hmemo[x]).map((t) => t.split("|")[0]);
      const y1 = new Set(kOf(dayAdd(d, -1))), y2 = new Set(kOf(dayAdd(d, -2)));
      const dh = dailyTags(d)[4].split("|")[0], R = rng(seedOf("hard:" + d));
      const pool = shuffle(R, kindsOf(2).filter((x) => x !== dh && !y1.has(x))); // 7種類−今日の1−前の日の3 で、いつも3つ以上残る
      const h = [...pool.filter((x) => !y2.has(x)), ...pool.filter((x) => y2.has(x))].slice(0, 3);
      hmemo[d] = h.map((id, i) => `${id}|${d}:h${i}`);
    }
    return hmemo[date].slice();
  }
  const CKM = { KINDS, BY, GROUPS, GRP_WHY, LV, SRC, MEDIA, WEAR, BROKEN, kindsOf, seedOf, rng, make, keyOf, dailyTags, hardTags, pickN };
  if (typeof module !== "undefined" && module.exports) module.exports = CKM; else root.CKM = CKM;
})(typeof self !== "undefined" ? self : this);
