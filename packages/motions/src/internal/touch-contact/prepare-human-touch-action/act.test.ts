import assert from "node:assert/strict";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreKinematics,
  AutoMovieCoreVector3,
} from "@automovie/core";
import {
  describe,
  test,
} from "vitest";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanTouch,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanHandFrame } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHandFrame";
import { AutoMovieMotionHumanEvaluator } from "../../../primitives/human/perform/AutoMovieMotionHumanEvaluator";
import { preparePaceHumanMotion } from "../../action-placement/preparePaceHumanMotion";
import { prepareCarryHumanPosture } from "../../body-kinematics/prepareCarryHumanPosture";
import { IDENTITY } from "../../reference-frames/IDENTITY";
import { ZERO } from "../../reference-frames/ZERO";
import {
  AutoMovieMotionHumanChain,
} from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import {
  AutoMovieMotionHumanPerformance,
} from "../../../primitives/human/perform/AutoMovieMotionHumanPerformance";
import {
  AutoMovieMotionHumanTouch,
} from "../../../templates/interaction/touch/AutoMovieMotionHumanTouch";
import {
  humanFixtureBody,
} from "../../test/motions/humanFixtureBody";
import {
  humanMotionChannels,
} from "../../action-channels/humanMotionChannels";
import {
  humanMotionDrives,
} from "../../held-stroke/humanMotionDrives";
import {
  motionActionContext,
} from "../../test/motions/motionActionContext";
import { readMotionFinding } from "../../test/motions/readMotionFinding";
import { requireMotionValue } from "../../test/motions/requireMotionValue";

import { heldToolContext } from "../../test/motions/heldToolContext";
import { act } from "./act";

test("a tap with the tool tip keeps the entered grip and leaves the other hand alone", async (): Promise<void> => {
  const fixture: heldToolContext.IFixture = await heldToolContext();
  const tap: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanTouch.touch(
    fixture.context<IAutoMovieMotionHumanTouch.IParams>({
      kind: "tap",
      prop: "tool",
      point: "tip",
      count: 2,
      target: { kind: "point", frame: "world", at: fixture.surface.transform.position, normal: { x: 0, y: 1, z: 0 } },
    }),
  ));
  assert.ok(fixture.grips(tap, "tool", "right"));
  assert.ok(tap.holds.some(({ prop, side }: typeof tap.holds[number]): boolean => prop === "tool" && side === "right"));
  assert.equal(humanMotionDrives(tap, "left"), false);
});

test("an absent handhold cannot publish a grip or a contact", async (): Promise<void> => {
  const result: ReturnType<typeof act> = act(
    motionActionContext<IAutoMovieMotionHumanTouch.IParams>(await humanFixtureBody("m-average"), {
      kind: "hold",
      hand: "right",
      target: { kind: "prop", subject: "absent", point: "handle" },
    }, { offset: 3 }),
    undefined,
  );
  assert.equal(result.success, false);
  assert.equal(result.value, null);
  assert.equal(result.errors.length, 1);
  assert.equal(result.errors[0]!.kind, "affordance");
  assert.equal(result.errors[0]!.value, "absent");
  assert.equal(result.errors[0]!.location?.filmTime, 3);
});

