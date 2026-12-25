import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieViewerTransport } from "../../transport/AutoMovieViewerTransport";
import {
  driveViewerTransport,
  type IDrivenViewerTransport,
} from "../test/playback/driveViewerTransport";
import { disposeViewerTransport } from "./disposeViewerTransport";

describe("disposeViewerTransport", (): void => {
  test("disposes the audio source even when pause throws and ignores repeat disposal", (): void => {
    let pauses: number = 0;
    let disposes: number = 0;
    const audio: Required<Pick<AutoMovieViewerTransport.IAudio, "play" | "pause" | "dispose">> = {
      play: async (): Promise<void> => {},
      pause: (): void => {
        ++pauses;
        throw new Error("pause failed");
      },
      dispose: (): void => {
        ++disposes;
      },
    };
    const driven: IDrivenViewerTransport = driveViewerTransport({ audio });
    assert.throws((): void => disposeViewerTransport(driven.state), /pause failed/u);
    assert.equal(pauses, 1);
    assert.equal(disposes, 1);
    assert.equal(driven.state.disposed, true);

    disposeViewerTransport(driven.state);
    assert.equal(pauses, 1);
    assert.equal(disposes, 1);
  });
});
