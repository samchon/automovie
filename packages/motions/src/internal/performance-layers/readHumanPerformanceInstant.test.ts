import type {
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { indexHumanPerformanceView } from "../../../../../test/src/support/motions/indexHumanPerformanceView";
import { standingPerformanceState } from "../../../../../test/src/support/motions/standingPerformanceState";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import { createHumanLayerInstants } from "./createHumanLayerInstants";
import { readHumanPerformanceInstant } from "./readHumanPerformanceInstant";
import { sourceHumanLayers } from "./sourceHumanLayers";

describe("readHumanPerformanceInstant", () => {
  test("resolves literal film seconds, cue-track beats, placed layer cues, and anchored action events, and refuses unknown or unplaced sources", async () => {
    const { state } = await standingPerformanceState();
    const person: IAutoMovieMotionHumanSegment.IPerson = state.people[0]!;
    const template: IAutoMovieMotionHumanSegment = person.segments[0]!;
    const wave: IAutoMovieMotionHumanPerformanceState.IPlacedSubject = {
      ...template,
      subject: "actor",
      id: "wave",
      entry: 99,
      entryTime: 1.0,
      offset: 0.8,
      end: 2.6,
      motion: {
        ...template.motion,
        end: 2.0,
        events: [{ name: "peak", time: 1.0 }],
      },
    };
    const swayLayer: IAutoMovieMotionHumanLayer = {
      name: "sway",
      channels: ["trunk"],
      prepare: () => ({ ...template.motion, tracks: [] }),
    };
    const self: IHumanPerformanceState = indexHumanPerformanceView({
      ...state,
      anchors: [wave],
      cues: {
        drums: [
          { name: "beat", time: 1.0 },
          { name: "beat", time: 2.0 },
        ],
      },
      layered: sourceHumanLayers({
        actor: [
          {
            type: "value",
            layer: swayLayer,
            anchor: "sway",
            start: 4.0,
            end: 6.0,
            fade: 0.5,
          },
          { layer: swayLayer, anchor: "later" },
        ],
      }),
      clipped: [],
    });
    const personLayers = self.layered[0]!.layers;
    personLayers[0]!.cues = createHumanLayerInstants(4.0, 6.0, 0.5);
    personLayers[1]!.cues = [];

    assert.equal(readHumanPerformanceInstant(self, 1.25), 1.25);
    assert.equal(
      readHumanPerformanceInstant(self, { type: "film", time: 1.25 }),
      1.25,
    );
    assert.equal(
      readHumanPerformanceInstant(self, {
        of: "drums",
        event: "beat",
        index: 1,
        offset: 0.5,
      }),
      2.5,
    );
    assert.equal(
      readHumanPerformanceInstant(self, { of: "sway", event: "full" }),
      4.5,
    );
    assert.equal(
      readHumanPerformanceInstant(self, { of: "wave", event: "start" }),
      1.0,
    );
    assert.equal(
      readHumanPerformanceInstant(self, { of: "wave", event: "peak" }),
      1.8,
    );
    assert.equal(
      readHumanPerformanceInstant(self, { of: "wave", event: "end" }),
      2.6,
    );

    assert.throws(
      (): number =>
        readHumanPerformanceInstant(self, { of: "missing", event: "start" }),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal &&
        err.kind === "participant" &&
        err.axis === "of",
    );

    assert.throws(
      (): number =>
        readHumanPerformanceInstant(self, { of: "later", event: "full" }),
      (err: unknown): boolean =>
        err instanceof AutoMovieMotionHumanRefusal &&
        err.kind === "participant" &&
        err.axis === "of",
    );
  });
});
