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
br57 sad:.7|br64 dead:.7,tired:.5|bl55 funny:1|bl58 surprised:1|bl68 funny:1|bl94 cool:1|bl99 proud:1|bl123 proud:1|bl137 tired:.8|bl139 noob:1
p/2_0 cool:.6,happy:.5|p/2_1 cool:.4|p/2_2 music:.8,funny:.5|p/2_3 idea:1|p/2_4 ok:.6,you:.6|p/2_5 hype:1|p/2_6 hungry:.6,happy:.4|p/2_7 cool:.6,funny:.4|p/2_8 question:1|p/2_9 cool:.3|p/2_10 sorry:.5,funny:.5|p/2_11 proud:1|p/2_12 happy:.5|p/2_13 music:1|p/2_14 surprised:1|p/2_15 morning:.8,tired:.4
p/9_0 proud:.6,happy:.5|p/9_1 happy:.6|p/9_2 ok:1|p/9_3 proud:.9|p/9_4 funny:1|p/9_5 happy:.6|p/9_6 happy:.4|p/9_7 love:.6|p/9_8 surprised:1|p/9_9 love:.4|p/9_10 surprised:.9|p/9_11 angry:1|p/9_12 bored:1|p/9_13 angry:1|p/9_14 surprised:.8|p/9_15 cool:1|p/9_16 proud:.5,question:.5|p/9_17 dunno:1|p/9_18 tired:.6|p/9_19 hello:1|p/9_20 funny:.5|p/9_21 love:.8|p/9_22 happy:.6|p/9_23 question:.8|p/9_24 question:.7|p/9_25 idea:1|p/9_26 goodnight:1,tired:.6|p/9_27 bruh:.6|p/9_28 funny:.7|p/9_29 cool:.3|p/9_30 funny:.6,happy:.4|p/9_31 question:.4,sorry:.4|p/9_32 gaming:.8|p/9_33 gaming:1|p/9_34 happy:.4|p/9_35 proud:.8|p/9_36 surprised:.7|p/9_37 sorry:.5|p/9_38 surprised:.6|p/9_39 dunno:.5|p/9_40 happy:.4|p/9_41 idea:.8|p/9_42 hype:.7|p/9_43 happy:.5,funny:.3|p/9_44 question:.7|p/9_45 music:.7|p/9_46 hello:.8|p/9_47 hello:.6|p/9_48 idea:.8|p/9_49 hungry:1|p/9_50 question:.4|p/9_51 hungry:.7,love:.3|p/9_52 funny:.5|p/9_53 happy:.4|p/9_54 stress:1|p/9_55 mystery:1|p/9_56 surprised:.6|p/9_57 happy:.4|p/9_58 happy:.3|p/9_59 goodnight:.8|p/9_60 you:1|p/9_61 music:.6|p/9_62 you:.8|p/9_63 love:1
p/10_0 ok:1|p/10_1 music:.6,cool:.5|p/10_2 question:1|p/10_3 cool:1|p/10_4 angry:.6,hype:.5|p/10_5 surprised:1|p/10_6 funny:1|p/10_7 kiss:1|p/10_8 angry:1|p/10_9 mystery:.6|p/10_10 tired:1,bored:.5|p/10_11 dunno:1|p/10_12 gaming:1,you:.4|p/10_13 stress:1|p/10_14 mystery:1|p/10_15 love:.8,happy:.4
p/11_0 happy:.6,cool:.4|p/11_1 funny:.6,cool:.5|p/11_2 tired:1|p/11_3 cool:1,ok:.5|p/11_4 surprised:1|p/11_5 angry:1|p/11_6 bored:.7,tired:.4|p/11_7 funny:1|p/11_8 question:.7,idea:.6|p/11_9 dunno:1|p/11_10 stress:1|p/11_11 mystery:1|p/11_12 gaming:1|p/11_13 goodnight:1|p/11_14 you:1|p/11_15 love:1`;

export const EXTRAS = RAW.trim().split(/[|\n]/).map((s) => {
  const [id, w] = s.trim().split(' ');
  return { id, int: Object.fromEntries(w.split(',').map((kv) => { const [k, v] = kv.split(':'); return [k, +v]; })) };
});
