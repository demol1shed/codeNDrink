// Small helpers shared by Doğukan's stages and the certificate.

// Browsers block audio until the page has had a user gesture. Sounds that fire
// from a timer (not from a click or key press) check this first, so no
// "AudioContext was not allowed to start" warning reaches the console.
export const canPlaySound = () => navigator.userActivation?.hasBeenActive ?? false;

export function shuffle<T>(items: readonly T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}
