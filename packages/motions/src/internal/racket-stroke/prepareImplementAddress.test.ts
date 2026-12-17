import assert from "node:assert/strict";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanRacket,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareImplementAddress } from "./prepareImplementAddress";

/** A fixed world frame facing the performer's heading. */
function world(position: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
  return { type: "world", transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
}

/** Rehearse with both hands ahead of the chest, counting each frame read. */
function rehearse(
  context: IAutoMovieMotionHumanActionContext,
  feet: IAutoMovieMotionHumanBase.IFootTargets,
  reads: Record<AutoMovieHumanSide, number>,
): ReturnType<typeof prepareImplementAddress> {
  const hands: IAutoMovieMotionHumanRacket.IHandTargets = {
    get left(): IAutoMovieMotionFrameTarget {
      ++reads.left;
      return world({ x: 0.15, y: 1.1, z: 0.45 });
    },
    get right(): IAutoMovieMotionFrameTarget {
      ++reads.right;
      return world({ x: -0.15, y: 1.1, z: 0.45 });
    },
  };
  return prepareImplementAddress(context, {
    family: "racket",
    address: { feet, step: [0.2, 0.4], recovery: 0.3, lean: 10, hands },
    prop: undefined,
    hand: undefined,
    hold: 0.2,
    manner: undefined,
  });
}

/** Address a held racket, counting each read of the implement's path. */
function grip(
  context: IAutoMovieMotionHumanActionContext,
  feet: IAutoMovieMotionHumanBase.IFootTargets,
  reads: { tool: number },
): ReturnType<typeof prepareImplementAddress> {
  const tool: IAutoMovieMotionHumanRacket.IToolAddress = {
    get frame(): IAutoMovieMotionFrameTarget {
      ++reads.tool;
      return world({ x: 0, y: 0, z: 0 });
    },
    get pose(): IAutoMovieRigidTransform {
      ++reads.tool;
      return { position: { x: 0, y: 1, z: 0.4 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
    },
    support: "throat",
    freedom: { type: "fixed" },
  };
  return prepareImplementAddress(context, {
    family: "racket",
    address: { feet, step: [0.2, 0.4], recovery: 0.3, lean: 10, tool },
    prop: "racket",
    hand: undefined,
    hold: 0.2,
    manner: undefined,
  });
}

/** Enter with both hands free, counting each read of an entry hold. */
function counted(
  body: IAutoMovieMotionHumanBody,
  holds: Record<AutoMovieHumanSide, number>,
): IAutoMovieMotionHumanActionContext {
  return motionActionContext(body, {}, {
    holds: {
      get left(): string | undefined {
        ++holds.left;
        return undefined;
      },
      get right(): string | undefined {
        ++holds.right;
        return undefined;
      },
    },
  });
}

/** A stance the footwork cannot reach from the entry plant. */
function far(): IAutoMovieMotionHumanBase.IFootTargets {
  return {
    left: world({ x: 0.1, y: 0, z: 5 }),
    right: world({ x: -0.1, y: 0, z: 5 }),
  };
}

/** The entry plant itself. */
function planted(context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanBase.IFootTargets {
  return {
    left: world({ ...context.entry.feet.left.ankle, y: 0 }),
    right: world({ ...context.entry.feet.right.ankle, y: 0 }),
  };
}

test("a refused stance neither admits the held implement nor reads its path", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // The rehearsal refused on the same stance reads whatever holds the shared stages read.
  const baseline: Record<AutoMovieHumanSide, number> = { left: 0, right: 0 };
  const rehearsed: Record<AutoMovieHumanSide, number> = { left: 0, right: 0 };
  const refused: ReturnType<typeof prepareImplementAddress> = rehearse(
    counted(body, baseline),
    far(),
    rehearsed,
  );
  assert.ok(!refused.success);

  const holds: Record<AutoMovieHumanSide, number> = { left: 0, right: 0 };
  const reads: { tool: number } = { tool: 0 };
  const result: ReturnType<typeof prepareImplementAddress> = grip(counted(body, holds), far(), reads);
  assert.ok(!result.success);
  const [error]: readonly IAutoMovieMotionError[] = result.errors;
  assert.equal(error?.kind, "reach");
  assert.match(error?.axis ?? "", /^steps/);
  assert.deepEqual(result.errors, refused.errors);
  assert.deepEqual(holds, baseline);
  assert.deepEqual(reads, { tool: 0 });
});

test("a missing hold refuses after the stance without reading the implement path", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const holds: Record<AutoMovieHumanSide, number> = { left: 0, right: 0 };
  const context: IAutoMovieMotionHumanActionContext = counted(body, holds);
  const reads: { tool: number } = { tool: 0 };
  const result: ReturnType<typeof prepareImplementAddress> = grip(context, planted(context), reads);
  assert.ok(!result.success);
  const [error]: readonly IAutoMovieMotionError[] = result.errors;
  assert.equal(error?.kind, "affordance");
  assert.equal(error?.axis, "implement");
  assert.equal(error?.value, "racket");
  // Admission reads each entry hold; the refused stance above reads fewer.
  const baseline: Record<AutoMovieHumanSide, number> = { left: 0, right: 0 };
  assert.ok(!rehearse(counted(body, baseline), far(), { left: 0, right: 0 }).success);
  assert.ok(holds.left > baseline.left);
  assert.ok(holds.right > baseline.right);
  assert.deepEqual(reads, { tool: 0 });
});

test("an address reads each rehearsed hand once after its stance and lean", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const reads: Record<AutoMovieHumanSide, number> = { left: 0, right: 0 };
  const result: ReturnType<typeof prepareImplementAddress> = rehearse(context, {
    left: world({ ...context.entry.feet.left.ankle, y: 0 }),
    right: world({ ...context.entry.feet.right.ankle, y: 0 }),
  }, reads);
  assert.ok(result.success);
  assert.equal(result.value.family, "racket");
  assert.deepEqual(reads, { left: 1, right: 1 });
});

test("a refused stance reads neither rehearsed hand", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const reads: Record<AutoMovieHumanSide, number> = { left: 0, right: 0 };
  const result: ReturnType<typeof prepareImplementAddress> = rehearse(context, {
    left: world({ x: 0.1, y: 0, z: 5 }),
    right: world({ x: -0.1, y: 0, z: 5 }),
  }, reads);
  assert.ok(!result.success);
  assert.deepEqual(reads, { left: 0, right: 0 });
});
