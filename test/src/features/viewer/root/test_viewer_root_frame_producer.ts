import type { AutoMovieViewer } from "@automovie/viewer";

/**
 * A frame producer settles its draw synchronously with one declared outcome.
 * The contract is a type, so this case is checked when the test program
 * compiles. Scenarios:
 *
 * 1. Producers returning `true`, `false` or `undefined` are admitted.
 * 2. An async producer and a numeric producer fail to compile.
 */
export function test_viewer_root_frame_producer(): void {
  const drawn: AutoMovieViewer.FrameProducer = (): boolean => true;
  const fallback: AutoMovieViewer.FrameProducer = (): boolean => false;
  const unreported: AutoMovieViewer.FrameProducer = (): undefined => undefined;

  async function draw(): Promise<boolean> {
    return true;
  }
  // The refused assignment stays on one line so the directive covers it.
  // @ts-expect-error A promise cannot settle the current synchronous draw.
  const deferred: AutoMovieViewer.FrameProducer = draw;
  // @ts-expect-error A numeric result cannot describe whether a frame was drawn.
  const numeric: AutoMovieViewer.FrameProducer = (): number => 1;

  void [drawn, fallback, unreported, deferred, numeric];
}
