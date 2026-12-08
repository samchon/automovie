import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose, vclose } from "@automovie/config";
import { AutoMovieArchetypeSphericalBall } from "@automovie/archetypes";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKinematics,
  AutoMovieEngineRigidTransform,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanKickBall,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSegment,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanChain,
  AutoMovieMotionHumanPerformance,
  AutoMovieMotionHumanRefusal,
} from "../index";
import { captureRefusal } from "../internal/test/motions/captureRefusal";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import { motionActionContext } from "../internal/test/motions/motionActionContext";
import { AutoMovieMotionHumanFootball } from "./AutoMovieMotionHumanFootball";

describe("AutoMovieMotionHumanFootball.kickBall", () => {
  /**
   * A standing performer kicks a football lying ahead of the right foot.
   *
   * Scenarios:
   *
   * 1. A contact-only right kick with `footSpeed` 12 publishes `ready`,
   *    `strokeStart`, `stroke`, `strokeEnd` and `relax` at 0.35, 0.35, 0.45,
   *    0.6 and 1.05 s; at `stroke` the right instep socket lies within 15 mm
   *    of the ball's surface, on its back half, moving at 12 m/s within 20%;
   *    the left sole stays within 5 mm of its
   *    entry throughout; the ball does not fly.
   * 2. With a launch of speed 8 and lift 2 the ball leaves at `stroke` at (0, 2, 8)
   *    m/s, the kick along the heading.
   * 3. `kickLeft` meets the ball with the left instep when the ball lies ahead
   *    of the left foot.
   * 4. A ball 2 m ahead refuses `reach`; `parameter` refuses a launch speed of
   *    0 on `launch.speed`, a lift of -1 on `launch.lift` and a foot speed of 0
   *    on `footSpeed`.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the cues, the contact, the planted support, the launch and each refusal axis.
   * @evidence contracts/development/testing.md#behavioral-verification The public templates play in a performance with an archetype football and the displayed bones and flights are read by film second.
   * @evidence contracts/development/testing.md#independent-expectations The cue seconds are the template's published ones; the 15 mm contact is the ball-strike case's bound; the contact speed and the launch are the authored foot speed, speed and lift.
   */
  test("meets the ball with the instep and launches it as authored", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const model = AutoMovieArchetypeSphericalBall.create({ id: "ball", kind: "football" });
    const radius: number = model.dimensions.diameter! / 2;
    const entry = body.poseResolution.resolveMap(motionActionContext(body, {}).entry.pose);
    const rest = (name: "toeLeft" | "toeRight"): IAutoMovieVector3 => {
      const site = body.surfaces.sockets[name];
      return AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(site)(
        entry[AutoMovieEngineBoneIndex[site.bone]]!,
      );
    };
    const ahead = (x: number, z: number): IAutoMovieMotionHumanProp => {
      const shapes = model.shapes();
      const local: IAutoMovieVector3 =
        shapes[0]!.kind === "sphere" ? shapes[0]!.transform.position : { x: 0, y: 0, z: 0 };
      return {
        subject: "ball",
        frame: {
          position: AutoMovieEngineVector3.subtract({ x, y: radius, z }, local),
          rotation: { x: 0, y: 0, z: 0, w: 1 },
        },
        points: {},
        affordances: model.affordances,
        shapes,
        body: model.body,
      };
    };
    const play = (
      template: (typeof AutoMovieMotionHumanFootball)["kickBall" | "kickLeft"],
      params: IAutoMovieMotionHumanKickBall.IParams,
      prop: IAutoMovieMotionHumanProp,
    ): AutoMovieMotionHumanPerformance =>
      new AutoMovieMotionHumanPerformance({
        seed: "kick",
        performers: [
          {
            subject: "a",
            body,
            at: { x: 0, y: 0, z: 0 },
            yaw: 0,
            proficiency: { type: "level", level: "trained" },
          },
        ],
        props: [prop],
        composition: AutoMovieMotionHumanChain.subject("a").play({
          name: "kick",
          template,
          params,
        }).node,
      });
    const socket = (take: AutoMovieMotionHumanPerformance, bone: "leftFoot" | "rightFoot", point: IAutoMovieVector3) =>
      (t: number): IAutoMovieVector3 => {
        const foot = take.bones("a")(t)[AutoMovieEngineBoneIndex[bone]]!;
        return AutoMovieEngineRigidTransform.preparePoint({
          position: foot.worldPosition,
          rotation: foot.worldRotation,
        })(point);
      };
    const event = (take: AutoMovieMotionHumanPerformance, name: string): number => {
      const segment: IAutoMovieMotionHumanSegment = take.segments("a")[0]!;
      return segment.offset + segment.motion.events.find((e) => e.name === name)!.time;
    };

    // 1. A contact-only right kick.
    const rightCentre: IAutoMovieVector3 = {
      x: rest("toeRight").x,
      y: radius,
      z: rest("toeRight").z + 0.15 + radius,
    };
    const ground = ahead(rightCentre.x, rightCentre.z);
    const take = play(AutoMovieMotionHumanFootball.kickBall, { ball: "ball", footSpeed: 12 }, ground);
    for (const [name, second] of [
      ["ready", 0.35], ["strokeStart", 0.35], ["stroke", 0.45], ["strokeEnd", 0.6], ["relax", 1.05],
    ] as const)
      assert.ok(nclose(event(take, name), second, 0.02), `${name} at ${event(take, name)} s`);
    const stroke: number = event(take, "stroke");
    const instep: IAutoMovieVector3 = socket(take, "rightFoot", body.surfaces.sockets.instepRight.point)(stroke);
    const gap: number = Math.abs(AutoMovieEngineVector3.distance(instep, rightCentre) - radius);
    assert.ok(gap < 0.015, `instep ${gap} m off the ball's surface: ${JSON.stringify(instep)} against the centre ${JSON.stringify(rightCentre)}, ${AutoMovieEngineVector3.distance(instep, rightCentre) - radius} m signed`);
    assert.ok(instep.z < rightCentre.z, "instep behind the ball's centre");
    const instepAt = socket(take, "rightFoot", body.surfaces.sockets.instepRight.point);
    const contactSpeed: number =
      AutoMovieEngineVector3.distance(instepAt(stroke + 0.004), instepAt(stroke - 0.004)) / 0.008;
    assert.ok(Math.abs(contactSpeed - 12) < 12 * 0.2, `instep at ${contactSpeed} m/s at contact`);
    const sole = socket(take, "leftFoot", body.surfaces.sockets.soleLeft.point);
    const planted: IAutoMovieVector3 = sole(0);
    for (let t: number = 0; t <= take.end; t += 0.05)
      assert.ok(vclose(sole(t), planted, 0.005), `support sole planted at ${t} s`);
    assert.equal(take.flights("ball").length, 0, "a contact-only kick launches nothing");

    // 2. A launched kick.
    const launched = play(AutoMovieMotionHumanFootball.kickBall, { ball: "ball", footSpeed: 12, launch: { speed: 8, lift: 2 } }, ground);
    const [flight] = launched.flights("ball");
    assert.ok(flight !== undefined, "the ball flies");
    assert.ok(nclose(flight.launch, event(launched, "stroke"), 1e-6), "launch at the stroke");
    assert.ok(vclose(flight.published.velocity, { x: 0, y: 2, z: 8 }, 1e-6), "authored launch velocity");

    // 3. A left kick.
    const leftCentre: IAutoMovieVector3 = {
      x: rest("toeLeft").x,
      y: radius,
      z: rest("toeLeft").z + 0.15 + radius,
    };
    const left = play(AutoMovieMotionHumanFootball.kickLeft, { ball: "ball", footSpeed: 12 }, ahead(leftCentre.x, leftCentre.z));
    const leftInstep: IAutoMovieVector3 = socket(left, "leftFoot", body.surfaces.sockets.instepLeft.point)(event(left, "stroke"));
    assert.ok(
      Math.abs(AutoMovieEngineVector3.distance(leftInstep, leftCentre) - radius) < 0.015,
      "left instep on the ball",
    );

    // 4. Refusals.
    const far = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      play(AutoMovieMotionHumanFootball.kickBall, { ball: "ball", footSpeed: 12 }, ahead(rightCentre.x, 2)).end,
    );
    assert.equal(far?.kind, "reach");
    const still = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      play(AutoMovieMotionHumanFootball.kickBall, { ball: "ball", footSpeed: 12, launch: { speed: 0, lift: 2 } }, ground).end,
    );
    assert.equal(still?.kind, "parameter");
    assert.equal(still?.axis, "launch.speed");
    const sunk = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      play(AutoMovieMotionHumanFootball.kickBall, { ball: "ball", footSpeed: 12, launch: { speed: 8, lift: -1 } }, ground).end,
    );
    assert.equal(sunk?.kind, "parameter");
    assert.equal(sunk?.axis, "launch.lift");
    const limp = captureRefusal(AutoMovieMotionHumanRefusal, () =>
      play(AutoMovieMotionHumanFootball.kickBall, { ball: "ball", footSpeed: 0 }, ground).end,
    );
    assert.equal(limp?.kind, "parameter");
    assert.equal(limp?.axis, "footSpeed");
  });
});
