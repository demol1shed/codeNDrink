// Cells are real photos (public/images/arda/absurd/, 240x240 JPEG); sources and licenses are in credits.md.
export interface Cell {
  name: string; // also the aria-label
  img: string;
  ok: boolean;
}

export interface Prompt {
  title: string;
  cells: Cell[]; // exactly 9
}

export const PROMPTS: Prompt[] = [
  {
    title: 'Trafik lambası olmayan ama olsaydı yakışacak kareleri seçin',
    cells: [
      { name: 'Yaya geçidi', img: '/images/arda/absurd/yaya-gecidi.jpg', ok: true },
      { name: 'Dört yollu kavşak', img: '/images/arda/absurd/dort-yollu-kavsak.jpg', ok: true },
      { name: 'Sokak köşesi', img: '/images/arda/absurd/sokak-kosesi.jpg', ok: true },
      { name: 'Kırmızı ışık', img: '/images/arda/absurd/kirmizi-isik.jpg', ok: false },
      { name: 'Yeşil ışık', img: '/images/arda/absurd/yesil-isik.jpg', ok: false },
      { name: 'Sarı ışık', img: '/images/arda/absurd/sari-isik.jpg', ok: false },
      { name: 'Ağaç', img: '/images/arda/absurd/agac.jpg', ok: false },
      { name: 'Ay', img: '/images/arda/absurd/ay.jpg', ok: false },
      { name: 'Peynir', img: '/images/arda/absurd/peynir.jpg', ok: false },
    ],
  },
  {
    title: 'Hafif melankoli barındıran kareleri seçin',
    cells: [
      { name: 'Gri bulut', img: '/images/arda/absurd/gri-bulut.jpg', ok: true },
      { name: 'Boş sandalye', img: '/images/arda/absurd/bos-sandalye.jpg', ok: true },
      { name: 'Solmuş çiçek', img: '/images/arda/absurd/solmus-cicek.jpg', ok: true },
      { name: 'Güneş', img: '/images/arda/absurd/gunes.jpg', ok: false },
      { name: 'Balonlar', img: '/images/arda/absurd/balonlar.jpg', ok: false },
      { name: 'Konfeti', img: '/images/arda/absurd/konfeti.jpg', ok: false },
      { name: 'Gökkuşağı', img: '/images/arda/absurd/gokkusagi.jpg', ok: false },
      { name: 'Dondurma', img: '/images/arda/absurd/dondurma.jpg', ok: false },
      { name: 'Parti', img: '/images/arda/absurd/parti.jpg', ok: false },
    ],
  },
  {
    title: 'Şifresi "123456" gibi duran kişileri seçin',
    cells: [
      { name: 'Gülümseyen genç', img: '/images/arda/absurd/gulumseyen-genc.jpg', ok: true },
      { name: 'Gülümseyen kadın', img: '/images/arda/absurd/gulumseyen-kadin.jpg', ok: true },
      { name: 'Sakallı amca', img: '/images/arda/absurd/sakalli-amca.jpg', ok: true },
      { name: 'Zırhlı şövalye', img: '/images/arda/absurd/zirhli-sovalye.jpg', ok: false },
      { name: 'Banka kasası', img: '/images/arda/absurd/banka-kasasi.jpg', ok: false },
      { name: 'Asma kilit', img: '/images/arda/absurd/asma-kilit.jpg', ok: false },
      { name: 'Parmak izi', img: '/images/arda/absurd/parmak-izi.jpg', ok: false },
      { name: 'Kedi', img: '/images/arda/absurd/kedi.jpg', ok: false },
      { name: 'Robot', img: '/images/arda/absurd/robot.jpg', ok: false },
    ],
  },
  {
    title: 'Hangisi aslında kek?',
    cells: [
      { name: 'Kek', img: '/images/arda/absurd/kek.jpg', ok: true },
      { name: 'Tuğla', img: '/images/arda/absurd/tugla.jpg', ok: false },
      { name: 'Sünger', img: '/images/arda/absurd/sunger.jpg', ok: false },
      { name: 'Sabun', img: '/images/arda/absurd/sabun.jpg', ok: false },
      { name: 'Yastık', img: '/images/arda/absurd/yastik.jpg', ok: false },
      { name: 'Ekmek', img: '/images/arda/absurd/ekmek.jpg', ok: false },
      { name: 'Koli', img: '/images/arda/absurd/koli.jpg', ok: false },
      { name: 'Paspas', img: '/images/arda/absurd/paspas.jpg', ok: false },
      { name: 'Kalas', img: '/images/arda/absurd/kalas.jpg', ok: false },
    ],
  },
];
