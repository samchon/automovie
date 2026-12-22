import type {
  IAutoMovieCompilerLocation,
  IAutoMovieMotionHumanOperand,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionPerformance,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieMotionHumanBearing as Bearing } from "./AutoMovieMotionHumanBearing";
import { humanPerformer, motionSession } from "../../../../internal/test/motions/humanPerformance";

const location: IAutoMovieCompilerLocation = {
  file: "packages/motions/src/primitives/human/authoring/navigation/AutoMovieMotionHumanBearing.test.ts",
  line: 14,
  column: 3,
};

const IDENTITY = { x: 0, y: 0, z: 0, w: 1 } as const;
const world = (position: IAutoMovieVector3) => ({
  type: "world" as const,
  transform: { position, rotation: IDENTITY },
});

function admit<P extends string>(
  operation: IAutoMovieMotionHumanOperand<P | "start" | "end">,
  phases: readonly IAutoMovieMotionHumanPhases.IPhase<P>[],
): IAutoMovieMotionPerformance {
  const performance: IAutoMovieMotionPerformance = {
    type: "performance",
    id: `bearing-${operation.type}`,
    location,
    performers: [
      humanPerformer(location, "a", [{
        name: operation.type,
        law: {
          type: "human",
          timing: { type: "input" },
          base: { type: "input", operation: operation.type, name: "bearing" },
          parts: [],
          policy: {},
        },
        binding: { timing: { phases }, operands: { bearing: operation } },
      }]),
    ],
  };
  const action = performance.performers[0]!.actions[0]!;
  assert.ok(action.program.type === "program");
  const compiled = motionSession().motion.author.program(action.program);
  if (!compiled.success) assert.fail(JSON.stringify(compiled.errors));
  return performance;
}

describe("AutoMovieMotionHumanBearing", () => {
  test("bear, compress and couple declare bearing operations that admit in programs, prepare a compression and refuse unbound preparation", () => {
    const bear = Bearing.bear<"reach" | "bear" | "start" | "end">({
      effector: { type: "hand", side: "right" },
      target: world({ x: -0.2, y: 1.4, z: 0.35 }),
      start: "bear",
      shape: "flat",
    });
    assert.equal(bear.type, "bearingBear");
    assert.equal(bear.props.shape, "flat");
    const bearPerf = admit(bear, [
      { name: "reach", length: 0.5, fixed: true, event: false },
      { name: "bear", length: 1, fixed: true },
    ]);
    const preparedBear = motionSession().motion.author.prepare(bearPerf);
    assert.equal(preparedBear.success, false);
    assert.ok(preparedBear.errors.some((error) => error.kind === "service"));

    const compress = Bearing.compress<"press" | "start" | "end">({
      site: { type: "site", site: "sternum" },
      by: world({ x: 0, y: 1.4, z: 0.2 }),
      depth: 0.02,
      start: "start",
      end: "end",
    });
    assert.equal(compress.type, "bearingCompress");
    assert.equal(compress.props.depth, 0.02);
    const compressPerf = admit(compress, [{ name: "press", length: 1, fixed: true }]);
    const preparedCompress = motionSession().motion.author.prepare(compressPerf);
    if (!preparedCompress.success) assert.fail(JSON.stringify(preparedCompress.errors));

    const couple = Bearing.couple<"hold" | "start" | "end">({
      role: "bearer",
      partners: { bearer: "a", borne: "b" },
      key: {
        rests: "seat",
        on: "thighFrontLeft",
        turn: 0,
        pitch: 0,
        legs: [90, 90, 0],
        clings: [null, null],
        holds: [null, null],
      },
      start: "start",
      end: "end",
    });
    assert.equal(couple.type, "bearPerson");
    assert.equal(couple.props.role, "bearer");
    const couplePerf = admit(couple, [{ name: "hold", length: 1, fixed: true }]);
    const preparedCouple = motionSession().motion.author.prepare(couplePerf);
    assert.equal(preparedCouple.success, false);
    assert.ok(preparedCouple.errors.some((error) => error.kind === "reference"));

    const unboundCouple = Bearing.couple<"hold" | "start" | "end">({
      ...couple.props,
      partners: { bearer: "b", second: "c", borne: "a" },
      role: "borne",
    });
    const unboundCouplePerf = admit(unboundCouple, [{ name: "hold", length: 1, fixed: true }]);
    const preparedUnboundCouple = motionSession().motion.author.prepare(unboundCouplePerf);
    assert.equal(preparedUnboundCouple.success, false);
    assert.ok(preparedUnboundCouple.errors.some((error) => error.kind === "service"));
  });
});
