import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieArchetypeDrinkware } from "@automovie/archetypes";
import { nclose } from "@automovie/config";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanSegment,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanHandling,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanTouch,
} from "../../index";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { requireArchetypeFixture } from "../test/requireArchetypeFixture";

/** Metres a sought grip may drift from the opening grip. */
const GRIP_ERROR: number = 1e-6;

/** Radians a sought grip may turn from the opening grip. */
const ATTITUDE_ERROR: number = 1e-6;

/** Reads who holds a prop at a performance second. */
type HolderAt = (t: number) => IAutoMovieMotionHumanPropReader.IHolder | undefined;

/**
 * A performer enters holding a cup in the left hand and a water bottle in the
 * right, and acts with the right hand alone.
 *
 * 1. Under nonmonotonic seeks through the start, every published cue and the
 *    end, the left hand holds the cup and carries it with its opening grip;
 *    a reseek of the same second reads the same grip exactly.
 * 2. `putDown` hands the bottle from the right hand to the world at
 *    `placed`; `touch` keeps it in the right hand throughout.
 */
describe("inactive hand custody", (): void => {
  test("putDown keeps the left cup and releases the right bottle at placed", async (): Promise<void> => {
    const take: ITake = await stage((hand: IAutoMovieVector3): AutoMovieMotionHumanChain =>
      AutoMovieMotionHumanChain.subject("actor").play({
        name: "putDown",
        template: AutoMovieMotionHumanHandling.putDown,
        params: {
          prop: "bottle",
          hand: "right",
          to: AutoMovieCoreVector3.add(hand, { x: 0, y: 0.25, z: 0.35 }),
        },
      }));
    const placed: number = cue(take.segment, "placed");
    const holder: HolderAt = take.holder("bottle");
    for (const t of seeks(take.segment)) {
      const expected: IAutoMovieMotionHumanPropReader.IHolder | undefined =
        // The grip window closes at `placed` inclusively: custody passes just after.
        t <= placed ? { subject: "actor", side: "right" } : undefined;
      assert.deepEqual(holder(t), expected, `the right bottle's holder at ${t} s, placed at ${placed} s`);
    }
    // Probe both sides of the inclusive grip boundary between neighboring cues.
    const marks: readonly number[] = [take.segment.offset, ...cues(take.segment), take.segment.end];
    const before: number | undefined = marks.filter((t: number): boolean => t < placed).at(-1);
    const after: number | undefined = marks.find((t: number): boolean => t > placed);
    assert.ok(before !== undefined && after !== undefined);
    assert.deepEqual(
      holder((before + placed) / 2),
      { subject: "actor", side: "right" },
      `the right hand still holds the bottle between ${before} s and placed at ${placed} s`,
    );
    assert.equal(
      holder((placed + after) / 2),
      undefined,
      `the bottle is released between placed at ${placed} s and ${after} s`,
    );
    assertLeftCustody(take);
  });

  test("touch keeps the left cup and the right bottle in hand throughout", async (): Promise<void> => {
    const take: ITake = await stage((hand: IAutoMovieVector3): AutoMovieMotionHumanChain =>
      AutoMovieMotionHumanChain.subject("actor").play({
        name: "touch",
        template: AutoMovieMotionHumanTouch.touch,
        params: {
          kind: "tap",
          hand: "right",
          prop: "bottle",
          point: "mouth",
          count: 2,
          target: {
            kind: "point",
            frame: "world",
            at: AutoMovieCoreVector3.add(hand, { x: -0.05, y: 0.2, z: 0.25 }),
            normal: { x: 0, y: 1, z: 0 },
          },
        },
      }));
    const holder: HolderAt = take.holder("bottle");
    for (const t of seeks(take.segment))
      assert.deepEqual(holder(t), { subject: "actor", side: "right" }, `the right hand holds the bottle at ${t} s`);
    assertLeftCustody(take);
  });
});

/** A staged single-act performance and its readers. */
interface ITake {
  performance: AutoMovieMotionHumanPerformance;
  segment: IAutoMovieMotionHumanSegment;
  holder(subject: string): HolderAt;
}

/**
 * Stage the performer at rest with the cup in the left hand and the bottle in
 * the right, then compose the act the author builds from the right hand's
 * rest position.
 */
