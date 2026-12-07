import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieArchetypeFrame,
  AutoMovieArchetypeSphericalBall,
} from "@automovie/archetypes";
import { nclose, vclose } from "@automovie/config";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPropFlight,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionPropLaunch,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanCourt as Court,
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame as Frame,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanPosture,
  AutoMovieMotionHumanRefusal,
} from "../index";
import { captureRefusal } from "../internal/test/motions/captureRefusal";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import {
  motionActionContext,
} from "../internal/test/motions/motionActionContext";
import { preparedMotion } from "../internal/test/motions/preparedMotion";
import { stockCourtBall } from "../internal/test/motions/stockCourtBall";

/**
 * Pin the planted broadcast of a ball from the displayed chest-pass grip.
 *
 * Scenarios:
 * 1. A right-hand stock ball releases on the stroke, with both arms present
 *    and both plants kept, at neutral and half pace.
 * 2. The release origin is read from the posed grip. Its offset centre is
 *    ahead of the shoulders by 0.76 arm lengths, with a fixed recorded aim.
 * 3. In playback the displayed ball centre reaches the aim 0.42 s after
 *    release, before any impact, and repeats after seeking back.
 * 4. The same seed replays the launch. A loose ball is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify the planted delivery, release from the displayed grip, timed flight and refusal.
 * @evidence contracts/development/testing.md#behavioral-verification Prepare Court.chestPass directly at two paces, resolve its displayed bones and read the released prop through Performance.
 * @evidence contracts/development/testing.md#independent-expectations Entry heel and ball sites pin both soles. The entered rigid hand attachment, authored shoulder-relative reach and world target give separate release and flight expectations.
 */
