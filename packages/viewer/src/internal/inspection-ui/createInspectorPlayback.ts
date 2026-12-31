import type { IAutoMoviePlayback } from "@automovie/interface";

import type { AutoMovieViewerInspectorPlayhead } from "../../inspector/AutoMovieViewerInspectorPlayhead";
import type { IAutoMovieViewerInspectorReports } from "../../inspector/IAutoMovieViewerInspectorReports";
import type { IAutoMovieViewerInspectorScene } from "../../inspector/IAutoMovieViewerInspectorScene";
import { INSPECTOR_REPORTS } from "../inspection/INSPECTOR_REPORTS";
import { releaseInspectorSteps } from "../inspection/releaseInspectorSteps";

/**
 * Give the inspector's playback to a program that uses the page.
 *
 * It reads the page's playhead and reports, and it listens to neither until it
 * is asked. A size or a rate that is read before the subject is known throws.
 */
export function createInspectorPlayback(
  props: ICreateInspectorPlaybackProps,
): IAutoMoviePlayback {
  const { playhead, reports }: ICreateInspectorPlaybackProps = props;
  function facts(): IAutoMovieViewerInspectorScene.IFacts {
    const known: IAutoMovieViewerInspectorScene.IFacts | null = reports.read(
      INSPECTOR_REPORTS.facts,
    );
    if (known === null)
      throw new Error("The film is not ready; wait for the playback's ready.");
    return known;
  }
  return {
    get duration(): number {
      return playhead.getSnapshot().durationSeconds;
    },
    get currentTime(): number {
      return playhead.getSnapshot().seconds;
    },
    set currentTime(seconds: number) {
      props.seek(seconds);
    },
    get paused(): boolean {
      return !playhead.getSnapshot().playing;
    },
    get size(): IAutoMoviePlayback.ISize {
      const { width, height }: IAutoMovieViewerInspectorScene.IFacts = facts();
      return { width, height };
    },
    get frameRate(): number {
      return facts().fps;
    },
    get ready(): Promise<void> {
      return waitFirstFrame(reports);
    },
    play: async (): Promise<void> => playhead.play(),
    pause: (): void => playhead.pause(),
    page: (): IAutoMoviePlayback.ISize => {
      const { width, height }: IAutoMovieViewerInspectorScene.IFacts = facts();
      const shown: ICreateInspectorPlaybackPage = props.page();
      return {
        width: Math.ceil(shown.width - shown.picture.width + width),
        height: Math.ceil(shown.height - shown.picture.height + height),
      };
    },
    presented: (
      listener: (frame: IAutoMoviePlayback.IFrame) => void,
    ): (() => void) =>
      reports.subscribe(INSPECTOR_REPORTS.frame, (): void => {
        // The report is forgotten when the subject changes.
        const frame: IAutoMoviePlayback.IFrame | null = reports.read(
          INSPECTOR_REPORTS.frame,
        );
        if (frame !== null) listener(frame);
      }),
  };
}

/** Wait until a frame is shown, or reject with why none can be drawn. */
async function waitFirstFrame(
  reports: IAutoMovieViewerInspectorReports,
): Promise<void> {
  if (reports.read(INSPECTOR_REPORTS.frame) !== null) return;
  const initial: string | null = reports.read(INSPECTOR_REPORTS.error);
  if (initial !== null) throw new Error(initial);
  const held: (() => void)[] = [];
  try {
    const shown: Promise<void> = new Promise(
      (resolve: () => void, reject: (error: Error) => void): void => {
        function look(): void {
          const error: string | null = reports.read(INSPECTOR_REPORTS.error);
          if (reports.read(INSPECTOR_REPORTS.frame) !== null) resolve();
          else if (error !== null) reject(new Error(error));
        }
        held.push(reports.subscribe(INSPECTOR_REPORTS.frame, look));
        held.push(reports.subscribe(INSPECTOR_REPORTS.error, look));
        look();
      },
    );
    await shown;
  } finally {
    releaseInspectorSteps(held);
  }
}

interface ICreateInspectorPlaybackProps {
  /** The page's playhead. */
  readonly playhead: Pick<
    AutoMovieViewerInspectorPlayhead,
    "getSnapshot" | "play" | "pause"
  >;

  /** The page's reports. */
  readonly reports: IAutoMovieViewerInspectorReports;

  /** Show another second, as the page's own controls do. */
  readonly seek: (seconds: number) => void;

  /** Measure the page as it is laid out now. */
  readonly page: () => ICreateInspectorPlaybackPage;
}

/** The page with its controls, in CSS pixels. */
interface ICreateInspectorPlaybackPage extends IAutoMoviePlayback.ISize {
  /** The place of the picture. */
  readonly picture: IAutoMoviePlayback.ISize;
}