describe("act", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  for (const [kind, region, x, z, yaw, motion, partnerEnd, offset = 0] of [
    ["hold", "shoulderLeft", 0, 0.6, 180, "still", 6],
    ["press", "shoulderLeft", -0.05, 0.55, 90, "still", 6],
    ["press", "shoulderLeft", -0.05, 0.55, 90, "moving", 6],
    ["hold", "upperArmLeft", 0.22, 0.55, 180, "still", 6],
    // Keep the original simultaneous starts and check the whole contact.
    ["hold", "shoulderLeft", 0, 0.6, 180, "simultaneous", 6],
    ["hold", "shoulderLeft", 0, 0.6, 180, "simultaneous", 4 * Math.PI],
    // The partner stops during approach. The other approach starts at a crest.
    ["hold", "shoulderLeft", 0, 0.6, 180, "stopped", 6, 5.5],
    ["hold", "shoulderLeft", 0, 0.6, 180, "moving", 4 * Math.PI, Math.PI / 2],
  ] as const)
    test(`a palm stays on the partner's ${motion === "still" ? "" : motion + " "}${region} through a ${kind}${motion === "simultaneous" ? " until partner time " + partnerEnd : ""}`, (): void => {
      const partner: IAutoMovieMotionHumanPosture = motionActionContext(body, {}, {
        at: { x, y: 0, z },
        yaw,
      }).entry.posture;
      const carry: ReturnType<ReturnType<typeof prepareCarryHumanPosture>> | undefined =
        motion === "still" ? undefined : prepareCarryHumanPosture({ position: ZERO, rotation: IDENTITY })(partner);
      function posture(t: number): IAutoMovieMotionHumanPosture {
        return carry === undefined
          ? partner
          : carry({ position: { x: 0.04 * Math.sin(t), y: 0, z: 0 }, rotation: IDENTITY });
      }
      const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTouch.IParams> =
        motionActionContext<IAutoMovieMotionHumanTouch.IParams>(
          body,
          { kind, hand: "right", effector: "palm", target: { kind: "person", subject: "b", region } },
          { offset, partners: [{ subject: "b", body, plan: { end: partnerEnd, events: [], contacts: [], posture } }] },
        );
      const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(preparePaceHumanMotion(
        (input: IAutoMovieMotionHumanActionContext): ReturnType<typeof AutoMovieMotionHumanTouch.touch> =>
          AutoMovieMotionHumanTouch.touch({ ...input, params: context.params }),
      )(context).motion);
      const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
        AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
      const display: ReturnType<typeof motionActionContext.prepareDisplay> = motionActionContext.prepareDisplay(body);
      const palm: ReturnType<typeof AutoMovieMotionHumanHandFrame.prepareOf> =
        AutoMovieMotionHumanHandFrame.prepareOf(body, "right", "palm", "flat");
      const surface: typeof body.surfaces.regions[typeof region] = body.surfaces.regions[region];
      const point: ReturnType<typeof AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint> =
        AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(surface);
      const start: number = plan.events.find((event: typeof plan.events[number]): boolean => event.name === "ready")!.time;
      const end: number = plan.events.find((event: typeof plan.events[number]): boolean => event.name === "relax")!.time;
      assert.ok(start > 0 && end > start && plan.end > end);
      if (motion === "moving" || motion === "simultaneous") {
        assert.ok(offset + end <= partnerEnd, "the partner must move through release");
        // A single fixed palm cannot satisfy both disjoint site bounds.
        if (kind === "hold" && motion === "moving")
          assert.ok(0.04 * Math.abs(Math.sin(offset + end) - Math.sin(offset + start)) > 2 * AutoMovieCoreFilmTolerance.SITE);
      } else if (motion === "stopped") {
        assert.ok(offset < partnerEnd, "the partner must still move at the start of the approach");
        assert.ok(offset + start >= partnerEnd, "the partner must have stopped before contact");
      }
      const bone: number = AutoMovieCoreBoneIndex[surface.bone];
      // A finished partner holds the last displayed pose.
      const held: IAutoMovieVector3 | undefined = motion === "moving" || motion === "simultaneous"
        ? undefined
        : point(display(posture(partnerEnd)).bones[bone]!);
      function check(t: number): void {
        const site: IAutoMovieVector3 = held ?? point(display(posture(offset + t)).bones[bone]!);
        const hand: IAutoMovieVector3 =
          palm(display(read(t, [], undefined, context.entry.posture)).bones).point;
        const gap: number = AutoMovieCoreVector3.distance(hand, site);
        assert.ok(gap <= AutoMovieCoreFilmTolerance.SITE, `${gap} m from ${region} at ${t} s`);
      }
      // Check both ends, the midpoint, every 60 Hz sample and a reverse seek.
      check(start);
      for (let frame: number = Math.floor(start * 60) + 1; frame < end * 60; ++frame) check(frame / 60);
      for (const t of [(start + end) / 2, end, start]) check(t);
    });

  test("a press with no hold leaves the partner at the instant it lands", (): void => {
    // A press has no stroke, so an authored hold of 0 puts ready and relax
    // on one instant, as the bar fight's shove plays it.
    const partner: IAutoMovieMotionHumanPosture = motionActionContext(body, {}, {
      at: { x: 0, y: 0, z: 0.6 },
      yaw: 180,
    }).entry.posture;
    const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanTouch.IParams> =
      motionActionContext<IAutoMovieMotionHumanTouch.IParams>(
        body,
        { kind: "press", hand: "right", effector: "palm", hold: 0, target: { kind: "person", subject: "b", region: "sternum" } },
        { partners: [{ subject: "b", body, plan: { end: 6, events: [], contacts: [], posture: (): IAutoMovieMotionHumanPosture => partner } }] },
      );
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(preparePaceHumanMotion(
      (input: IAutoMovieMotionHumanActionContext): ReturnType<typeof AutoMovieMotionHumanTouch.touch> =>
        AutoMovieMotionHumanTouch.touch({ ...input, params: context.params }),
    )(context).motion);
    const [ready, relax] = ["ready", "relax"].map((name: string): number =>
      plan.events.find((event: typeof plan.events[number]): boolean => event.name === name)!.time,
    ) as [number, number];
    assert.equal(ready, relax);
    assert.ok(0 < ready && relax < plan.end);
    const display: ReturnType<typeof motionActionContext.prepareDisplay> = motionActionContext.prepareDisplay(body);
    const surface = body.surfaces.regions.sternum;
    const site: IAutoMovieVector3 = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(surface)(
      display(partner).bones[AutoMovieCoreBoneIndex[surface.bone]]!,
    );
    const posture: IAutoMovieMotionHumanPosture =
      AutoMovieMotionHumanEvaluator.prepareRead(body, plan)(ready, [], undefined, context.entry.posture);
    const palm: IAutoMovieVector3 =
      AutoMovieMotionHumanHandFrame.prepareOf(body, "right", "palm", "flat")(display(posture).bones).point;
    const gap: number = AutoMovieCoreVector3.distance(palm, site);
    assert.ok(gap <= AutoMovieCoreFilmTolerance.SITE, `${gap} m from the sternum at ${ready} s`);
  });

  function perform(params: IAutoMovieMotionHumanTouch.IParams): AutoMovieMotionHumanPerformance {
    return new AutoMovieMotionHumanPerformance({
      seed: "own-arm",
      performers: [
        {
          subject: "a",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "touch",
        template: AutoMovieMotionHumanTouch.touch,
        params,
      }).node,
    });
  }

  test("a partner's shoulder out of every trial's reach keeps the planted prefix, the nominal refusal, its clock and each trial's finding", () => {
    // The partner stands 1.5 m above the floor: no rise, lean, turn or step
    // brings a palm to the shoulder, so the fixed palm and the level elbow
    // must both be refused after the nominal arm.
    const standing: IAutoMovieMotionHumanPosture = motionActionContext(body, {}, {
      at: { x: 0, y: 0, z: 0.6 },
      yaw: 180,
    }).entry.posture;
    const partner: IAutoMovieMotionHumanPosture = {
      ...standing,
      root: { ...standing.root, y: standing.root.y + 1.5 },
    };
    const hold: number = 0.5;
    const result: ReturnType<typeof AutoMovieMotionHumanTouch.touch> = AutoMovieMotionHumanTouch.touch(
      motionActionContext<IAutoMovieMotionHumanTouch.IParams>(
        body,
        { kind: "hold", hand: "right", effector: "palm", hold, target: { kind: "person", subject: "b", region: "shoulderLeft" } },
        { partners: [{ subject: "b", body, plan: { end: 6, events: [], contacts: [], posture: (): IAutoMovieMotionHumanPosture => partner } }] },
      ),
    );
    readMotionFinding(result);
    // The refused reach keeps its playable prefix, the entered base with both
    // feet planted, and lays no hand on the shoulder it never reaches.
    const kept: IAutoMovieMotionHumanPrepared | null = result.value;
    assert.ok(kept !== null);
    assert.deepEqual(
      kept.contacts.map(({ part, kind, support }): string => `${part}:${kind}:${support.kind}`).sort(),
      ["leftFoot:plant:ground", "rightFoot:plant:ground"],
    );
    const reasons: string[] = result.success ? [] : result.errors.map((error: IAutoMovieMotionError): string => error.reason);
    const fixed: number = reasons.findIndex((reason: string): boolean => reason.startsWith("fixed palm: "));
    const elbow: number = reasons.findIndex((reason: string): boolean => reason.startsWith("alternate elbow: "));
    assert.ok(fixed > 0 && elbow > fixed, JSON.stringify(reasons));
    assert.ok(
      reasons.slice(fixed).every((reason: string): boolean =>
        reason.startsWith("fixed palm: ") || reason.startsWith("alternate elbow: ")),
      JSON.stringify(reasons),
    );
    // A still hold has no stroke and no lowering leg: the nominal refusal
    // names the arrival, the dwell's end, the release and the end.
    for (const reason of reasons.slice(0, fixed)) {
      const clock: RegExpExecArray | null =
        /\(strokeStart (\d+\.\d{3}) s, strokeEnd (\d+\.\d{3}) s, relax (\d+\.\d{3}) s, end (\d+\.\d{3}) s\)$/.exec(reason);
      assert.ok(clock !== null, reason);
      const [ready, stroked, relax, end] = clock.slice(1).map(Number) as [number, number, number, number];
      assert.equal(stroked, ready, reason);
      // Each instant is printed to the millisecond.
      assert.ok(Math.abs(relax - stroked - hold) <= 0.0015, reason);
      assert.ok(0 < ready && relax < end, reason);
    }
  });

  test("refuses the hand of the arm its region lies on", () => {
    const [error] = perform({
      target: { kind: "self", region: "forearmLeft" },
      hand: "left",
      kind: "rub",
      count: 1,
    }).errors;
    assert.ok(error?.domain === "motion" &&
      /the left hand cannot touch the forearmLeft on its own arm/.test(error.reason));
  });
});

