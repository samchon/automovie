import type { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";

/** Return a once-only release for the previous playback state. */
export function freezeViewerTransport(
  transport: AutoMovieViewerTransport,
): (resume: boolean) => void {
  const playing: boolean = transport.playing;
  transport.pause();
  let released: boolean = false;
  return (resume: boolean): void => {
    if (released) return;
    released = true;
    if (resume && playing) void transport.play().catch((): void => {});
  };
}
