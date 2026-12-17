import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { test } from "vitest";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreKinematics,
  AutoMovieCorePhysics,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanRest,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieScheduleEntry,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanVerdicts,
} from "../../index";

import { prepareOffset } from "../hand-placement/human-hand/prepareOffset";
import { HUMAN_SAMPLED_GAP } from "../posture-curves/sampling/HUMAN_SAMPLED_GAP";
import { inspectHumanMargin } from "../prepared-motion-travel/inspectHumanMargin";
import { prepareTravelHumanPart } from "../prepared-motion-travel/prepareTravelHumanPart";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { motionActionContext } from "../test/motions/motionActionContext";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import { rest } from "./rest";
import { readMotionFinding } from "../test/motions/readMotionFinding";

test("keeps the supporting palm on whichever arm moves to the chin", async () => {
  const body = await humanFixtureBody("f-small");
  const { sockets, regions } = body.surfaces;
  const hold = 0.5;

  for (const { params, fist, palm, elbow } of [
    {
      params: { left: "elbowSupport", right: "chinRest" },
      fist: sockets.fistRight,
      palm: sockets.palmLeft,
      elbow: regions.elbowRight,
    },
    {
      params: { left: "chinRest", right: "elbowSupport" },
      fist: sockets.fistLeft,
      palm: sockets.palmRight,
      elbow: regions.elbowLeft,
    },
  ] as const) {
    const performance = new AutoMovieMotionHumanPerformance({
      seed: "thinking-rest",
      performers: [{
        subject: "a",
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      }],
      composition: AutoMovieMotionHumanChain.subject("a").play({
        name: "rest",
        template: rest,
        params: { ...params, hold },
      }).node,
    });
    const [segment] = performance.segments("a");
    assert.ok(segment);
    const cue = segment.motion.events.find(({ name }) => name === "placed");
    assert.ok(cue !== undefined && cue.time > 0);
    const placed = segment.offset + cue.time;
    assert.ok(Math.abs(segment.end - placed - hold) <= 1e-9);

    const read = performance.bones("a");
    const partial = performance.preparePerformer("a").prepareBones([palm.bone]);
    const locations = [fist, regions.chin, palm, elbow].map(prepareLocation);
    const palmAt = prepareLocation(palm);
    const follower = palm.bone === "leftHand" ? "leftArm" : "rightArm";
    const { upper, lower, effector } = body.chains[follower]!.chain;
    function pointsAt(time: number) {
      const bones = read(time);
      return locations.map((location) => location(bones));
    }

    const times = [placed, placed + hold / 2, segment.end];
    const samples = times.map(pointsAt);
    for (const [fistAt, chinAt, palmAt, elbowAt] of samples) {
      assert.ok(
        AutoMovieCoreVector3.distance(fistAt!, chinAt!) <= AutoMovieCoreFilmTolerance.SITE,
        `${params.left}: the fist stays at the chin`,
      );
      assert.ok(
        AutoMovieCoreVector3.distance(palmAt!, elbowAt!) <= AutoMovieCoreFilmTolerance.SITE,
        `${params.left}: the palm stays at the moving elbow`,
      );
    }
    for (let index = times.length - 1; index >= 0; --index) {
      const time = times[index]!;
      assert.deepEqual(pointsAt(time), samples[index]);
      assert.deepEqual(palmAt(partial(time)), samples[index]![2]);
      const full = segment.composed.own(time).joints;
      const selected = segment.composed.own(time, [follower]).joints;
      for (const bone of [upper, lower, effector]) {
        assert.ok(full[bone]);
        assert.deepEqual(selected[bone], full[bone], `${follower} reads the driving arm`);
      }
    }
    assert.deepEqual(pointsAt(placed), samples[0]);
  }

  const failure: ReturnType<typeof readMotionFinding> = readMotionFinding(rest(motionActionContext<IAutoMovieMotionHumanRest.IParams>(body, {
    left: "elbowSupport",
    right: "side",
  })));
  assert.equal(failure.value, "elbowSupport");
});

