import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanAuthoring,
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanReach,
} from "@automovie/motions";
import { strict as assert } from "node:assert";

import {
  type IWardrobeFootTrace,
  type IWardrobeFootTraceEvent,
  WARDROBE_FOOT_TRACE,
} from "../../../../../packages/motions/src/dressing/internal/wardrobeFootTrace";
import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";
import { wardrobeTemplatePlanFixtures } from "../dressing/wardrobeTemplatePlanFixtures";

const { stagedWardrobeShoe } = wardrobeTemplatePlanFixtures;

/**
 * Pin the seated exchange to the caller's clock and retain its two supports.
 *
 * Scenarios:
 * 1. Begin with the displayed fingers touching the rear pull's solid.
 *    Check the natural clock and extend approach and insertion independently.
 * 2. The heel moves from above the opening to its seat as custody changes.
 * 3. The pelvis and opposite foot keep their supports through insertion.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Describe the held entry, independently placed passage and supports that stay planted.
 * @evidence contracts/development/testing.md#behavioral-verification Prepare the timed passage on a seated entry and resolve the displayed bones and shoe displacement.
 * @evidence contracts/development/testing.md#independent-expectations The pull collider checks closure, the clock fixes custody transfer, and the aperture and heel seat define the displayed clearance.
 */
export async function test_motions_authoring_reach_thread_footwear(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const standing = motionActionContext(body, {});
  const down = AutoMovieMotionHumanPhases.sequence(standing, {
    phases: [
      { name: "lower", length: 3.2, fixed: true, event: false },
      // Leave the seating law time to bring the hands onto the thighs.
      { name: "touch", length: 2.5, fixed: true, event: false },
      { name: "settle", length: 1, fixed: true, event: false },
    ],
  });
  const sit = AutoMovieMotionHumanAuthoring.prepare(standing, {
    phases: down,
    base: AutoMovieMotionHumanBase.sitDown(standing, {
      phases: down,
      times: { contact: "touch", seated: "settle" },
      seat: {
        at: {
          x: 0,
          y: body.measure.ankleHeight + body.measure.shank - body.measure.thighRadius,
          z: body.rest[AutoMovieEngineBoneIndex.leftFoot]!.z - 0.1,
        },
        yaw: 0,
        depth: 0.45,
      },
    }),
    parts: [],
  });
  assert.ok(sit.ends);
  const posture: IAutoMovieMotionHumanPosture =
    AutoMovieMotionHumanEvaluator.prepareRead(body, sit)(
      down.time("settle"), [], undefined, standing.entry.posture,
    );
  const { shoe, held } = stagedWardrobeShoe(body, posture);
  const entry = motionActionContext(body, {}, {
    posture: held, base: sit.ends, props: [shoe], holds: { left: shoe.subject },
    supports: sit.contacts.filter(({ end }) => end === 1),
  });
  const input = {
    limb: "rightLeg",
    garment: shoe.subject,
    opening: "opening",
    held: { hand: "left", site: "hold" },
  } as const;
  const expected = { opening: 1.796, clear: 2.3, end: 3.64 };
  const phase: string | undefined = process.env.AUTOMOVIE_FOOTWEAR_PHASE;
  const readMeasurement = prepareFootwearTrace("natural");
  const measurement =
    readMeasurement === undefined
      ? entry
      : { ...entry, [WARDROBE_FOOT_TRACE]: readMeasurement };
  const measuredAt: number = performance.now();
  // A placed-only diagnostic reproduces the expensive admission on its own.
  // The default still exercises both public commands and derives the clock.
  const measured = phase === "placed"
    ? expected
    : AutoMovieMotionHumanReach.measureThread(measurement, input);
  if (phase !== "placed") {
    console.log(`Footwear time measurement completed in ${(performance.now() - measuredAt).toFixed(0)} ms`);
    assert.ok(nclose(measured.opening, expected.opening));
    assert.ok(nclose(measured.clear, expected.clear));
    assert.ok(nclose(measured.end, expected.end));
  }
  if (phase === "measure") return;
  const phases = AutoMovieMotionHumanPhases.sequence(entry, {
    phases: [
      { name: "approach", length: 1.2 * measured.opening, fixed: true, event: false },
      { name: "insert", length: 1.4 * (measured.clear - measured.opening), fixed: true, event: false },
      { name: "seated", length: measured.end - measured.clear, fixed: true, event: false },
    ],
  });
  const readPlaced = prepareFootwearTrace("placed");
  const settled = {
    ...entry,
    settled: true as const,
    ...(readPlaced === undefined ? {} : { [WARDROBE_FOOT_TRACE]: readPlaced }),
  };
  const placedAt: number = performance.now();
  const part = AutoMovieMotionHumanReach.thread(settled, {
    ...input, phases, times: { opening: "insert", clear: "seated" },
  });
  console.log(`Footwear placed preparation completed in ${(performance.now() - placedAt).toFixed(0)} ms`);
  const opening: number = phases.time("insert");
  const clear: number = phases.time("seated");
  assert.equal(part.events.find(({ name }) => name === "opening")?.time, opening);
  assert.equal(part.events.find(({ name }) => name === "clear")?.time, clear);
  assert.ok(nclose(part.wears[0]!.start * phases.end, clear));
  assert.equal(part.wears[0]!.bone, "rightFoot");
  assert.equal(part.wears[0]!.prop, shoe.subject);
  assert.ok(part.contacts.some(({ kind, start, end }) => kind === "seat" && start === 0 && end === 1));
  assert.ok(part.contacts.some(({ part, kind, start, end }) =>
    part === "leftFoot" && kind === "plant" && start === 0 && end === 1));

  const grip = part.contacts.find(({ kind, support }) =>
    kind === "grip" && support.kind === "prop" && support.subject === shoe.subject);
  assert.ok(grip?.inHand);
  assert.equal(grip.part, "leftHand");
  assert.equal(grip.start, 0);
  assert.ok(nclose(grip.end * phases.end, clear));
  const displacement = grip.inHand;
  const motion = AutoMovieMotionHumanAuthoring.prepare(settled, {
    phases, base: part, parts: [],
  });
  const read = AutoMovieMotionHumanEvaluator.prepareRead(body, motion);
  const display = motionActionContext.prepareDisplay(body);
  const before = body.poseResolution.resolveMap(entry.entry.pose);
  const sockets = body.surfaces.sockets;
  const gripFrame = (bones: IAutoMovieResolvedBones): IAutoMovieRigidTransform => ({
    position: socketPoint(sockets.gripLeft, bones),
    rotation: bones[AutoMovieEngineBoneIndex.leftHand]!.worldRotation,
  });
  const heldOffset = AutoMovieEngineRigidTransform.prepareRelative(gripFrame(before))(shoe.frame);
  const sites = shoe.affordances!;
  const supports = [sockets.seat, sockets.heelLeft, sockets.ballLeft];
  const supported = supports.map((socket) => socketPoint(socket, before));
  const readBones = (time: number): IAutoMovieResolvedBones =>
    display(read(time, [], undefined, held)).bones;
  // Check both the heel and ball through the change of pelvic pitch and
  // while the other foot leaves the floor. The same seat socket must bear
  // throughout, including during the recovery after custody changes.
  const supportTimes: readonly number[] = [
    0, opening / 2, opening, (opening + clear) / 2, clear,
    (clear + phases.end) / 2, phases.end,
  ];
  for (const time of supportTimes) {
    const bones: IAutoMovieResolvedBones = readBones(time);
    for (const [i, socket] of supports.entries()) {
      const error: number = AutoMovieEngineVector3.distance(
        socketPoint(socket, bones),
        supported[i]!,
      );
      const within: boolean =
        error <= (i === 0 ? AutoMovieEngineFilmTolerance.SITE : AutoMovieEngineFilmTolerance.SLIP);
      let detail: string = "";
      if (!within && socket === sockets.heelLeft) {
        const track = motion.tracks.find(({ type }) => type === "posture");
        const open = track?.type === "posture" ? track.read(time) : undefined;
        const foot = (sample: IAutoMovieResolvedBones) => ({
          ankle: AutoMovieEngineRigidTransform.bone(sample[AutoMovieEngineBoneIndex.leftFoot]!),
          heel: socketPoint(sockets.heelLeft, sample),
          ball: socketPoint(sockets.ballLeft, sample),
        });
        detail = `\n${JSON.stringify({
          entered: foot(before),
          displayed: foot(bones),
          supportGoal: open?.limbs.leftLeg ?? null,
          cold: open === undefined ? null : foot(display(open).bones),
        })}`;
      }
      assert.ok(within, `${socket.bone} moved ${error} m off its support at ${time} s${detail}`);
    }
  }
  const apertureHeight: number = sites.find(({ id }) => id === "opening")!.frame.translation.y;
  const heelSeatHeight: number = sites.find(({ id }) => id === "wear")!.frame.translation.y;
  for (const time of [opening, clear]) {
    const bones: IAutoMovieResolvedBones = readBones(time);
    const hand = gripFrame(bones);
    const shifted = AutoMovieEngineRigidTransform.prepareCompose(hand)(
      displacement(time / clear, hand),
    );
    const shell = AutoMovieEngineRigidTransform.prepareCompose(shifted)(heldOffset);
    const heel = AutoMovieEngineRigidTransform.prepareRelative(shell)({
      position: socketPoint(sockets.heelRight, bones),
      rotation: shell.rotation,
    }).position;
    if (time === opening) assert.ok(heel.y > apertureHeight);
    else assert.ok(nclose(heel.y, heelSeatHeight, AutoMovieEngineFilmTolerance.SITE));

  }
}