/**
 * A touch authored for one hand leaves the other hand to the prop it holds.
 *
 * The performance refuses an action that drives a hand holding a prop
 * (`humanMotionDrives`, "touch needs the right hand, which holds ..."). A
 * left-hand rub entered with a hammer in the right hand must therefore drive
 * nothing on the right.
 *
 * Scenarios:
 *
 * 1. A palm rub on a point before the body, `hand: "left"`, entered with the
 *    right hand holding a hammer, drives the left hand and no right channel or
 *    contact.
 */
test("a left-hand touch drives nothing of the right hand that holds a prop", async (): Promise<void> => {
  const body = await humanFixtureBody("m-average");
  const params: IAutoMovieMotionHumanTouch.IParams = {
    // A level counter top before the body, as upper-hammer rubs it.
    target: { kind: "point", at: { x: -0.1, y: 0.9, z: 0.4 }, frame: "world", normal: { x: 0, y: 1, z: 0 } },
    kind: "rub",
    effector: "palm",
    hand: "left",
  };
  const motion: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanTouch.touch(
    motionActionContext(body, params, { holds: { right: "hammer" } }),
  ));
  assert.ok(humanMotionDrives(motion, "left"), "the authored left hand touches");
  assert.ok(
    !humanMotionDrives(motion, "right"),
    `the held right hand is driven: tracks ${JSON.stringify(motion.tracks.map((track) => `${track.type}:${humanMotionChannels({ tracks: [track] }).join("|")}`))}, contacts ${JSON.stringify(motion.contacts.map(({ part, kind }) => `${part}:${kind}`))}`,
  );
});

