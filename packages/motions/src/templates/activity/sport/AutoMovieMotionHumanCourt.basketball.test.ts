import assert from "node:assert/strict";
import { performance } from "node:perf_hooks";
import { describe, test } from "vitest";
import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreKinematics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionPropLaunch,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanVerdicts } from "../../../audit/AutoMovieMotionHumanVerdicts";
import { AutoMovieMotionHumanFrame as Frame } from "../../../primitives/human/authoring/pose/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanHandFrame } from "../../../primitives/human/authoring/hand/AutoMovieMotionHumanHandFrame";
import { AutoMovieMotionHumanChain } from "../../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanEveryday } from "../../everyday/tasks/AutoMovieMotionHumanEveryday";
import { AutoMovieMotionHumanGait } from "../../locomotion/walking/AutoMovieMotionHumanGait";
import { AutoMovieMotionHumanEvaluator } from "../../../primitives/human/perform/AutoMovieMotionHumanEvaluator";
import { AutoMovieMotionHumanPerformance } from "../../../primitives/human/perform/AutoMovieMotionHumanPerformance";
import { AutoMovieMotionHumanPosture } from "../../../primitives/human/posture/AutoMovieMotionHumanPosture";
import { AutoMovieMotionHumanCourt as Court } from "./AutoMovieMotionHumanCourt";
import { ballPossessions } from "../../../internal/test/motions/authoring/ballPossessions";
import { humanFixtureBody } from "../../../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../../../internal/test/motions/motionActionContext";
import { readMotionFinding } from "../../../internal/test/motions/readMotionFinding";
import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";
import { stockCourtBall } from "../../../internal/test/motions/stockCourtBall";

function heldBallOptions(
  body: IAutoMovieMotionHumanBody,
  ball: IAutoMovieMotionHumanProp,
  side: "left" | "right" = "right",
  bothHands: boolean = false,
): {
  options: motionActionContext.IOptions;
  localCentre: IAutoMovieVector3;
  radius: number;
} {
  const [shape] = ball.shapes ?? [];
  if (shape?.kind !== "sphere") throw new Error("Expected a basketball sphere");
  const entry = motionActionContext(body, {}).entry;
  const palm = AutoMovieMotionHumanHandFrame.prepareOfPose(
    body,
    side,
    "palm",
  )(entry.pose);
  const centre: IAutoMovieVector3 = AutoMovieCoreVector3.addScaled(
    palm.point,
    palm.normal,
    shape.radius,
  );
  const frame: IAutoMovieRigidTransform = {
    position: AutoMovieCoreVector3.subtract(centre, shape.transform.position),
    rotation: ball.frame.rotation,
  };
  return {
    options: {
      seed: "basketball-test",
      holds: bothHands
        ? { left: ball.subject, right: ball.subject }
        : { [side]: ball.subject },
      props: [{ ...ball, frame }],
    },
    localCentre: shape.transform.position,
    radius: shape.radius,
  };
}

function assertOrderIndependentSamples(
  body: IAutoMovieMotionHumanBody,
  context: IAutoMovieMotionHumanActionContext,
  plan: IAutoMovieMotionHumanPrepared,
  times: readonly number[],
): number {
  const posture = AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
  const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
  const bones = body.poseResolution.prepareBones([
    "hips",
    "leftHand",
    "rightHand",
    "leftFoot",
    "rightFoot",
  ]);
  const inputs = plan.inputs.map(({ target, delay }) => ({
    read: Frame.prepareSample(context, { target }),
    delay: delay ?? 0,
  }));
  function readAt(t: number): IAutoMovieResolvedBones {
    return bones.map(
      display(
        posture(
          t,
          inputs.map(
            ({ read, delay }): IAutoMovieMotionFrameSample =>
              requireMotionValue(read(t - delay)),
          ),
          undefined,
          context.entry.posture,
        ),
      ),
    );
  }
  const forward: IAutoMovieResolvedBones[] = times.map(readAt);
  const reversed: IAutoMovieResolvedBones[] = [...times].reverse().map(readAt);
  reversed.reverse();
  const shuffledOrder: number[] = times
    .map((_, i) => i)
    .sort((a, b) => ((a * 7 + 3) % times.length) - ((b * 7 + 3) % times.length));
  const t0: number = performance.now();
  const shuffled: IAutoMovieResolvedBones[] = new Array(times.length);
  for (const idx of shuffledOrder) shuffled[idx] = readAt(times[idx]!);
  const elapsedMs: number = performance.now() - t0;

  for (let i: number = 0; i < times.length; ++i) {
    for (const boneIndex of [
      AutoMovieCoreBoneIndex.hips,
      AutoMovieCoreBoneIndex.leftHand,
      AutoMovieCoreBoneIndex.rightHand,
      AutoMovieCoreBoneIndex.leftFoot,
      AutoMovieCoreBoneIndex.rightFoot,
    ]) {
      assert.ok(
        vclose(
          forward[i]![boneIndex]!.worldPosition,
          reversed[i]![boneIndex]!.worldPosition,
          1e-9,
        ),
        `reverse-order determinism at t=${times[i]}s`,
      );
      assert.ok(
        vclose(
          forward[i]![boneIndex]!.worldPosition,
          shuffled[i]![boneIndex]!.worldPosition,
          1e-9,
        ),
        `shuffled-order determinism at t=${times[i]}s`,
      );
    }
  }
  return elapsedMs / times.length;
}

