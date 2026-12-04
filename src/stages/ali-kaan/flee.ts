export interface Point {
  x: number;
  y: number;
}

export const ARENA = { width: 560, height: 360 };
export const CARD = { width: 280, height: 76 };
export const DANGER_PX = 40;

const MAX_X = ARENA.width - CARD.width;
const MAX_Y = ARENA.height - CARD.height;
const STEP_PX = 170;

// Distance from the pointer to the card's edge (0 when the pointer is over it).
export function distanceToCard(pointer: Point, card: Point) {
  const dx = Math.max(card.x - pointer.x, 0, pointer.x - card.x - CARD.width);
  const dy = Math.max(card.y - pointer.y, 0, pointer.y - card.y - CARD.height);
  return Math.hypot(dx, dy);
}

// Mirrors a value back into [0, max], like a ball hitting a wall.
const bounce = (value: number, max: number) =>
  Math.min(max, Math.max(0, value < 0 ? -value : value > max ? 2 * max - value : value));

// New top-left position of the card, away from the pointer and inside the arena.
export function flee(card: Point, pointer: Point): Point {
  const angle = Math.atan2(card.y + CARD.height / 2 - pointer.y, card.x + CARD.width / 2 - pointer.x);
  const next = {
    x: bounce(card.x + Math.cos(angle) * STEP_PX, MAX_X),
    y: bounce(card.y + Math.sin(angle) * STEP_PX, MAX_Y),
  };
  if (distanceToCard(pointer, next) > DANGER_PX) return next;

  // The bounce led back to the pointer: jump to the farthest corner instead.
  const corners = [
    { x: 0, y: 0 },
    { x: MAX_X, y: 0 },
    { x: 0, y: MAX_Y },
    { x: MAX_X, y: MAX_Y },
  ];
  return corners.reduce((best, c) => (distanceToCard(pointer, c) > distanceToCard(pointer, best) ? c : best));
}