describe("sport court chest pass template plan", () => {
  test("Pin the planted broadcast of a ball from the displayed chest-pass grip", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const ball = stockCourtBall();
    const params: Court.IChestPass = {
      prop: ball.subject,
      at: { x: 0, y: 1.32, z: 2.2 },
    };
    const [shape] = ball.shapes ?? [];
    if (shape?.kind !== "sphere") throw new Error("Expected a basketball sphere");
    const localCentre: IAutoMovieVector3 = shape.transform.position;
    const entry = motionActionContext(body, params).entry;
    const palm = AutoMovieMotionHumanHandFrame.prepareOfPose(
      body,
      "right",
      "palm",
    )(entry.pose);
    const entryCentre = AutoMovieEngineVector3.addScaled(
      palm.point,
      palm.normal,
      shape.radius,
    );
    const heldFrame: IAutoMovieRigidTransform = {
      position: AutoMovieEngineVector3.subtract(entryCentre, localCentre),
      rotation: ball.frame.rotation,
    };
    const held: motionActionContext.IOptions = {
      offset: 3,
      seed: "court-pass",
      holds: { right: ball.subject },
      props: [{ ...ball, frame: heldFrame }],
    };
    const beats = [
      ["ready", 0.37],
      ["strokeStart", 0.37],
      ["stroke", 0.61],
      ["strokeEnd", 0.83],
      ["relax", 1.68],
    ] as const;
    const soles = (["heelLeft", "ballLeft", "heelRight", "ballRight"] as const)
      .map((name) => {
        const frame = body.surfaces.sockets[name];
        return {
          name,
          bone: frame.bone,
          index: AutoMovieEngineBoneIndex[frame.bone],
          place: AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePlace(frame),
        };
      });
    const bones = body.poseResolution.prepareBones([
      "rightHand",
      "leftUpperArm",
      "rightUpperArm",
      ...soles.map(({ bone }) => bone),
    ]);
    const display = AutoMovieMotionHumanPosture.prepareDisplay(body);
    function wrist(shown: IAutoMovieResolvedBones): IAutoMovieRigidTransform {
      const hand = shown[AutoMovieEngineBoneIndex.rightHand]!;
      return { position: hand.worldPosition, rotation: hand.worldRotation };
    }
    for (const pace of [1, 0.5]) {
      const context = motionActionContext(
        body,
        { ...params, manner: { pace } },
        held,
      );
      const plan: IAutoMovieMotionHumanPrepared = Court.chestPass(context);
      assert.deepEqual(plan.decisive, "stroke", "decisive stroke");
      assert.deepEqual(plan.events.map(({ name }) => name), [...beats.map(([name]) => name), "gazeOn", "settled"], "pass event order");
      for (const [index, [name, time]] of beats.entries())
        assert.ok(nclose(plan.events[index]!.time, time / pace, 1e-9), name);
      assert.ok(nclose(plan.end, 2.02 / pace, 1e-9), "recovery end");
      assert.deepEqual(plan.tracks.flatMap((track) =>
          track.type === "limb" && track.limb.endsWith("Arm") ? [track.limb] : [],
        ), ["leftArm", "rightArm"], "both arms deliver");
      assert.deepEqual(plan.interrupts.stageCatch?.[0]?.window, { start: "stroke", end: 1 }, "catch cut opens on release");

      const grips = plan.contacts.filter(({ kind }) => kind === "grip");
      assert.deepEqual(grips.map(({ part }) => part), ["rightHand"], "only the entered hand carries the ball");
      assert.ok(nclose(grips[0]!.end * plan.end, 0.61 / pace, 1e-9), "grip closes its window on release");
      assert.deepEqual(plan.launches.map(({ prop }) => prop), [ball.subject], "one released ball");
      const launch: IAutoMovieMotionPropLaunch = plan.launches[0]!;
      if (launch.sphere === undefined) throw new Error("Expected spherical flight");
      assert.ok(nclose(launch.time, 0.61 / pace, 1e-9), "action-local release");

      const entered = bones.map(context.entry.pose);
      const attachment = AutoMovieEngineRigidTransform.prepareRelative(
        wrist(entered),
      )(heldFrame);
      const posture = AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
      const inputs = plan.inputs.map(({ target, delay }) => ({
        read: Frame.prepareSample(context, { target }),
        delay: delay ?? 0,
      }));
      function read(t: number): IAutoMovieResolvedBones {
        return bones.map(
          display(
            posture(
              t,
              inputs.map(({ read, delay }) => read(t - delay)),
              undefined,
              context.entry.posture,
            ),
          ),
        );
      }
      const releaseBones = read(launch.time);
      const released = AutoMovieEngineRigidTransform.prepareCompose(
        wrist(releaseBones),
      )(attachment);
      const contacts = soles.map(({ name, index, place }) => ({
        name,
        index,
        place,
        anchor: place(entered[index]!).point,
      }));
      for (const t of [
        0,
        0.185 / pace,
        0.37 / pace,
        launch.time,
        0.83 / pace,
        1.68 / pace,
        1.85 / pace,
        plan.end - Number.EPSILON * plan.end,
      ]) {
        const shown = t === launch.time ? releaseBones : read(t);
        for (const { name, index, place, anchor } of contacts) {
          const gap = AutoMovieEngineVector3.distance(
            place(shown[index]!).point,
            anchor,
          );
          assert.ok(gap <= AutoMovieEngineFilmTolerance.SLIP, `${name} holds its entered world contact at ${t} s (${gap} m)`);
        }
      }
      assert.ok(vclose(launch.point, released.position, 1e-6), "release starts from the displayed grip");
      const offset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        released.rotation,
        launch.sphere.centre,
      );
      const centre: IAutoMovieVector3 = {
        x: launch.point.x + offset.x,
        y: launch.point.y + offset.y,
        z: launch.point.z + offset.z,
      };
      const left = releaseBones[AutoMovieEngineBoneIndex.leftUpperArm]!.worldPosition;
      const right = releaseBones[AutoMovieEngineBoneIndex.rightUpperArm]!.worldPosition;
      const arm: number = body.measure.upperArm + body.measure.forearm;
      const expectedCentre: IAutoMovieVector3 = {
        x: (left.x + right.x) / 2,
        y: (left.y + right.y) / 2 - 0.25 * arm,
        z: (left.z + right.z) / 2 + 0.76 * arm,
      };
      assert.ok(vclose(centre, expectedCentre, 0.005), `the ball centre reaches the forward stroke key at pace ${pace}: ${JSON.stringify(centre)} vs ${JSON.stringify(expectedCentre)}`);
      assert.ok(launch.aim !== undefined &&
          "duration" in launch.aim &&
          vclose(launch.aim.point, params.at, 1e-9) &&
          nclose(launch.aim.duration, 0.42, 1e-9), "the launch carries the fixed aim and flight time to playback");
      read(plan.end);
      read(0);
      const replayed = AutoMovieEngineRigidTransform.prepareCompose(
        wrist(read(launch.time)),
      )(attachment);
      assert.ok(vclose(replayed.position, released.position, 1e-9), "release read is order independent");
      const repeated = Court.chestPass(context).launches[0]!;
      assert.ok(vclose(repeated.point, launch.point, 1e-9) && vclose(repeated.velocity, launch.velocity, 1e-9), "the seed replays the launch");
    }
    const take: AutoMovieMotionHumanPerformance =
      new AutoMovieMotionHumanPerformance({
        seed: "court-pass",
        performers: [
          {
            subject: "passer",
            body,
            at: { x: 0, y: 0, z: 0 },
            yaw: 0,
            proficiency: { type: "level", level: "trained" },
          },
        ],
        props: [
          { ...ball, held: { subject: "passer", side: "right", site: "grip" } },
        ],
        composition: AutoMovieMotionHumanChain.subject("passer").play({
          name: "ballSport",
          anchor: "pass",
          template: Court.chestPass,
          params,
        }).node,
      });
    const releaseTime: number = take.time({ of: "pass", event: "stroke" });
    const arrivalTime: number = releaseTime + 0.42;
    const flight: IAutoMovieMotionHumanPropFlight.IFlight | undefined =
      take.flights(ball.subject)[0];
    assert.ok(flight !== undefined &&
        nclose(flight.launch, releaseTime, 1e-9) &&
        arrivalTime < flight.end, "the ball is in its released flight through the aimed instant");
    const displayedBall: (t: number) => IAutoMovieRigidTransform =
      take.prop(ball.subject);
    function displayedCentre(t: number): IAutoMovieVector3 {
      const frame: IAutoMovieRigidTransform = displayedBall(t);
      return AutoMovieEngineVector3.add(
        frame.position,
        AutoMovieEngineQuaternion.rotateVector(frame.rotation, localCentre),
      );
    }
    const reached: IAutoMovieVector3 = displayedCentre(arrivalTime);
    assert.ok(vclose(reached, params.at, 1e-6), "the displayed ball centre arrives at the recorded point");
    displayedCentre(releaseTime);
    assert.ok(vclose(displayedCentre(arrivalTime), reached, 1e-9), "the aimed arrival replays after seeking back to release");

    const refusal = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      Court.chestPass(motionActionContext(body, params, { ...held, holds: {} })),
    );
    assert.deepEqual([refusal?.kind, refusal?.axis], ["affordance", "prop"], "the adjacent loose ball is refused");
  });
});

