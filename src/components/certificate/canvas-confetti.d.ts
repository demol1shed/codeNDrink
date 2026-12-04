// canvas-confetti ships no types and @types/canvas-confetti is not installed;
// this covers only the parts the certificate uses.
declare module 'canvas-confetti' {
  interface Options {
    particleCount?: number;
    angle?: number;
    spread?: number;
    startVelocity?: number;
    decay?: number;
    gravity?: number;
    ticks?: number;
    origin?: { x?: number; y?: number };
    colors?: string[];
    scalar?: number;
    zIndex?: number;
    disableForReducedMotion?: boolean;
  }

  interface CreateOptions {
    resize?: boolean;
    useWorker?: boolean;
    disableForReducedMotion?: boolean;
  }

  interface ConfettiInstance {
    (options?: Options): Promise<void> | null;
    reset: () => void;
  }

  const confetti: ConfettiInstance & {
    create: (canvas: HTMLCanvasElement, options?: CreateOptions) => ConfettiInstance;
  };
  export default confetti;
}