describe("basketball jump shot", () => {
  test("prepares two-foot elevation, apex release, landing, ball arrival and refusals", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const ball = stockCourtBall();
    const rim: IAutoMovieVector3 = { x: 0, y: 3.05, z: 3.8 };
    const params: Court.IJumpShot = {
      prop: ball.subject,
      at: rim,
      apex: 0.3,
      push: 0.36,
      flightDuration: 0.82,
      recover: 0.32,
    };
    const { options, localCentre } = heldBallOptions(body, ball, "right");
    const context = motionActionContext(body, params, options);

    const t0: number = performance.now();
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
      Court.jumpShot(context),
    );
    const prepareMs: number = performance.now() - t0;

    assert.equal(plan.decisive, "release");
    assert.equal(plan.ends?.kind, "standing");
    assert.equal(plan.launches.length, 1);
    const eventNames: string[] = plan.events.map(({ name }) => name);
    for (const required of ["gather", "takeoff", "release", "follow", "touchdown", "stood"])
      assert.ok(eventNames.includes(required), `event ${required} present in ${JSON.stringify(eventNames)}`);

    const takeoffAt: number = plan.events.find(({ name }) => name === "takeoff")!.time;
    const releaseAt: number = plan.events.find(({ name }) => name === "release")!.time;
    const touchdownAt: number = plan.events.find(({ name }) => name === "touchdown")!.time;
    assert.ok(takeoffAt > 0 && releaseAt > takeoffAt && touchdownAt > releaseAt && plan.end > touchdownAt);
    const launch: IAutoMovieMotionPropLaunch = plan.launches[0]!;
    assert.ok(nclose(launch.time, releaseAt, 1e-9));

    const sampleMs: number = assertOrderIndependentSamples(body, context, plan, [
      0,
      takeoffAt * 0.5,
      takeoffAt,
      releaseAt,
      touchdownAt,
      plan.end - 1e-4,
    ]);
    assert.ok(sampleMs < 5, `O(1) sample time should be tiny (${sampleMs.toFixed(3)} ms)`);
    assert.ok(prepareMs < 5000, `prepare completed cleanly (${prepareMs.toFixed(1)} ms)`);

    // Full Performance playback verifies airborne elevation and exact rim arrival.
    const take = new AutoMovieMotionHumanPerformance({
      seed: "jump-shot-play",
      performers: [
        {
          subject: "shooter",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [{ ...ball, held: { subject: "shooter", side: "right", site: "grip" } }],
      composition: AutoMovieMotionHumanChain.subject("shooter").play({
        name: "jumpShot",
        anchor: "shot",
        template: Court.jumpShot,
        params,
      }).node,
    });
    assert.deepEqual(take.errors, []);
    const rootAt = take.pose("shooter");
    const bonesAt = take.bones("shooter");
    const hipEntry: number = rootAt(0).root!.translation.y;
    const hipApex: number = rootAt(releaseAt).root!.translation.y;
    assert.ok(hipApex - hipEntry > 0.22, `shooter rises toward apex (gain ${(hipApex - hipEntry).toFixed(3)} m)`);
    const handAtRelease: number = bonesAt(releaseAt)[AutoMovieCoreBoneIndex.rightHand]!.worldPosition.y;
    const headAtRelease: number = bonesAt(releaseAt)[AutoMovieCoreBoneIndex.head]!.worldPosition.y;
    assert.ok(handAtRelease > headAtRelease, `shooting hand releases high above head (${handAtRelease.toFixed(3)} vs ${headAtRelease.toFixed(3)})`);

    const flight = take.flights(ball.subject)[0]!;
    const propAt = take.prop(ball.subject);
    const arrivalFrame: IAutoMovieRigidTransform = propAt(flight.launch + 0.82);
    const arrivalCentre: IAutoMovieVector3 = AutoMovieCoreVector3.add(
      arrivalFrame.position,
      AutoMovieCoreQuaternion.rotateVector(arrivalFrame.rotation, localCentre),
    );
    assert.ok(vclose(arrivalCentre, rim, 1e-5), `ball centre reaches rim: ${JSON.stringify(arrivalCentre)}`);

    // Elevation-angle aim (52° default, Tran & Silverberg 2008) also prepares cleanly.
    const anglePlan = requireMotionValue(
      Court.jumpShot(
        motionActionContext(
          body,
          { prop: ball.subject, at: rim, apex: 0.28, elevation: 52 },
          options,
        ),
      ),
    );
    assert.equal(anglePlan.launches.length, 1);

    // Two-hand held entry (e.g. after stageCatch) also works cleanly.
    const twoHand = heldBallOptions(body, ball, "right", true);
    const twoHandPlan = requireMotionValue(
      Court.jumpShot(motionActionContext(body, params, twoHand.options)),
    );
    assert.equal(twoHandPlan.launches.length, 1);

    // Verdicts clean on skate and balance (two-foot Flight.takeoff toe pivot is tracked separately).
    const verdict = AutoMovieMotionHumanVerdicts.read(take);
    assert.deepEqual(
      verdict.findings.filter(({ check }) => ["skate", "balance"].includes(check)),
      [],
    );

    // Refusals: loose ball and invalid parameters.
    const loose = readMotionFinding(
      Court.jumpShot(motionActionContext(body, params, { ...options, holds: {} })),
    );
    assert.deepEqual([loose.kind, loose.axis], ["affordance", "prop"]);
    const badApex = readMotionFinding(
      Court.jumpShot(motionActionContext(body, { ...params, apex: 0 }, options)),
    );
    assert.deepEqual([badApex.kind, badApex.axis], ["parameter", "apex"]);
    const badElevation = readMotionFinding(
      Court.jumpShot(
        motionActionContext(
          body,
          { prop: ball.subject, at: rim, elevation: 95 },
          options,
        ),
      ),
    );
    assert.deepEqual([badElevation.kind, badElevation.axis], ["parameter", "elevation"]);
  });
});

