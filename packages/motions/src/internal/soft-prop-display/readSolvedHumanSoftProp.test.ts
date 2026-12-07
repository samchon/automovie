import type {
  IAutoMovieIndexedSoftCloth,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { standingPerformanceState } from "../../../../../test/src/support/motions/standingPerformanceState";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { readSolvedHumanSoftProp } from "./readSolvedHumanSoftProp";

const SOFT_DOMAIN: IAutoMovieIndexedSoftCloth = {
  type: "indexed-cloth",
  version: 1,
  units: "meter",
  id: "cloth",
  rest: [0, 0, 0, 1, 0, 0, 0, 1, 0],
  indices: [0, 1, 2],
  mass: [1, 1, 1],
  solver: {
    fixedStepDuration: 0.25,
    gravity: { x: 0, y: -9.81, z: 0 },
    drag: 0,
    iterations: 2,
    stretchCompliance: 0.01,
    referenceSpeed: 1,
    maxSteps: 10,
  },
  anchors: [],
  states: [],
  colliders: [],
  wind: null,
  selfCollision: false,
  contact: null,
};

function prop(subject: string, soft?: IAutoMovieIndexedSoftCloth): IAutoMovieMotionHumanProp {
  return {
    subject,
    fixed: true,
    frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    points: {},
    ...(soft === undefined ? {} : { soft }),
  };
}

describe("readSolvedHumanSoftProp", async () => {
  const { state } = await standingPerformanceState([
    prop("rigid"),
    prop("unprepared", SOFT_DOMAIN),
    prop("ready", SOFT_DOMAIN),
  ]);
  const unpreparedState = state.props.find(({ prop: p }) => p.subject === "unprepared")!;
  unpreparedState.soft = undefined;
  const readyState = state.props.find(({ prop: p }) => p.subject === "ready")!;
  const solved = {
    dt: 0.5,
    steps: [new Float64Array([0, 0, 0])],
    hands: [],
    loads: [],
  };
  readyState.soft = solved;

  test("returns the prepared soft trajectory record when present", () => {
    assert.equal(readSolvedHumanSoftProp(state, "ready"), solved);
  });

  test("refuses a rigid or missing prop with a parameter refusal", () => {
    for (const subject of ["rigid", "missing"]) {
      assert.throws(
        () => readSolvedHumanSoftProp(state, subject),
        (error: unknown): boolean => error instanceof AutoMovieMotionHumanRefusal,
      );
    }
  });

  test("throws when a declared soft prop has not been prepared yet", () => {
    assert.throws(
      () => readSolvedHumanSoftProp(state, "unprepared"),
      /Soft prop unprepared has not been prepared/,
    );
  });
});