/** Time the real public fixture's admission stages when profiling is enabled. */
function prepareFootwearTrace(
  clock: "natural" | "placed",
): IWardrobeFootTrace[typeof WARDROBE_FOOT_TRACE] {
  if (process.env.AUTOMOVIE_TEST_PROFILE !== "1") return undefined;
  const start: number = performance.now();
  const cpu: NodeJS.CpuUsage = process.cpuUsage();
  return ({
    presentation,
    stage,
    refusal,
  }: IWardrobeFootTraceEvent): void => {
    const spent: NodeJS.CpuUsage = process.cpuUsage(cpu);
    console.log(`FOOTWEAR ${JSON.stringify({
      clock,
      ...presentation,
      stage,
      wallMs: Math.round(performance.now() - start),
      cpuMs: Math.round((spent.user + spent.system) / 1000),
      ...(refusal === undefined ? {} : {
        kind: refusal.kind,
        axis: refusal.axis,
        value: refusal.value,
        reason: refusal.reason,
      }),
    })}`);
  };
}

/** Resolve a body socket on the bone it rides. */
function socketPoint(
  socket: IAutoMovieHumanoidSurfaces.IFrame,
  bones: IAutoMovieResolvedBones,
): IAutoMovieVector3 {
  return AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(socket)(
    bones[AutoMovieEngineBoneIndex[socket.bone]]!,
  );
}