/**
 * Prepare a one-hand court catch on the earlier launch's film clock.
 *
 * Scenarios:
 * 1. A tennis ball released at film second 4.25 reaches the right hand at
 *    4.60, after the source playing ends, and the capture keeps that launch.
 * 2. The preparation cue precedes the contact by 0.1 s. Both feet stay put
 *    and the standing cut opens when the hand finishes taking its momentum.
 * 3. A positive intercept without 0.1 s to prepare is refused.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the two clocks, the source identity and the anticipation boundary.
 * @evidence contracts/development/testing.md#behavioral-verification Plans one public court catch from a staged flight with a stock one-hand grip and reads its phases, cuts and custody.
 * @evidence contracts/development/testing.md#independent-expectations Film-time addition fixes the contact independently of the receiver's offset. The flight's displayed frame and source launch identity are supplied by the fixture, then checked against the plan's capture.
 */
describe("sport court stage catch template plan", () => {
  test("Prepare a one-hand court catch on the earlier launch's film clock", async () => {
    const body = await humanFixtureBody("m-average");
    const params: Court.IStageCatch = {
      partner: "pass",
      ball: "ball",
      hand: "right",
      intercept: 0.35,
    };
    const receiverOffset: number = 3.8;
    const filmContact: number = 4.6;
    const initial = motionActionContext(body, params, { offset: receiverOffset });
    const hand = AutoMovieMotionHumanHandFrame.prepareOfPose(body, "right", "grip", "flat")(
      initial.entry.pose,
    );
    const palm = AutoMovieMotionHumanHandFrame.prepareOfPose(body, "right", "palm", "flat")(
      initial.entry.pose,
    );
    const ball = AutoMovieArchetypeSphericalBall.create({
      id: params.ball,
      kind: "tennis",
    });
    const shapes = ball.shapes();
    const [shape] = shapes;
    const site = ball.affordances.find(({ id }) => id === "grip");
    if (shape?.kind !== "sphere" || site === undefined)
      throw new Error("Expected a tennis sphere with a grip site");
    const centre = AutoMovieEngineVector3.addScaled(
      AutoMovieEngineVector3.add(palm.point, { x: 0, y: 0.12, z: 0.06 }),
      hand.normal,
      shape.radius,
    );
    const grip = AutoMovieArchetypeFrame.facing(
      centre,
      AutoMovieEngineVector3.scale(hand.normal, -1),
      hand.forward,
    );
    const rotation = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        grip.rotation,
        AutoMovieEngineQuaternion.inverse(site.frame.rotation),
      ),
    );
    const originOffset = AutoMovieEngineQuaternion.rotateVector(
      rotation,
      shape.transform.position,
    );
    const origin = AutoMovieEngineVector3.subtract(centre, originOffset);
    const gravity: number = 9.80665;
    const speed: number = 0.3;
    function frame(filmSecond: number): IAutoMovieRigidTransform {
      const elapsed: number = filmSecond - filmContact;
      return {
        position: {
          ...origin,
          y: origin.y - gravity * elapsed ** 2 / 2,
          z: origin.z - speed * elapsed,
        },
        rotation,
      };
    }
    const launch: IAutoMovieMotionPropLaunch = {
      prop: params.ball,
      time: 0.25,
      point: frame(4.25).position,
      velocity: { x: 0, y: gravity * 0.35, z: -speed },
      rotation,
      sphere: { radius: shape.radius, centre: shape.transform.position },
    };
    const reader: IAutoMovieMotionHumanPropReader = {
      prop: {
        subject: params.ball,
        frame: frame(4.25),
        points: {},
        affordances: ball.affordances,
        shapes,
        body: ball.body,
      },
      frame,
      launchAt: (t: number) => t < 4.25 ? undefined : launch,
      flightApproach: (t: number, before: number) =>
        before < 4.25
          ? undefined
          : { launch, frame: frame(t), before: frame(before), sample: frame },
    };
    const source: IAutoMovieMotionHumanPrepared = {
      ...preparedMotion.part({ launches: [launch] }),
      end: 0.3,
      interrupts: {},
    };
    const context: IAutoMovieMotionHumanActionContext<Court.IStageCatch> = {
      ...initial,
      action: (anchor: string) => {
        assert.deepEqual(anchor, params.partner, "named release");
        return {
          subject: "passer",
          name: "throwObject",
          family: "throwObject",
          params: {},
          motion: source,
          offset: 4,
          entryTime: 4,
          end: 4.3,
        };
      },
      prop: (subject: string) => {
        assert.deepEqual(subject, params.ball, "named ball");
        return reader;
      },
    };
    const plan: IAutoMovieMotionHumanPrepared = Court.stageCatch(context);
    assert.deepEqual(plan.decisive, "contact", "contact is decisive");
    for (const [name, at] of [
      ["prepare", 0.7],
      ["contact", 0.8],
      ["caught", 0.8],
    ] as const) {
      const event = plan.events.find((candidate) => candidate.name === name);
      assert.ok(event !== undefined && nclose(event.time, at, 1e-9), name);
    }
    assert.ok(nclose(plan.end, 1.95, 1e-9), "catch end");
    const secured = plan.events.find(({ name }) => name === "secured");
    assert.ok(secured !== undefined && secured.time > 0.8 && secured.time < plan.end, "the give follows contact");
    assert.deepEqual(plan.interrupts.stand?.[0]?.window, { start: "secured", end: 1 }, "standing cut opens at secured");
    for (const foot of ["leftFoot", "rightFoot"] as const)
      assert.ok(plan.contacts.some(({ part, kind, start, end }) => part === foot && kind === "plant" && start === 0 && end === 1), foot);
    assert.deepEqual(plan.holds.map(({ side }) => side), ["right"], "the named hand receives the ball");
    const hold = plan.holds[0]!;
    assert.ok(nclose(hold.start * plan.end + receiverOffset, filmContact, 1e-9) && hold.caught?.launch === launch && hold.caught.matches(frame(filmContact)), "custody starts at the original launch's interception");

    const late = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      Court.stageCatch({ ...context, offset: 4.51 }),
    );
    assert.deepEqual([late?.kind, late?.axis], ["parameter", "intercept"], "insufficient lead before contact");
  });
});