/**
 * A staged miss passes its region a positive distance off it.
 *
 * `clear` stages a touch that never lands, such as a stage slap, that many
 * hand lengths off the region. A clear distance of 0 or below is refused on its
 * own axis with its value, before any part is planned.
 */
describe("act clear", async () => {
  const body = await humanFixtureBody("m-average");
  const params: IAutoMovieMotionHumanTouch.IParams = {
    target: { kind: "self", region: "chestLeft" },
    kind: "hold",
    effector: "palm",
    hand: "right",
    hold: 0.5,
  };

  test("refuses a clear distance of 0 or below", () => {
    for (const clear of [0, -0.5]) {
      const finding: IAutoMovieMotionError = readMotionFinding(act(
        motionActionContext<IAutoMovieMotionHumanTouch.IParams>(body, { ...params, clear }),
        undefined,
      ));
      assert.deepEqual([finding.kind, finding.axis, finding.value], ["parameter", "clear", clear]);
    }
  });

  test("a miss needs the partner's placed colliders even off the named cheek", () => {
    const partner: IAutoMovieMotionHumanPosture = motionActionContext(body, {}, {
      subject: "b", at: { x: 0, y: 0, z: 0.45 }, yaw: 180,
    }).entry.posture;
    const finding: IAutoMovieMotionError = readMotionFinding(AutoMovieMotionHumanTouch.touch(
      motionActionContext<IAutoMovieMotionHumanTouch.IParams>(
        body,
        {
          kind: "tap", hand: "right", count: 1, tangent: "across", clear: 0.5,
          target: { kind: "person", subject: "b", region: "cheekLeft" },
        },
        {
          partners: [{
            subject: "b",
            body: { ...body, colliders: { ...body.colliders, segments: [] } },
            plan: { end: 4, events: [], contacts: [], posture: (): IAutoMovieMotionHumanPosture => partner },
          }],
        },
      ),
    ));
    assert.deepEqual([finding.kind, finding.axis, finding.value], ["participant", "subjects", "b"]);
  });
});