test("lifts the wrists to either side before folding the arms, clear of each other", async () => {
  for (const name of ["m-average", "f-small"] as const) {
    const body = await humanFixtureBody(name);
    // A cut from a 0.3 s stand into crossed rest held 1.5 s.
    const take = new AutoMovieMotionHumanPerformance({
      seed: "rest-crossed",
      performers: [{
        subject: "a",
        body,
        at: { x: 0, y: 0, z: 0 },
        yaw: 0,
        proficiency: { type: "level", level: "trained" },
      }],
      props: [],
      composition: AutoMovieMotionHumanChain.subject("a")
        .play({ name: "stand", template: AutoMovieMotionHumanEveryday.stand, params: { hold: 0.3 } })
        .play({ name: "rest", template: rest, params: { left: "crossed", right: "crossed", hold: 1.5 } }).node,
    });
    const [stand, crossed] = take.segments("a");
    assert.ok(stand?.name === "stand" && crossed?.name === "rest");
    assert.ok(nclose(stand.end, 0.3) && nclose(crossed.entryTime, 0.3));
    // The rest's entry, with the cues its schedule lists.
    const { events } = take.schedule.entries.find(
      (entry): entry is IAutoMovieScheduleEntry & Required<Pick<IAutoMovieScheduleEntry, "events">> =>
        entry.index === crossed.entry && entry.events !== undefined,
    )!;
    const at = (event: string): number => events.find(({ name: e }) => e === event)!.time;
    const [lifted, placed, wrapped] = [at("lifted"), at("placed"), at("wrapped")];
    assert.ok(crossed.entryTime < lifted && lifted < placed && placed < wrapped && wrapped < crossed.end);
    assert.deepEqual(events.filter(({ name: e }) => e === "gripClosed").map(({ time }) => time), [wrapped]);
    assert.ok(nclose(crossed.end - placed, 1.5));

    // At the lift each wrist is on its own side and ahead of its forearm, the
    // right ahead of the left to pass over the left fingers.
    const bonesAt = take.bones("a");
    const lift = bonesAt(lifted);
    const x = (bone: "leftHand" | "rightHand" | "spine") => lift[AutoMovieCoreBoneIndex[bone]]!.worldPosition.x;
    const z = (bone: "leftHand" | "rightHand" | "leftLowerArm" | "rightLowerArm") =>
      lift[AutoMovieCoreBoneIndex[bone]]!.worldPosition.z;
    assert.ok(x("leftHand") > x("spine") && x("rightHand") < x("spine"));
    assert.ok(z("leftHand") > z("leftLowerArm") && z("rightHand") > z("rightLowerArm") && z("rightHand") > z("leftHand"));

    // Each palm, finger and forearm stays within the film's self-penetration
    // limit of the other arm and the thigh through the fold, wrap and hold.
    const first: number = Math.ceil(crossed.entryTime * 24);
    const times: number[] = [
      crossed.entryTime,
      (crossed.entryTime + lifted) / 2,
      lifted,
      (lifted + placed) / 2,
      ...Array.from({ length: Math.ceil(crossed.end * 24) - first }, (_, frame) => (first + frame) / 24),
      placed,
      (placed + wrapped) / 2,
      wrapped,
      crossed.end,
    ];
    const posture = take.posture("a");
    const sampled = new Map<number, { shown: IAutoMovieResolvedBones; source: ReturnType<typeof posture> }>();
    function sample(time: number) {
      const cached = sampled.get(time);
      if (cached) return cached;
      const at = time + crossed!.offset;
      const result = { shown: bonesAt(at), source: posture(at) };
      sampled.set(time, result);
      return result;
    }
    for (const [from, to] of [
      ["leftMiddleDistal", "leftUpperLeg"],
      ["rightThumbDistal", "leftUpperArm"],
      ["leftLittleProximal", "rightHand"],
      ["leftLittleIntermediate", "rightLowerArm"],
      ["leftRingDistal", "rightLowerArm"],
      ["leftHand", "rightLowerArm"],
      ["rightHand", "leftLowerArm"],
      ["rightLowerArm", "leftLowerArm"],
      ["leftHand", "rightUpperArm"],
      ["rightHand", "leftUpperArm"],
      ...(["leftLowerArm", "rightLowerArm"] as const).flatMap((arm) =>
        (["hips", "spine", "chest", "upperChest", "neck"] as const)
          .filter((bone) => body.colliders.segments.some((s) => s.bone === bone))
          .map((bone) => [arm, bone] as const)),
    ] as const) {
      const [a, b] = [from, to].map((bone) => body.colliders.segments.find((segment) => segment.bone === bone)!);
      const pairs = a!.shapes.flatMap((p) => b!.shapes.map((q) => AutoMovieCorePhysics.prepareShapePairContact(p, q)));
      const palm = (from === "leftHand" && to === "rightUpperArm") ||
        (from === "rightHand" && to === "leftUpperArm")
        ? prepareOffset(body, from === "leftHand" ? "left" : "right", "palm", "flat")().point
        : undefined;
      const nearest = palm && b!.shapes.map((shape) => AutoMovieCorePhysics.preparePhysicalShapeNearest(shape));
      if (palm || from.endsWith("LowerArm")) {
        // The source for each arm is fixed on the standing chest. Both
        // bodies move, so sum their material travel and cover both legs
        // of the endpoint test. A broad interval can include a singular
        // arm line. Subdivide it before using the local triangle bound.
        const travelA = prepareTravelHumanPart(body, crossed.motion.tracks, [], body.colliders.segments.indexOf(a!));
        const travelB = prepareTravelHumanPart(body, crossed.motion.tracks, [], body.colliders.segments.indexOf(b!));
        const failure = inspectHumanMargin(0, crossed.motion.end, (time) => {
          const { shown } = sample(time);
          const pa = colliderFrame(shown[AutoMovieCoreBoneIndex[from]]!, a!);
          const pb = colliderFrame(shown[AutoMovieCoreBoneIndex[to]]!, b!);
          return AutoMovieCoreFilmTolerance.SELF + Math.min(...pairs.map((pair) => pair(pa, pb).distance));
        }, (start, end) => {
          const span = { start, end, posture: sample(start).source };
          const bound = 2 * (travelA(span) + travelB(span));
          return bound === Infinity && end - start > HUMAN_SAMPLED_GAP ? Number.MAX_VALUE : bound;
        }, 1e-9);
        assert.equal(failure, undefined, `${name} ${from} to ${to} at ${failure?.time} s`);
      }
      for (const time of times) {
        const shown = bonesAt(time);
        const [pa, pb] = [
          colliderFrame(shown[AutoMovieCoreBoneIndex[from]]!, a!),
          colliderFrame(shown[AutoMovieCoreBoneIndex[to]]!, b!),
        ];
        const gap: number = Math.min(...pairs.map((pair) => pair(pa, pb).distance));
        if (palm && nearest && time >= placed) {
          const hand = AutoMovieCoreRigidTransform.bone(shown[AutoMovieCoreBoneIndex[from]]!);
          const socket = AutoMovieCoreRigidTransform.preparePoint(hand)(palm);
          const miss = Math.min(...nearest.map((read) => read(pb, socket, socket).distance));
          assert.ok(Math.abs(miss) <= AutoMovieCoreFilmTolerance.SITE,
            `${name} ${from} palm at ${time} s stands ${miss * 1000} mm off ${to}`);
          assert.ok(gap <= AutoMovieCoreFilmTolerance.SITE,
            `${name} ${from} surface at ${time} s stands ${gap * 1000} mm off ${to}`);
        }
        assert.ok(gap >= -AutoMovieCoreFilmTolerance.SELF, `${name} ${from} to ${to} at ${time.toFixed(3)} s: ${(gap * 1000).toFixed(1)} mm`);
      }
    }
    const report = AutoMovieMotionHumanVerdicts.read(take, 24, {
      start: crossed.entryTime - 0.1,
      end: Math.min(take.end, crossed.end + 0.1),
    });
    assert.ok(report.clean, `${name}: ${AutoMovieMotionHumanVerdicts.describe(report)}`);
  }
});

