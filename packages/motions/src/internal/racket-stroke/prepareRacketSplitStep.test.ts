import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanRacket,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";
import { test } from "vitest";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareRacketSplitStep } from "./prepareRacketSplitStep";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/** A fixed world frame facing the performer's heading. */
function world(position: IAutoMovieVector3): IAutoMovieMotionFrameTarget {
  return { type: "world", transform: { position, rotation: { x: 0, y: 0, z: 0, w: 1 } } };
}

/** Split onto the given landing while holding a racket, counting each hand read. */
async function split(
  feet: (context: IAutoMovieMotionHumanActionContext) => IAutoMovieMotionHumanBase.IFootTargets,
  held: string | undefined,
): Promise<{
  result: ReturnType<typeof prepareRacketSplitStep>;
  reads: Record<AutoMovieHumanSide, number>;
}> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const reads: Record<AutoMovieHumanSide, number> = { left: 0, right: 0 };
  const holds: IAutoMovieMotionHumanEntryState["holds"] = {
    get left(): string | undefined {
      ++reads.left;
      return undefined;
    },
    get right(): string | undefined {
      ++reads.right;
      return held;
    },
  };
  const probe: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const beat: (seconds: number) => IAutoMovieMotionHumanRacket.ISplitStep["dip"] = (seconds: number): IAutoMovieMotionHumanRacket.ISplitStep["dip"] =>
    ({ seconds, posture: { pitch: 0, roll: 0, yaw: 0, lift: 0, joints: {} } });
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRacket.IParams> =
    motionActionContext<IAutoMovieMotionHumanRacket.IParams>(body, {
      kind: "splitStep",
      implement: "racket",
      split: {
        feet: feet(probe),
        dip: beat(0.2),
        takeoff: beat(0.15),
        flight: beat(0.2),
        absorb: beat(0.2),
        settle: beat(0.3),
      },
    } as IAutoMovieMotionHumanRacket.IParams, {
      holds,
      props: [{
        subject: "racket",
        frame: { position: { x: 0, y: 1, z: 0 }, rotation: IDENTITY },
        points: {},
        affordances: [{
          id: "grip",
          kind: "handle",
          frame: { translation: { x: 0, y: 0, z: 0 }, rotation: IDENTITY, scale: { x: 1, y: 1, z: 1 } },
          extent: null,
        }],
      }],
      carried: { right: { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY } },
    });
  // The fixture places the carried racket from the entry holds; count only the action's reads.
  reads.left = 0;
  reads.right = 0;
  return { result: prepareRacketSplitStep(context), reads };
}

/** Land on the entry plants. */
function entry(context: IAutoMovieMotionHumanActionContext): IAutoMovieMotionHumanBase.IFootTargets {
  return {
    left: world({ ...context.entry.feet.left.ankle, y: 0 }),
    right: world({ ...context.entry.feet.right.ankle, y: 0 }),
  };
}

test("a split step reads the held racket only after its support", async (): Promise<void> => {
  const { result, reads }: Awaited<ReturnType<typeof split>> = await split(entry, "racket");
  assert.ok(result.success, result.success ? "" : result.errors.map((error: IAutoMovieMotionError): string => error.reason).join("; "));
  assert.ok(reads.right > 0);
});

test("a refused split support reads no hand", async (): Promise<void> => {
  // A landing three metres wide: no posture spans both plants.
  const { result, reads }: Awaited<ReturnType<typeof split>> = await split((): IAutoMovieMotionHumanBase.IFootTargets => ({
    left: world({ x: 1.5, y: 0, z: 0 }),
    right: world({ x: -1.5, y: 0, z: 0 }),
  }), "racket");
  assert.ok(!result.success);
  assert.equal(result.value, null);
  assert.equal(result.errors[0]!.kind, "reach");
  assert.deepEqual(reads, { left: 0, right: 0 });
});

test("a missing racket refuses after an admitted support and keeps it", async (): Promise<void> => {
  const { result, reads }: Awaited<ReturnType<typeof split>> = await split(entry, undefined);
  assert.ok(!result.success);
  assert.notEqual(result.value, null);
  assert.equal(result.errors[0]!.kind, "affordance");
  assert.ok(reads.left + reads.right > 0);
  // The admitted support plays under the split step's family. Its own flight
  // events stay once each inside the prefix; no planned phase event is added.
  assert.equal(result.value!.family, "racket");
  assertFlight(result.value!.events);
  assert.ok(result.value!.end >= 0.55);
});

test("an admitted split step publishes its takeoff and touchdown once each", async (): Promise<void> => {
  const { result }: Awaited<ReturnType<typeof split>> = await split(entry, "racket");
  assert.ok(result.success);
  assertFlight(result.value.events);
});

/**
 * The 0.2 s gather and 0.15 s dip put the takeoff at 0.35 s, and the 0.2 s
 * flight puts the touchdown at 0.55 s, each exactly once.
 */
function assertFlight(events: readonly IAutoMovieMotionEvent[]): void {
  const flight: IAutoMovieMotionEvent[] = events.filter(({ name }: IAutoMovieMotionEvent): boolean =>
    name === "takeoff" || name === "touchdown");
  assert.deepEqual(flight.map(({ name }: IAutoMovieMotionEvent): string => name), ["takeoff", "touchdown"]);
  assert.ok(nclose(flight[0]!.time, 0.35, 1e-9), `takeoff at ${flight[0]!.time} s`);
  assert.ok(nclose(flight[1]!.time, 0.55, 1e-9), `touchdown at ${flight[1]!.time} s`);
}