/**
 * A touch admits its count, hold and tracking before any part is planned.
 *
 * Scenarios:
 *
 * 1. Observed tracking of a region, or of a prop with a held tool or a second
 *    hand, is refused on `tracking`.
 * 2. A count that is not a whole number of 1 or more is refused on `count`.
 * 3. A negative hold is refused on `hold`.
 * 4. One stroke with no dwell is admitted.
 */
describe("act admission", async () => {
  const body = await humanFixtureBody("m-average");
  const params: IAutoMovieMotionHumanTouch.IParams = {
    target: { kind: "point", at: { x: -0.1, y: 0.9, z: 0.4 }, frame: "world", normal: { x: 0, y: 1, z: 0 } },
    kind: "rub",
    effector: "palm",
    hand: "left",
  };

  function refused(authored: IAutoMovieMotionHumanTouch.IParams): unknown[] {
    const result: ReturnType<typeof act> = act(
      motionActionContext<IAutoMovieMotionHumanTouch.IParams>(body, authored, { offset: 2 }),
      undefined,
    );
    assert.equal(result.value, null);
    const finding: IAutoMovieMotionError = readMotionFinding(result);
    return [finding.kind, finding.axis, finding.value, finding.location?.filmTime];
  }

  test("refuses observed tracking of anything but a prop with one bare hand", () => {
    const prop: IAutoMovieMotionHumanTouch.IParams["target"] = { kind: "prop", subject: "tote", point: "handle" };
    for (const authored of [
      { ...params, tracking: "observed" },
      { ...params, target: prop, prop: "tool", tracking: "observed" },
      { ...params, target: prop, other: { kind: "self", region: "chestLeft" }, tracking: "observed" },
    ] as const)
      assert.deepEqual(refused(authored), ["parameter", "tracking", "observed", 2]);
  });

  test("refuses a count that is not a whole number of 1 or more", () => {
    for (const count of [0, 1.5, -1])
      assert.deepEqual(refused({ ...params, count }), ["parameter", "count", count, 2]);
  });

  test("refuses a negative hold", () => {
    assert.deepEqual(refused({ ...params, count: 1, hold: -0.1 }), ["parameter", "hold", -0.1, 2]);
  });

  test("admits one stroke with no dwell", () => {
    const result: ReturnType<typeof act> = act(
      motionActionContext<IAutoMovieMotionHumanTouch.IParams>(body, { ...params, count: 1, hold: 0 }),
      undefined,
    );
    assert.equal(result.success, true, JSON.stringify(result.success ? [] : result.errors));
  });
});

