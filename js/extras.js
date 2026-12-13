// Stickers bonus découpés dans tes planches de stickers (tools/cut-extras.py -> assets/extra/<id>.webp).
// Chaque entrée : id puis intentions (mêmes intentions que lexicon.js) avec leur poids.
// Ils apparaissent quand le message déclenche l'une de ces intentions, et dans « Tous les Bimoji ».
const RAW = `
a0 ok:1,cool:.5,congrats:.5|a1 congrats:1|a2 proud:1,ok:.6|a3 proud:1|a4 cool:.6,happy:.5|a5 proud:.9,cool:.8|a6 funny:1|a7 funny:.7,happy:.6
a8 cool:.4|a9 bro:1|a10 cool:.5,mystery:.4|a11 surprised:.8,question:.6|a12 cool:.4|a13 question:.5,bored:.5|a14 angry:.8|a15 angry:.7,hype:.6
a16 cool:.5|a17 dead:1|a18 cool:.4|a19 love:.8|a20 cool:.6|a21 love:.6,cool:.6|a22 cool:1|a23 question:1|a24 question:.5,cool:.3|a25 ok:1
a26 no:1|a27 ok:.8|a28 love:1|a29 love:.7|a30 angry:.7|a31 bruh:1|a32 goodnight:1,tired:.8|a33 sad:1|a34 surprised:1|a35 bruh:.6,mystery:.5
a36 proud:.9|a37 tired:.6,cool:.4|a38 dead:.9|a39 cool:.4,happy:.4|a40 sad:.8|a41 angry:1|a42 angry:1,hype:.5|a43 mystery:.7|a44 angry:1,stress:.7
a45 stress:1|a46 tired:.7|a47 hungry:.4|a48 cool:.7|a49 cool:1|a50 hello:.5,cool:.6|a51 ok:1,congrats:.7|a52 love:1|a53 kiss:1|a54 question:.7,love:.4
a55 question:.7|a56 idea:1|a57 happy:.6|a58 dunno:.8|a59 dunno:1|a60 cool:.5,kiss:.3|a61 hello:1|a62 you:1|a63 funny:1|a64 funny:1
a65 stress:.6,sad:.4|a66 bored:.6,question:.4|a67 question:.6|a68 dunno:1|a69 love:.9|a70 angry:.6,mystery:.6|a71 mystery:1|a72 mystery:.4|a73 gaming:1|a74 gaming:1
a75 gaming:.8|a76 hungry:.4,party:.4|a77 mystery:.8|a78 cool:1|a79 money:1|a80 cool:.5|a81 proud:1|a82 proud:1|a83 bro:1,proud:.6|a84 cool:.3
a85 bro:.6,ok:.5|a86 cool:.4|a87 proud:.8|a88 hype:1|a89 cool:.3|a90 proud:1|a91 cool:.7,tired:.4|a92 love:1|a93 happy:.5|a94 sad:1
a95 hype:1|a96 gaming:.9|a97 gaming:.8|a98 tired:.6,gaming:.5|a99 cool:.3|a100 sus:1|a101 surprised:.8|a102 question:.5|a103 question:1|a104 tired:.6
a105 goodnight:1|a106 cool:.3|a107 gaming:.7|a108 thanks:1|a109 love:.6|a110 cool:.8|a111 cool:.4|a112 cool:.6,hello:.4|a113 angry:.8|a114 question:.6
a115 love:1|a116 happy:.4|a117 angry:.4,mystery:.5|a118 you:1|a119 sad:1|a122 funny:.3|a123 gaming:.7|a124 mystery:.6|a125 proud:.4|a126 mystery:1
a127 tired:.5,goodnight:.5|a128 congrats:.8,hype:.8|a129 love:.5,sorry:.6|a130 angry:.6,mystery:.6|a132 question:1
br1 dead:1|br3 hype:1|br6 dunno:.6|br7 ok:1|br14 dead:.8|br22 love:.7|br25 proud:1|br34 gaming:.6|br37 angry:.7|br55 congrats:1
br57 sad:.7|br64 dead:.7,tired:.5|bl55 funny:1|bl58 surprised:1|bl68 funny:1|bl94 cool:1|bl99 proud:1|bl123 proud:1|bl137 tired:.8|bl139 noob:1`;

export const EXTRAS = RAW.trim().split(/[|\n]/).map((s) => {
  const [id, w] = s.trim().split(' ');
  return { id, int: Object.fromEntries(w.split(',').map((kv) => { const [k, v] = kv.split(':'); return [k, +v]; })) };
});