/**
 * Pin parade rest's plan: the hands hang beside the thighs at `lowered`
 * before they are placed behind the back at `placed`, and the rest holds its
 * authored seconds from there, on a small and an average body.
 */
test("lets the clasped hands hang at the sides before taking them behind the back", async () => {
  for (const name of ["m-average", "f-small"] as const) {
    const plan: NonNullable<ReturnType<typeof rest>["value"]> = requireMotionValue(rest(
      motionActionContext<IAutoMovieMotionHumanRest.IParams>(await humanFixtureBody(name), {
        left: "claspedBehind",
        right: "claspedBehind",
        hold: 1.5,
      }),
    ));
    function at(event: string): number {
      return plan.events.find(({ name: e }: typeof plan.events[number]): boolean => e === event)!.time;
    }
    const [lowered, placed] = [at("lowered"), at("placed")];
    assert.ok(0 < lowered && lowered < placed, `${name}: the hands hang before they are placed`);
    assert.ok(nclose(plan.end - placed, 1.5), `${name}: parade rest holds its 1.5 s`);
  }
});

test("preserves an active standing off-hand and admits seated entries without forcing a stand", async () => {
  const body = await humanFixtureBody("m-average");
  const baseCtx = motionActionContext<IAutoMovieMotionHumanRest.IParams>(body, {
    left: "hip",
    right: "side",
    hold: 0.6,
  });
  const activeStanding = requireMotionValue(
    rest({
      ...baseCtx,
      entry: {
        ...baseCtx.entry,
        pose: {
          ...baseCtx.entry.pose,
          joints: [
            ...baseCtx.entry.pose.joints.filter((j) => j.bone !== "rightUpperArm"),
            { bone: "rightUpperArm" as const, flexion: 70, abduction: 10, twist: 0 },
          ],
        },
      },
    }),
  );
  const rightArmTrack = activeStanding.tracks.find(
    (t) => t.type === "joint" && t.bone === "rightUpperArm",
  );
  assert.ok(rightArmTrack !== undefined && rightArmTrack.type === "joint");
  assert.equal(rightArmTrack.entered, true);
  assert.equal(rightArmTrack.angles.degree, 0);
  assert.ok(
    Math.abs(rightArmTrack.angles.coefficients[0]! - 70) <= 1e-6,
    `expected untouched rightUpperArm flexion ~70 deg, got ${rightArmTrack.angles.coefficients[0]}`,
  );

  // A seated entry placing hands on hips must stay seated instead of refusing or standing up.
  const seatedPlan = requireMotionValue(
    rest({
      ...baseCtx,
      entry: {
        ...baseCtx.entry,
        base: { kind: "seated" },
        supports: [
          ...baseCtx.entry.supports,
          { part: "seat", kind: "seat", support: { kind: "ground" } },
        ],
      },
    }),
  );
  assert.ok(seatedPlan.contacts.some((c) => c.part === "seat" && c.kind === "seat"));
});

/** Place a collider segment in the displayed frame of its bone. */
function colliderFrame(
  bone: IAutoMovieResolvedBone,
  segment: IAutoMovieMotionHumanColliders.ISegment,
): IAutoMovieRigidTransform {
  return AutoMovieCoreRigidTransform.prepareCompose({
    position: bone.worldPosition,
    rotation: bone.worldRotation,
  })({ position: segment.offset, rotation: segment.rotation });
}

/** Read a surface point on the displayed bones. */
function prepareLocation(surface: IAutoMovieHumanoidSurfaces.IFrame) {
  const locate = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(surface);
  const index = AutoMovieCoreBoneIndex[surface.bone];
  return (bones: IAutoMovieResolvedBones) => locate(bones[index]!);
}