/**
 * Each performer's touch is their own, varied by the take and spread by skill.
 *
 * Scenarios:
 *
 * 1. The same seed and skill replay the same stroke travel and hold.
 * 2. Another take seed draws another travel and hold, and the touch ends at
 *    another second.
 * 3. Over the same six seeds a novice's draws vary more, relative to their
 *    mean, than an elite's.
 * 4. An authored hold is kept and not drawn.
 */
describe("act variation", async () => {
  const body = await humanFixtureBody("m-average");
  const KEYS: readonly string[] = ["touch.rub.travel", "touch.rub.hold"];
  const params: IAutoMovieMotionHumanTouch.IParams = {
    target: { kind: "point", at: { x: -0.1, y: 0.9, z: 0.4 }, frame: "world", normal: { x: 0, y: 1, z: 0 } },
    kind: "rub",
    effector: "palm",
    hand: "left",
  };

  function rub(seed: string, p: number, authored: IAutoMovieMotionHumanTouch.IParams = params): IAutoMovieMotionHumanPrepared {
    return requireMotionValue(AutoMovieMotionHumanTouch.touch({
      ...motionActionContext(body, authored, { seed }),
      skill: motionActionContext.skill(p, seed),
    }));
  }

  function drawn(motion: IAutoMovieMotionHumanPrepared): number[] {
    return KEYS.map((key: string): number => {
      const use = motion.variations.find((u): boolean => u.key === key);
      assert.ok(use !== undefined, `${key} is reported`);
      return use.value;
    });
  }

  test("replays the same stroke and hold for the same seed and skill", () => {
    assert.deepEqual(drawn(rub("take", 2 / 3)), drawn(rub("take", 2 / 3)));
  });

  test("rubs another stroke and hold under another take seed", () => {
    const a: IAutoMovieMotionHumanPrepared = rub("take-a", 2 / 3);
    const b: IAutoMovieMotionHumanPrepared = rub("take-b", 2 / 3);
    const da: number[] = drawn(a);
    const db: number[] = drawn(b);
    assert.ok(da.every((x: number, i: number): boolean => x !== db[i]), `${da} vs ${db}`);
    assert.ok(a.end !== b.end, `the touches end at ${a.end} and ${b.end}`);
  });

  test("scatters a novice's touch more than an elite's", () => {
    // Each measure's coefficient of variation over the same six seeds.
    const spread = (p: number): number[] => {
      const draws: number[][] = Array.from({ length: 6 }, (_, i: number): number[] => drawn(rub(`spread-${i}`, p)));
      return KEYS.map((_: string, k: number): number => {
        const values: number[] = draws.map((d: number[]): number => d[k]!);
        const mean: number = values.reduce((sum: number, v: number): number => sum + v, 0) / values.length;
        const variance: number = values.reduce((sum: number, v: number): number => sum + (v - mean) ** 2, 0) / values.length;
        return Math.sqrt(variance) / mean;
      });
    };
    const novice: number[] = spread(0);
    const elite: number[] = spread(1);
    KEYS.forEach((key: string, k: number): void =>
      assert.ok(novice[k]! > elite[k]!, `${key}: novice ${novice[k]} elite ${elite[k]}`),
    );
  });

  test("keeps an authored hold", () => {
    const motion: IAutoMovieMotionHumanPrepared = rub("take", 2 / 3, { ...params, hold: 0.5 });
    assert.ok(!motion.variations.some(({ key }): boolean => key === "touch.rub.hold"), "the authored hold is not drawn");
  });
});
