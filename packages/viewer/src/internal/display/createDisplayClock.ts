import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";

/** Track completed display seconds through nested producers. */
export function createDisplayClock(): AutoMovieViewerDisplay.IClock {
  let displayed: number = 0;
  let producing: number | undefined;
  function validate(seconds: number): void {
    if (!Number.isFinite(seconds) || seconds < 0)
      throw new Error(
        "A completed display clock requires nonnegative seconds.",
      );
  }
  return {
    current: (): number => displayed,
    run: (seconds: number, produce: () => void): void => {
      validate(seconds);
      const previous: number | undefined = producing;
      producing = seconds;
      try {
        produce();
      } finally {
        producing = previous;
      }
    },
    complete: (seconds?: number): number => {
      const next: number = seconds ?? producing ?? displayed;
      validate(next);
      displayed = next;
      return displayed;
    },
  };
}