describe("basketball layup", () => {
  test("launches directly out of a running one-foot stride and also supports two-foot jump-stop", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const ball = stockCourtBall();
    const rimTarget: IAutoMovieVector3 = { x: -0.15, y: 3.15, z: 2.2 };

    // Construct a running one-foot left plant with right leg lifted in stride (WABC Vol. 1 pp. 201-202).
    const baseCtx = motionActionContext(body, {});
    const joints: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const { bone, flexion, abduction, twist } of baseCtx.entry.pose.joints)
      joints[bone] = [flexion ?? 0, abduction ?? 0, twist ?? 0];
    // Basketball layup knee drive (WABC Vol. 1 p. 202): shooting-side knee drives high.
    joints.rightUpperLeg = [55, 0, 0];
    joints.rightLowerLeg = [90, 0, 0];
    const stridePosture: IAutoMovieMotionHumanPosture = {
      ...baseCtx.entry.posture,
      joints,
      limbs: {},
    };
    const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
    const resolved: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
      display(stridePosture),
    );
    const soleLeftSocket = body.surfaces.sockets.soleLeft;
    const soleLeft: IAutoMovieVector3 =
      AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
        soleLeftSocket,
      )(resolved[AutoMovieCoreBoneIndex[soleLeftSocket.bone]]!);

    const { options, localCentre } = heldBallOptions(body, ball, "right");
    const runVelocity: IAutoMovieVector3 = { x: 0, y: 0, z: 0.45 };
    const bound = motionActionContext(body, {}, {
      ...options,
      posture: stridePosture,
      supports: [
        {
          kind: "plant",
          part: "leftFoot",
          support: { kind: "ground", height: soleLeft.y },
        },
      ],
    });
    const runningParams: Court.ILayup = {
      prop: ball.subject,
      at: rimTarget,
      hand: "right",
      feet: "left",
      apex: 0.28,
      push: 0.24,
      depth: 48,
      flightDuration: 0.35,
    };
    const runningCtx: IAutoMovieMotionHumanActionContext<Court.ILayup> = {
      ...bound,
      params: runningParams,
      entry: {
        ...bound.entry,
        feet: {
          ...bound.entry.feet,
          right: { ...bound.entry.feet.right, planted: false },
        },
        velocity: { ...bound.entry.velocity, linear: runVelocity },
      },
    };

    const oneFootPlan: IAutoMovieMotionHumanPrepared = requireMotionValue(
      Court.layup(runningCtx),
    );
    assert.equal(oneFootPlan.decisive, "release");
    assert.equal(oneFootPlan.ends?.kind, "airborne");
    assert.equal(oneFootPlan.launches.length, 1);
    assert.ok(
      oneFootPlan.contacts.some(({ part, kind }) => part === "leftFoot" && kind === "plant"),
      "left takeoff foot bears before launch",
    );
    assert.ok(
      oneFootPlan.contacts.some(({ part, kind }) => part === "leftFoot" && kind === "pivot"),
      "left takeoff foot rolls onto ball before launch",
    );
    const takeoffAt: number = oneFootPlan.events.find(({ name }) => name === "takeoff")!.time;
    const releaseAt: number = oneFootPlan.events.find(({ name }) => name === "release")!.time;

    // Verify forward momentum carried continuously across takeoff and order-independent sampling.
    assertOrderIndependentSamples(body, runningCtx, oneFootPlan, [
      0,
      takeoffAt * 0.5,
      takeoffAt,
      releaseAt,
      oneFootPlan.end - 1e-4,
    ]);
    const readPosture = AutoMovieMotionHumanEvaluator.prepareRead(body, oneFootPlan);
    const zStart: number = readPosture(0, [], undefined, runningCtx.entry.posture).root.z;
    const zTakeoff: number = readPosture(takeoffAt, [], undefined, runningCtx.entry.posture).root.z;
    const zRelease: number = readPosture(releaseAt, [], undefined, runningCtx.entry.posture).root.z;
    assert.ok(
      zTakeoff > zStart + 0.08 && zRelease > zTakeoff + 0.08,
      `running layup carries forward travel continuously (${zStart.toFixed(3)} -> ${zTakeoff.toFixed(3)} -> ${zRelease.toFixed(3)})`,
    );

    // Two-foot jump-stop layup in Performance lands cleanly and delivers ball to target.
    const jumpStopParams: Court.ILayup = {
      prop: ball.subject,
      at: { x: 0, y: 3.1, z: 1.4 },
      hand: "right",
      feet: "both",
      apex: 0.3,
      push: 0.34,
      flightDuration: 0.36,
      recover: 0.32,
    };
    const take = new AutoMovieMotionHumanPerformance({
      seed: "layup-jump-stop",
      performers: [
        {
          subject: "finisher",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [{ ...ball, held: { subject: "finisher", side: "right", site: "grip" } }],
      composition: AutoMovieMotionHumanChain.subject("finisher").play({
        name: "layup",
        anchor: "finish",
        template: Court.layup,
        params: jumpStopParams,
      }).node,
    });
    assert.deepEqual(take.errors, []);
    const flight = take.flights(ball.subject)[0]!;
    const arrivalFrame = take.prop(ball.subject)(flight.launch + 0.36);
    const arrivalCentre = AutoMovieCoreVector3.add(
      arrivalFrame.position,
      AutoMovieCoreQuaternion.rotateVector(arrivalFrame.rotation, localCentre),
    );
    assert.ok(vclose(arrivalCentre, jumpStopParams.at, 1e-5), "jump-stop layup reaches rim target");

    // Refusal when one-foot takeoff requested while both feet are planted.
    const twoPlantedRefusal = readMotionFinding(
      Court.layup(
        motionActionContext(
          body,
          { ...jumpStopParams, feet: "left" },
          options,
        ),
      ),
    );
    assert.equal(twoPlantedRefusal.axis, "feet");
  });
});

