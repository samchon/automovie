import * as THREE from "three";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieViewerDisplay } from "../../display/AutoMovieViewerDisplay";
import { redrawDisplayFrame } from "./redrawDisplayFrame";

describe("redrawDisplayFrame", (): void => {
  type Frame = Omit<AutoMovieViewerDisplay.ICompletedFrame, "control">;

  /** The viewer's completion record, its producer and what was published. */
  interface IViewer {
    count: number;
    seconds: number;
    frame: Frame | undefined;
    produce: (viewer: IViewer, time: number) => void;
    produced: number[];
    published: [Frame, number][];
  }

  /** A viewer that has completed one frame at 1 s, with the given producer. */
  function viewerOf(produce: (viewer: IViewer, time: number) => void): IViewer {
    return {
      count: 1,
      seconds: 1,
      frame: frameAt(1),
      produce,
      produced: [],
      published: [],
    };
  }

  function redraw(viewer: IViewer, seconds: number): void {
    redrawDisplayFrame({
      seconds,
      options: {
        completedCount: (): number => viewer.count,
        completedSeconds: (): number => viewer.seconds,
        readFrame: (): Frame | undefined => viewer.frame,
        produce: (time: number): void => {
          viewer.produced.push(time);
          viewer.produce(viewer, time);
        },
        publish: (frame: Frame, time: number): void => {
          viewer.published.push([frame, time]);
          ++viewer.count;
          viewer.seconds = time;
        },
      },
    });
  }

  function frameAt(elapsedSeconds: number | undefined): Frame {
    return {
      scene: new THREE.Scene(),
      camera: new THREE.PerspectiveCamera(),
      pass: "beauty",
      ...(elapsedSeconds === undefined ? {} : { elapsedSeconds }),
    };
  }

  test("accepts a producer that completes the requested time itself, publishing nothing", (): void => {
    const viewer: IViewer = viewerOf((self: IViewer, time: number): void => {
      ++self.count;
      self.seconds = time;
    });
    redraw(viewer, 2);
    assert.deepEqual(viewer.produced, [2]);
    assert.deepEqual(viewer.published, []);
  });

  test("publishes a new frame the producer finished without counting, untimed or at the time", (): void => {
    for (const elapsed of [undefined, 2]) {
      const fresh: Frame = frameAt(elapsed);
      const viewer: IViewer = viewerOf((self: IViewer): void => {
        self.frame = fresh;
      });
      redraw(viewer, 2);
      assert.deepEqual(viewer.published, [[fresh, 2]]);
    }
  });

  test("refuses a redraw that finished no new frame", (): void => {
    for (const produce of [
      (): void => {},
      (self: IViewer): void => {
        self.frame = undefined;
      },
    ]) {
      const viewer: IViewer = viewerOf(produce);
      assert.throws((): void => redraw(viewer, 2), /did not complete a new redraw/u);
      assert.deepEqual(viewer.published, []);
    }
  });

  test("refuses a new frame finished at another scene time without publishing it", (): void => {
    const viewer: IViewer = viewerOf((self: IViewer): void => {
      self.frame = frameAt(3);
    });
    assert.throws((): void => redraw(viewer, 2), /completed a different scene time/u);
    assert.deepEqual(viewer.published, []);
  });

  test("refuses a counted completion at another time", (): void => {
    const viewer: IViewer = viewerOf((self: IViewer): void => {
      ++self.count;
      self.seconds = 3;
    });
    assert.throws(
      (): void => redraw(viewer, 2),
      /did not complete the requested scene time/u,
    );
  });

  test("refuses negative seconds before producing", (): void => {
    const viewer: IViewer = viewerOf((): void => {});
    assert.throws((): void => redraw(viewer, -0.5), /requires nonnegative seconds/u);
    assert.deepEqual(viewer.produced, []);
  });
});