async function stage(
  compose: (hand: IAutoMovieVector3) => AutoMovieMotionHumanChain,
): Promise<ITake> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const performer: IAutoMovieMotionHumanPerformer = {
    subject: "actor",
    body,
    at: { x: 0, y: 0, z: 0 },
    yaw: 0,
    proficiency: { type: "level", level: "trained" },
  };
  const neutral: AutoMovieMotionHumanPerformance = new AutoMovieMotionHumanPerformance({
    seed: "inactive-hand-custody",
    performers: [performer],
    composition: AutoMovieMotionHumanChain.subject("actor").node,
  });
  const hand: IAutoMovieVector3 =
    neutral.bones("actor")(0)[AutoMovieCoreBoneIndex.rightHand]!.worldPosition;
  const cup: IAutoMovieMotionHumanProp = {
    ...AutoMovieMotionHumanObject.prop(
      "cup",
      requireArchetypeFixture(AutoMovieArchetypeDrinkware.create({ kind: "cup" })),
      { type: "floor", at: { x: -0.3, y: 0.9, z: 0.4 }, yaw: 0 },
    ),
    held: { subject: "actor", side: "left", site: "body" },
  };
  const bottle: IAutoMovieMotionHumanProp = {
    ...AutoMovieMotionHumanObject.prop(
      "bottle",
      requireArchetypeFixture(AutoMovieArchetypeDrinkware.create({ kind: "waterBottle" })),
      { type: "floor", at: { x: 0.3, y: 0.9, z: 0.4 }, yaw: 0 },
    ),
    held: { subject: "actor", side: "right", site: "body" },
  };
  const prepared: IAutoMovieResult<AutoMovieMotionHumanPerformance, IAutoMovieMotionError> =
    AutoMovieMotionHumanPerformance.prepare({
      seed: "inactive-hand-custody",
      performers: [performer],
      props: [cup, bottle],
      composition: compose(hand).node,
    });
  if (!prepared.success) assert.fail(JSON.stringify(prepared.errors));
  const performance: AutoMovieMotionHumanPerformance = prepared.value;
  const segment: IAutoMovieMotionHumanSegment = performance.segments("actor")[0]!;
  assert.equal(segment.context.entry.holds.left, "cup", "the left hand enters holding the cup");
  assert.equal(segment.context.entry.holds.right, "bottle", "the right hand enters holding the bottle");
  return {
    performance,
    segment,
    holder: (subject: string): HolderAt => {
      const holderAt: HolderAt | undefined = segment.context.prop(subject).holderAt;
      assert.ok(holderAt !== undefined, `the ${subject} reader reports its holder`);
      return holderAt;
    },
  };
}

/**
 * The left hand holds the cup with its opening grip at every seek, and a
 * reseek reads the same grip exactly.
 */
function assertLeftCustody(take: ITake): void {
  const holder: HolderAt = take.holder("cup");
  const bones: (t: number) => IAutoMovieResolvedBones =
    take.performance.preparePerformer("actor").prepareBones(["leftHand"]);
  const propAt: (t: number) => IAutoMovieRigidTransform = take.performance.prop("cup");
  const relative: (t: number) => IAutoMovieRigidTransform = (t: number): IAutoMovieRigidTransform => {
    const wrist: IAutoMovieResolvedBone = bones(t)[AutoMovieCoreBoneIndex.leftHand]!;
    return AutoMovieCoreRigidTransform.prepareRelative({
      position: wrist.worldPosition,
      rotation: wrist.worldRotation,
    })(propAt(t));
  };
  const opening: IAutoMovieRigidTransform = relative(take.segment.offset);
  const seen: Map<number, IAutoMovieRigidTransform> = new Map();
  for (const t of seeks(take.segment)) {
    assert.deepEqual(holder(t), { subject: "actor", side: "left" }, `the left hand holds the cup at ${t} s`);
    const shown: IAutoMovieRigidTransform = relative(t);
    assert.ok(
      nclose(AutoMovieCoreVector3.distance(shown.position, opening.position), 0, GRIP_ERROR) &&
        nclose(AutoMovieCoreQuaternion.angle(shown.rotation, opening.rotation), 0, ATTITUDE_ERROR),
      `the cup keeps its opening left grip at ${t} s`,
    );
    const earlier: IAutoMovieRigidTransform | undefined = seen.get(t);
    if (earlier !== undefined) {
      const exact: boolean =
        nclose(shown.position.x, earlier.position.x, 0) &&
        nclose(shown.position.y, earlier.position.y, 0) &&
        nclose(shown.position.z, earlier.position.z, 0) &&
        nclose(shown.rotation.x, earlier.rotation.x, 0) &&
        nclose(shown.rotation.y, earlier.rotation.y, 0) &&
        nclose(shown.rotation.z, earlier.rotation.z, 0) &&
        nclose(shown.rotation.w, earlier.rotation.w, 0);
      assert.ok(exact, `a reseek at ${t} s reads the same grip`);
    }
    seen.set(t, shown);
  }
}

/** The start, every published cue and the end, sought backward, forward and again. */
function seeks(segment: IAutoMovieMotionHumanSegment): readonly number[] {
  const ordered: readonly number[] = [segment.offset, ...cues(segment), segment.end];
  return [...ordered].reverse().concat(ordered, [segment.end, segment.offset]);
}

/** The performance seconds of every published cue, in order. */
function cues(segment: IAutoMovieMotionHumanSegment): readonly number[] {
  return segment.motion.events.map(({ time }: IAutoMovieMotionEvent): number => segment.offset + time);
}

/** The performance second of a named cue the segment publishes. */
function cue(segment: IAutoMovieMotionHumanSegment, name: string): number {
  const found: IAutoMovieMotionEvent | undefined = segment.motion.events.find(
    (event: IAutoMovieMotionEvent): boolean => event.name === name,
  );
  assert.ok(found !== undefined, `publishes ${name}`);
  return segment.offset + found.time;
}