describe("basketball rebound and box-out", () => {
  test("rebound jumps to overhead two-hand grab and chins cleanly on landing", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const params: Court.IRebound = {
      at: { x: 0, y: 2.75, z: 0.6 },
      apex: 0.32,
      push: 0.34,
      recover: 0.34,
    };
    const context = motionActionContext(body, params, { seed: "court-rebound" });
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
      Court.rebound(context),
    );
    assert.equal(plan.decisive, "grab");
    assert.equal(plan.ends?.kind, "standing");
    const grabAt: number = plan.events.find(({ name }) => name === "grab")!.time;
    const secureAt: number = plan.events.find(({ name }) => name === "secure")!.time;

    assertOrderIndependentSamples(body, context, plan, [
      0,
      grabAt * 0.5,
      grabAt,
      secureAt,
      plan.end - 1e-4,
    ]);

    const take = new AutoMovieMotionHumanPerformance({
      seed: "court-rebound",
      performers: [
        {
          subject: "rebounder",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("rebounder").play({
        name: "rebound",
        template: Court.rebound,
        params,
      }).node,
    });
    assert.deepEqual(take.errors, []);
    const bones = take.bones("rebounder");
    const atGrab = bones(grabAt);
    const atSecure = bones(secureAt);
    const headGrabY: number = atGrab[AutoMovieCoreBoneIndex.head]!.worldPosition.y;
    const leftGrabY: number = atGrab[AutoMovieCoreBoneIndex.leftHand]!.worldPosition.y;
    const rightGrabY: number = atGrab[AutoMovieCoreBoneIndex.rightHand]!.worldPosition.y;
    assert.ok(
      leftGrabY > headGrabY && rightGrabY > headGrabY,
      `both hands reach above head at grab (${leftGrabY.toFixed(3)}, ${rightGrabY.toFixed(3)} vs head ${headGrabY.toFixed(3)})`,
    );
    const leftSecureY: number = atSecure[AutoMovieCoreBoneIndex.leftHand]!.worldPosition.y;
    const rightSecureY: number = atSecure[AutoMovieCoreBoneIndex.rightHand]!.worldPosition.y;
    assert.ok(
      leftSecureY < leftGrabY - 0.35 && rightSecureY < rightGrabY - 0.35,
      "both hands pull down cleanly to chin-secure height on landing",
    );
    const reboundVerdict = AutoMovieMotionHumanVerdicts.read(take);
    assert.deepEqual(
      reboundVerdict.findings.filter(({ check }) => ["skate", "balance"].includes(check)),
      [],
    );

    // Yield mode opens arms/hands for overlaid stageCatch.
    const yieldPlan = requireMotionValue(
      Court.rebound(motionActionContext(body, { ...params, arms: "yield" })),
    );
    assert.deepEqual(yieldPlan.yields, ["leftArm", "leftHand", "rightArm", "rightHand"]);

    // Refusal on invalid apex.
    const badApex = readMotionFinding(
      Court.rebound(motionActionContext(body, { ...params, apex: -0.1 })),
    );
    assert.deepEqual([badApex.kind, badApex.axis], ["parameter", "apex"]);
  });

  test("boxOut holds a low planted rebounding seal with wide bar arms and clean verdicts", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const rim: IAutoMovieVector3 = { x: 0, y: 3.05, z: 2.5 };
    const params: Court.IBoxOut = {
      hold: 0.75,
      at: rim,
      depth: 0.095,
      pitch: 14,
    };
    const context = motionActionContext(body, params, { seed: "court-boxout" });
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
      Court.boxOut(context),
    );
    assert.equal(plan.decisive, "ready");
    const readyAt: number = plan.events.find(({ name }) => name === "ready")!.time;
    const relaxAt: number = plan.events.find(({ name }) => name === "relax")!.time;
    assert.ok(nclose(readyAt, 0.32, 1e-9) && nclose(relaxAt, 1.07, 1e-9));

    assertOrderIndependentSamples(body, context, plan, [
      0,
      readyAt,
      (readyAt + relaxAt) / 2,
      relaxAt,
      plan.end - 1e-4,
    ]);

    const take = new AutoMovieMotionHumanPerformance({
      seed: "court-boxout-pair",
      performers: [
        {
          subject: "attacker",
          body,
          at: { x: 0, y: 0, z: -0.95 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
        {
          subject: "defender",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: {
        type: "parallel",
        parts: [
          AutoMovieMotionHumanChain.subject("attacker").play({
            name: "stand",
            template: AutoMovieMotionHumanEveryday.stand,
            params: { hold: 1.6, sway: 0 },
          }).node,
          AutoMovieMotionHumanChain.subject("defender").play({
            name: "boxOut",
            template: Court.boxOut,
            params: { ...params, opponent: "attacker" },
          }).node,
        ],
      },
    });
    assert.deepEqual(take.errors, []);
    const bones = take.bones("defender");
    const hipsStart: number = bones(0)[AutoMovieCoreBoneIndex.hips]!.worldPosition.y;
    const hipsMid: number = bones((readyAt + relaxAt) / 2)[AutoMovieCoreBoneIndex.hips]!.worldPosition.y;
    assert.ok(
      hipsStart - hipsMid > 0.1,
      `box-out drops hips into low rebounding crouch (drop ${(hipsStart - hipsMid).toFixed(3)} m)`,
    );
    const leftHandX: number = bones(readyAt)[AutoMovieCoreBoneIndex.leftHand]!.worldPosition.x;
    const rightHandX: number = bones(readyAt)[AutoMovieCoreBoneIndex.rightHand]!.worldPosition.x;
    assert.ok(
      leftHandX - rightHandX > 0.45,
      `box-out arms spread wide to seal lane (span ${(leftHandX - rightHandX).toFixed(3)} m)`,
    );

    const soles = (["heelLeft", "ballLeft", "heelRight", "ballRight"] as const).map(
      (name) => {
        const frame = body.surfaces.sockets[name];
        return {
          name,
          index: AutoMovieCoreBoneIndex[frame.bone],
          place: AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(frame),
        };
      },
    );
    const entryBones = bones(0);
    const anchors = soles.map((s) => s.place(entryBones[s.index]!));
    for (const t of [0.16, readyAt, (readyAt + relaxAt) / 2, relaxAt, plan.end - 1e-4]) {
      const shown = bones(t);
      for (let i: number = 0; i < soles.length; ++i) {
        const slip: number = AutoMovieCoreVector3.distance(
          soles[i]!.place(shown[soles[i]!.index]!),
          anchors[i]!,
        );
        assert.ok(
          slip <= AutoMovieCoreFilmTolerance.SLIP,
          `${soles[i]!.name} holds plant at ${t}s (${slip.toFixed(5)} m)`,
        );
      }
    }

    const verdict = AutoMovieMotionHumanVerdicts.read(take);
    assert.deepEqual(
      verdict.findings.filter(({ check }) => ["skate", "floor", "balance", "partner"].includes(check)),
      [],
    );

    // Refusals: nonpositive hold, negative relax and self-opponent.
    const badHold = readMotionFinding(
      Court.boxOut(motionActionContext(body, { hold: 0 })),
    );
    assert.deepEqual([badHold.kind, badHold.axis], ["parameter", "hold"]);
    const badRelax = readMotionFinding(
      Court.boxOut(motionActionContext(body, { hold: 0.5, relax: -0.1 })),
    );
    assert.deepEqual([badRelax.kind, badRelax.axis], ["parameter", "relax"]);
    const selfOpponent = readMotionFinding(
      Court.boxOut(motionActionContext(body, { hold: 0.5, opponent: context.subject })),
    );
    assert.deepEqual([selfOpponent.kind, selfOpponent.axis], ["participant", "opponent"]);
  });

  test("boxOut with relax 0 stays in the deep crouched seal through end without returning upright", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const rim: IAutoMovieVector3 = { x: 0, y: 3.05, z: 2.5 };
    const params: Court.IBoxOut = {
      hold: 0.6,
      at: rim,
      depth: 0.1,
      pitch: 18,
      relax: 0,
    };
    const context = motionActionContext(body, params, { seed: "court-boxout-hold" });
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
      Court.boxOut(context),
    );
    const readyAt: number = plan.events.find(({ name }) => name === "ready")!.time;
    const relaxAt: number = plan.events.find(({ name }) => name === "relax")!.time;
    assert.ok(nclose(relaxAt, plan.end, 1e-9), "relax aligns with end when relax is 0");
    assert.ok(nclose(plan.end, readyAt + params.hold, 1e-9));

    const take = new AutoMovieMotionHumanPerformance({
      seed: "court-boxout-hold-play",
      performers: [
        {
          subject: "defender",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("defender").play({
        name: "boxOut",
        template: Court.boxOut,
        params,
      }).node,
    });
    assert.deepEqual(take.errors, []);
    const bones = take.bones("defender");
    const hipsStart: number = bones(0)[AutoMovieCoreBoneIndex.hips]!.worldPosition.y;
    const hipsEnd: number = bones(take.end - 1e-4)[AutoMovieCoreBoneIndex.hips]!.worldPosition.y;
    assert.ok(
      hipsStart - hipsEnd > 0.14,
      `boxOut(relax: 0) stays deeply crouched at end (drop ${(hipsStart - hipsEnd).toFixed(3)} m)`,
    );
    const leftEndX: number = bones(take.end - 1e-4)[AutoMovieCoreBoneIndex.leftHand]!.worldPosition.x;
    const rightEndX: number = bones(take.end - 1e-4)[AutoMovieCoreBoneIndex.rightHand]!.worldPosition.x;
    assert.ok(
      leftEndX - rightEndX > 0.45,
      `boxOut(relax: 0) keeps wide bar arms at end (span ${(leftEndX - rightEndX).toFixed(3)} m)`,
    );
    const verdict = AutoMovieMotionHumanVerdicts.read(take);
    assert.deepEqual(verdict.findings, []);
  });

  test("ready holds an athletic crouched stance with bent elbows, fast prepare, clean verdicts and head yield", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const ballSpot: IAutoMovieVector3 = { x: 0, y: 1.5, z: 3 };
    const params: Court.IReady = {
      hold: 0.8,
      at: ballSpot,
    };
    const context = motionActionContext(body, params, { seed: "court-ready" });
    const t0: number = performance.now();
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
      Court.ready(context),
    );
    const prepareMs: number = performance.now() - t0;
    assert.equal(plan.decisive, "ready");
    assert.ok(prepareMs < 500, `ready prepares quickly (${prepareMs.toFixed(1)} ms)`);
    const readyAt: number = plan.events.find(({ name }) => name === "ready")!.time;
    const relaxAt: number = plan.events.find(({ name }) => name === "relax")!.time;
    assert.ok(nclose(relaxAt, plan.end, 1e-9), "ready defaults to relax: 0 so posture stays crouched at end");

    const sampleMs: number = assertOrderIndependentSamples(body, context, plan, [
      0,
      readyAt * 0.5,
      readyAt,
      (readyAt + plan.end) / 2,
      plan.end - 1e-4,
    ]);
    assert.ok(sampleMs < 5, `O(1) sample time stays tiny (${sampleMs.toFixed(3)} ms)`);

    const take = new AutoMovieMotionHumanPerformance({
      seed: "court-ready-play",
      performers: [
        {
          subject: "wing",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("wing").play({
        name: "ready",
        template: Court.ready,
        params,
      }).node,
    });
    assert.deepEqual(take.errors, []);
    const bones = take.bones("wing");
    const hipsStart: number = bones(0)[AutoMovieCoreBoneIndex.hips]!.worldPosition.y;
    const hipsEnd: number = bones(take.end - 1e-4)[AutoMovieCoreBoneIndex.hips]!.worldPosition.y;
    assert.ok(
      hipsStart - hipsEnd > 0.14,
      `ready holds a deep athletic crouch at end (drop ${(hipsStart - hipsEnd).toFixed(3)} m)`,
    );
    const handStart = bones(0)[AutoMovieCoreBoneIndex.rightHand]!.worldPosition;
    const handEnd = bones(take.end - 1e-4)[AutoMovieCoreBoneIndex.rightHand]!.worldPosition;
    assert.ok(
      handEnd.z > handStart.z + 0.18 && handEnd.y > handStart.y + 0.08,
      `ready raises and carries hands forward rather than hanging in attention pose (z ${handStart.z.toFixed(3)}->${handEnd.z.toFixed(3)}, y ${handStart.y.toFixed(3)}->${handEnd.y.toFixed(3)})`,
    );
    const endPosture = take.posture("wing")(take.end - 1e-4);
    assert.ok(
      (endPosture.joints.rightLowerArm?.[0] ?? 0) > 60 &&
        (endPosture.joints.leftLowerArm?.[0] ?? 0) > 60,
      "both elbows stay actively bent in the athletic ready stance",
    );
    assert.deepEqual(AutoMovieMotionHumanVerdicts.read(take).findings, []);

    // Optional positive relax returns smoothly toward upright.
    const relaxedTake = new AutoMovieMotionHumanPerformance({
      seed: "court-ready-relax",
      performers: [
        {
          subject: "wing",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("wing").play({
        name: "ready",
        template: Court.ready,
        params: { hold: 0.5, relax: 0.34, at: ballSpot },
      }).node,
    });
    assert.deepEqual(relaxedTake.errors, []);
    const relaxedBones = relaxedTake.bones("wing");
    assert.ok(
      relaxedBones(relaxedTake.end - 1e-4)[AutoMovieCoreBoneIndex.hips]!.worldPosition.y >
        relaxedBones(0.5)[AutoMovieCoreBoneIndex.hips]!.worldPosition.y + 0.1,
      "explicit positive relax returns upright smoothly",
    );

    // Without at/opponent, ready yields head so Everyday.look layers cleanly over it.
    const freeHeadPlan = requireMotionValue(
      Court.ready(motionActionContext(body, { hold: 0.6 })),
    );
    assert.deepEqual(freeHeadPlan.yields, ["head"]);
    const overlaid = new AutoMovieMotionHumanPerformance({
      seed: "court-ready-look-overlay",
      performers: [
        {
          subject: "wing",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      composition: AutoMovieMotionHumanChain.subject("wing")
        .play({
          name: "ready",
          template: Court.ready,
          params: { hold: 0.8 },
        })
        .over((overlay) =>
          overlay.play({
            name: "look",
            template: AutoMovieMotionHumanEveryday.look,
            params: {
              target: { kind: "point", at: { x: 1, y: 1.6, z: 3 }, frame: "world" },
              recruit: "head",
              duration: 0.6,
            },
          }),
        ).node,
    });
    assert.deepEqual(overlaid.errors, []);

    // Refusals: nonpositive hold, negative relax, self-opponent.
    const badHold = readMotionFinding(Court.ready(motionActionContext(body, { hold: 0 })));
    assert.deepEqual([badHold.kind, badHold.axis], ["parameter", "hold"]);
    const badRelax = readMotionFinding(Court.ready(motionActionContext(body, { hold: 0.5, relax: -0.1 })));
    assert.deepEqual([badRelax.kind, badRelax.axis], ["parameter", "relax"]);
    const selfOpp = readMotionFinding(
      Court.ready(motionActionContext(body, { hold: 0.5, opponent: context.subject })),
    );
    assert.deepEqual([selfOpp.kind, selfOpp.axis], ["participant", "opponent"]);
  });

  test("moving one-foot layup cuts directly out of fast walk into flight and rim arrival", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const ball = stockCourtBall();
    const rim: IAutoMovieVector3 = { x: -0.15, y: 3.1, z: 2.8 };
    const { localCentre } = heldBallOptions(body, ball, "right");
    const take = new AutoMovieMotionHumanPerformance({
      seed: "walk-layup",
      performers: [
        {
          subject: "driver",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [{ ...ball, held: { subject: "driver", side: "right", site: "grip" } }],
      composition: AutoMovieMotionHumanChain.subject("driver")
        .play({
          name: "walk",
          anchor: "drive",
          template: AutoMovieMotionHumanGait.walk,
          params: { to: { x: 0, y: 0, z: 3.6 }, pace: "fast" },
        })
        .until({ type: "share", ratio: 0.4 })
        .play({
          name: "layup",
          anchor: "finish",
          template: Court.layup,
          params: {
            prop: ball.subject,
            at: rim,
            hand: "right",
            feet: "left",
            apex: 0.28,
            push: 0.16,
            flightDuration: 0.36,
          },
        }).node,
    });
    assert.deepEqual(take.errors, []);
    const flights = take.flights(ball.subject);
    assert.equal(flights.length, 1);
    const arrivalFrame = take.prop(ball.subject)(flights[0]!.launch + 0.36);
    const arrivalCentre = AutoMovieCoreVector3.add(
      arrivalFrame.position,
      AutoMovieCoreQuaternion.rotateVector(arrivalFrame.rotation, localCentre),
    );
    assert.ok(vclose(arrivalCentre, rim, 1e-5), "moving one-foot layup reaches rim target");
    const layupSeg = take.segments("driver")[1]!;
    const bones = take.bones("driver");
    const zEntry: number = bones(layupSeg.entryTime)[AutoMovieCoreBoneIndex.hips]!.worldPosition.z;
    const zEnd: number = bones(layupSeg.end - 1e-4)[AutoMovieCoreBoneIndex.hips]!.worldPosition.z;
    assert.ok(zEnd > zEntry + 0.35, `moving one-foot layup carries forward momentum (${zEntry.toFixed(3)} -> ${zEnd.toFixed(3)})`);
    const handEndY: number = bones(layupSeg.end - 1e-4)[AutoMovieCoreBoneIndex.rightHand]!.worldPosition.y;
    const headEndY: number = bones(layupSeg.end - 1e-4)[AutoMovieCoreBoneIndex.head]!.worldPosition.y;
    assert.ok(handEndY > headEndY, "one-foot layup keeps finishing hand extended high through touchdown");
  });
});

describe("basketball possession flow (dribble locomotion -> shot -> box-out -> rebound)", () => {
  test("chains moving dribble over run into jumpShot while defender boxes out and rebounds", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const ball = stockCourtBall();
    const rim: IAutoMovieVector3 = { x: 0, y: 3.05, z: 4.5 };

    const offense = AutoMovieMotionHumanChain.subject("offense")
      .play({
        name: "run",
        anchor: "drive",
        template: AutoMovieMotionHumanGait.run,
        params: { to: { x: 0, y: 0, z: 1.8 }, pace: "jog" },
      })
      .over((overlay) =>
        overlay.play({
          name: "dribble",
          anchor: "dribble",
          template: Court.dribble,
          params: {
            ball: ball.subject,
            hand: "right",
            count: 2,
            period: 0.55,
            contact: 0.22,
            palm: { x: -0.24, y: 0.08, z: 0.25 },
            stroke: 0.11,
          },
        }),
      )
      .play({
        name: "stand",
        anchor: "gatherSet",
        template: AutoMovieMotionHumanEveryday.stand,
        params: { hold: 0.2, sway: 0 },
      })
      .play({
        name: "jumpShot",
        anchor: "shot",
        template: Court.jumpShot,
        params: {
          prop: ball.subject,
          at: rim,
          apex: 0.28,
          push: 0.36,
          flightDuration: 0.78,
          recover: 0.32,
        },
      });

    const defender = AutoMovieMotionHumanChain.subject("defender")
      .play({
        name: "boxOut",
        anchor: "seal",
        template: Court.boxOut,
        params: { hold: 0.65, at: rim, opponent: "offense" },
      })
      .play({
        name: "rebound",
        anchor: "board",
        template: Court.rebound,
        params: { at: { x: 0.8, y: 2.8, z: 3.8 }, apex: 0.3, push: 0.34, recover: 0.34 },
      });

    const take = new AutoMovieMotionHumanPerformance({
      seed: "basketball-possession",
      performers: [
        {
          subject: "offense",
          body,
          at: { x: 0, y: 0, z: 0 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
        {
          subject: "defender",
          body,
          at: { x: 1.1, y: 0, z: 3.1 },
          yaw: 0,
          proficiency: { type: "level", level: "trained" },
        },
      ],
      props: [{ ...ball, held: { subject: "offense", side: "right", site: "grip" } }],
      composition: offense.with(defender).node,
    });
    assert.deepEqual(take.errors, []);

    // Ball goes: initial hold -> dribble bounce 1 -> hold -> dribble bounce 2 -> hold -> shot launch!
    assert.deepEqual(ballPossessions(take.play(ball.subject)), [
      "hold:offense:false",
      "launch:offense",
      "hold:offense:false",
      "launch:offense",
      "hold:offense:false",
      "launch:offense",
    ]);
    assert.equal(take.flights(ball.subject).length, 3);
    const flowVerdict = AutoMovieMotionHumanVerdicts.read(take);
    assert.deepEqual(
      flowVerdict.findings.filter(({ check }) => ["skate", "balance", "partner"].includes(check)),
      [],
    );
  });
});
