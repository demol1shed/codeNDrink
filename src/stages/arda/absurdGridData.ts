// Cells are drawn as tiny inline SVG scenes (viewBox 0 0 100 100): no external images.
export type Shape =
  | ['c', number, number, number, string] // circle: cx, cy, r, fill
  | ['r', number, number, number, number, string] // rect: x, y, w, h, fill
  | ['x', number, number, string, number, string]; // text: x, y, text, size, fill

export interface Cell {
  name: string; // also the aria-label
  bg: string;
  shapes: Shape[];
  ok: boolean;
}

export interface Prompt {
  title: string;
  cells: Cell[]; // exactly 9
}

const light = (lamp: Shape): Cell['shapes'] => [
  ['r', 46, 60, 8, 40, '#475569'],
  ['r', 34, 5, 32, 56, '#1f2937'],
  lamp,
];

const person = (extra: Shape[], body = '#64748b'): Shape[] => [
  ['c', 50, 35, 16, '#fcd34d'],
  ['r', 30, 55, 40, 40, body],
  ...extra,
];

export const PROMPTS: Prompt[] = [
  {
    title: 'Trafik lambası olmayan ama olsaydı yakışacak kareleri seçin',
    cells: [
      { name: 'Boş direk', bg: '#e2e8f0', shapes: [['r', 0, 70, 100, 30, '#334155'], ['r', 46, 15, 8, 60, '#475569']], ok: true },
      { name: 'Dört yollu kavşak', bg: '#94a3b8', shapes: [['r', 0, 40, 100, 20, '#334155'], ['r', 40, 0, 20, 100, '#334155']], ok: true },
      { name: 'Yaya geçidi', bg: '#334155', shapes: [['r', 15, 20, 14, 60, '#f8fafc'], ['r', 43, 20, 14, 60, '#f8fafc'], ['r', 71, 20, 14, 60, '#f8fafc']], ok: true },
      { name: 'Kırmızı ışık', bg: '#e2e8f0', shapes: light(['c', 50, 20, 9, '#ef4444']), ok: false },
      { name: 'Yeşil ışık', bg: '#e2e8f0', shapes: light(['c', 50, 48, 9, '#22c55e']), ok: false },
      { name: 'Sarı ışık', bg: '#e2e8f0', shapes: light(['c', 50, 34, 9, '#facc15']), ok: false },
      { name: 'Ağaç', bg: '#bae6fd', shapes: [['r', 45, 55, 10, 40, '#78350f'], ['c', 50, 38, 26, '#16a34a']], ok: false },
      { name: 'Ay', bg: '#1e293b', shapes: [['c', 50, 50, 28, '#fef9c3']], ok: false },
      { name: 'Peynir', bg: '#fde68a', shapes: [['r', 20, 35, 60, 35, '#f59e0b'], ['c', 38, 50, 6, '#fbbf24'], ['c', 62, 56, 5, '#fbbf24']], ok: false },
    ],
  },
  {
    title: 'Hafif melankoli barındıran kareleri seçin',
    cells: [
      { name: 'Gri bulut', bg: '#cbd5e1', shapes: [['c', 38, 52, 18, '#94a3b8'], ['c', 58, 48, 22, '#94a3b8'], ['c', 72, 58, 14, '#94a3b8']], ok: true },
      { name: 'Boş sandalye', bg: '#e5e7eb', shapes: [['r', 35, 20, 8, 60, '#6b7280'], ['r', 35, 55, 40, 8, '#6b7280'], ['r', 68, 55, 8, 35, '#6b7280']], ok: true },
      { name: 'Solmuş çiçek', bg: '#e7e5e4', shapes: [['r', 48, 40, 4, 50, '#78716c'], ['c', 50, 34, 10, '#a8a29e'], ['c', 58, 48, 6, '#d6d3d1']], ok: true },
      { name: 'Güneş', bg: '#7dd3fc', shapes: [['c', 50, 50, 24, '#facc15']], ok: false },
      { name: 'Balonlar', bg: '#fef9c3', shapes: [['c', 32, 40, 16, '#ef4444'], ['c', 58, 36, 16, '#3b82f6'], ['c', 72, 56, 14, '#22c55e']], ok: false },
      { name: 'Konfeti', bg: '#fdf4ff', shapes: [['r', 20, 20, 10, 10, '#ec4899'], ['r', 60, 30, 10, 10, '#8b5cf6'], ['r', 35, 65, 10, 10, '#f59e0b'], ['r', 70, 70, 10, 10, '#10b981']], ok: false },
      { name: 'Gökkuşağı', bg: '#e0f2fe', shapes: [['r', 15, 60, 70, 6, '#ef4444'], ['r', 15, 52, 70, 6, '#facc15'], ['r', 15, 44, 70, 6, '#22c55e'], ['r', 15, 36, 70, 6, '#3b82f6']], ok: false },
      { name: 'Dondurma', bg: '#fce7f3', shapes: [['r', 42, 50, 16, 40, '#d97706'], ['c', 50, 40, 20, '#f472b6']], ok: false },
      { name: 'Parti', bg: '#fef3c7', shapes: [['x', 50, 58, 'PARTİ', 22, '#be185d']], ok: false },
    ],
  },
  {
    title: 'Şifresi "123456" gibi duran kişileri seçin',
    cells: [
      { name: 'Post-it yapıştırılmış kişi', bg: '#f1f5f9', shapes: person([['r', 62, 20, 30, 24, '#fde047'], ['x', 77, 36, '123456', 9, '#1f2937']]), ok: true },
      { name: 'Tişörtünde doğum yılı yazan kişi', bg: '#f1f5f9', shapes: person([['x', 50, 78, '1990', 14, '#ffffff']]), ok: true },
      { name: 'Alnında admin yazan kişi', bg: '#f1f5f9', shapes: person([['x', 50, 20, 'admin', 14, '#1f2937']]), ok: true },
      { name: 'Güneş gözlüklü ajan', bg: '#f1f5f9', shapes: person([['r', 38, 30, 24, 6, '#000000']], '#111827'), ok: false },
      { name: 'Kasa gibi kapalı kişi', bg: '#1f2937', shapes: [['r', 30, 40, 40, 40, '#6b7280'], ['c', 50, 60, 6, '#facc15']], ok: false },
      { name: 'Şifre yöneticisi kullanan kişi', bg: '#dcfce7', shapes: [['x', 50, 56, '#$%&*', 20, '#16a34a']], ok: false },
      { name: 'Parmak izi', bg: '#f1f5f9', shapes: [['c', 50, 50, 28, '#cbd5e1'], ['c', 50, 50, 16, '#94a3b8'], ['c', 50, 50, 6, '#475569']], ok: false },
      { name: 'Kedi', bg: '#fef3c7', shapes: [['c', 50, 55, 24, '#fb923c'], ['r', 30, 25, 10, 18, '#fb923c'], ['r', 60, 25, 10, 18, '#fb923c']], ok: false },
      { name: 'Robot', bg: '#f1f5f9', shapes: [['r', 30, 30, 40, 40, '#94a3b8'], ['c', 42, 45, 5, '#ef4444'], ['c', 58, 45, 5, '#ef4444']], ok: false },
    ],
  },
  {
    title: 'Hangisi aslında kek?',
    cells: [
      { name: 'Kek', bg: '#fff7ed', shapes: [['r', 22, 50, 56, 34, '#92400e'], ['r', 22, 40, 56, 14, '#fbcfe8'], ['c', 50, 34, 6, '#dc2626']], ok: true },
      { name: 'Tuğla', bg: '#fff7ed', shapes: [['r', 15, 35, 70, 30, '#b91c1c'], ['r', 48, 35, 4, 30, '#fca5a5']], ok: false },
      { name: 'Sünger', bg: '#fef9c3', shapes: [['r', 22, 40, 56, 30, '#facc15'], ['c', 35, 55, 3, '#ca8a04'], ['c', 55, 50, 3, '#ca8a04'], ['c', 65, 60, 3, '#ca8a04']], ok: false },
      { name: 'Sabun', bg: '#e0f2fe', shapes: [['r', 25, 40, 50, 28, '#f9a8d4']], ok: false },
      { name: 'Yastık', bg: '#f5f5f4', shapes: [['r', 18, 38, 64, 34, '#e7e5e4']], ok: false },
      { name: 'Ekmek', bg: '#fff7ed', shapes: [['r', 20, 42, 60, 30, '#d97706'], ['r', 30, 48, 8, 4, '#fde68a'], ['r', 50, 48, 8, 4, '#fde68a']], ok: false },
      { name: 'Koli', bg: '#fff7ed', shapes: [['r', 25, 35, 50, 40, '#a16207'], ['r', 25, 52, 50, 4, '#ca8a04']], ok: false },
      { name: 'Paspas', bg: '#f5f5f4', shapes: [['r', 15, 45, 70, 20, '#6b7280']], ok: false },
      { name: 'Kalas', bg: '#fff7ed', shapes: [['r', 12, 45, 76, 14, '#78350f']], ok: false },
    ],
  },
];
