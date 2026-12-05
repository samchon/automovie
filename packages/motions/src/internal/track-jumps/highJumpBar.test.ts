import type {
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import type { ITrackRunUp } from "../track-approach/ITrackRunUp";
import type { IHighJumpBar } from "./IHighJumpBar";
import { admitHighJumpApproach } from "./admitHighJumpApproach";
import { highJumpBar } from "./highJumpBar";

test("reads the crossbar in the prop frame at the approach second", () => {
  const prop: IAutoMovieMotionHumanProp = {
    subject: "crossbar",
    points: {},
    frame: {
      position: { x: 2, y: 1, z: 3 },
      rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 },
    },
    affordances: [
      {
        id: "bar",
        kind: "bar",
        length: 4,
        extent: null,
        frame: {
          translation: { x: 0.25, y: 1.8, z: 0.1 },
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
      },
    ],
  };
  const reads: number[] = [];
  const context: Pick<IAutoMovieMotionHumanActionContext, "prop" | "offset"> = {
    offset: 3.25,
    prop: (subject: string): IAutoMovieMotionHumanPropReader => {
      assert.equal(subject, "crossbar");
      return {
        prop,
        frame: (time: number): IAutoMovieRigidTransform => {
          reads.push(time);
          return prop.frame;
        },
      };
    },
  };
  const bar: IHighJumpBar = highJumpBar(context, "crossbar");
  assert.deepEqual(reads, [3.25]);
  assert.ok(Math.abs(bar.point.x - 2.1) < 1e-12);
  assert.ok(Math.abs(bar.point.y - 2.8) < 1e-12);
  assert.ok(Math.abs(bar.point.z - 2.75) < 1e-12);
  assert.ok(Math.abs(bar.axis.x) < 1e-12);
  assert.ok(Math.abs(bar.axis.z + 1) < 1e-12);
  assert.equal(bar.length, 4);
});

test("selects the outside take-off foot on either side of the bar plane", () => {
  const bar: IHighJumpBar = {
    point: { x: 2, y: 1.8, z: 0 },
    axis: { x: 0, y: 0, z: 1 },
    length: 4,
  };
  const approach: ITrackRunUp = {
    ankle: { x: 0, y: 0, z: 0 },
    toeOff: { x: 0, y: 1, z: 0 },
    heading: { x: 0, y: 0, z: 1 },
    foot: "right",
    speed: 5,
    stance: 0.1,
  };
  const mirrored: IHighJumpBar = { ...bar, point: { ...bar.point, x: -2 } };
  assert.doesNotThrow(() => admitHighJumpApproach(bar, approach));
  assert.doesNotThrow(() =>
    admitHighJumpApproach(mirrored, { ...approach, foot: "left" }),
  );
  assert.throws(
    () => admitHighJumpApproach(mirrored, approach),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "parameter" &&
      error.axis === "takeoffFoot" &&
      error.value === "right" &&
      error.feasible?.kind === "alternatives" &&
      error.feasible.values[0] === "left",
  );
});
