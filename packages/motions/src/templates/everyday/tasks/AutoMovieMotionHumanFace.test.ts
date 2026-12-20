import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";

import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHandToFace,
  IAutoMovieMotionHumanLexiconHabitParams,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanFace,
} from "../../../index";
import { humanFixtureBody } from "../../../internal/test/motions/humanFixtureBody";
import {
  motionActionContext,
} from "../../../internal/test/motions/motionActionContext";
import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";
import { readMotionFinding } from "../../../internal/test/motions/readMotionFinding";

describe("everyday hand to face", () => {
  function instant(plan: IAutoMovieMotionHumanPrepared, name: string): number {
    const events: readonly IAutoMovieMotionEvent[] = plan.events.filter(
      (event: IAutoMovieMotionEvent): boolean => event.name === name,
    );
    assert.equal(events.length, 1, name);
    return events[0]!.time;
  }

  /**
   * An implied tool has no contact window, so over a carrier the task must
   * still drive and claim its acting arm and hand.
   */
  test("A tool row over a carrier drives its acting arm and hand", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context = motionActionContext<IAutoMovieMotionHumanHandToFace.IParams>(
      body,
      { kind: "phone", hand: "left" },
    );
    const still: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const carrier: IAutoMovieMotionHumanActionContext.ICarrier = {
      name: "walk",
      posture: (t: number) => ({
        ...context.entry.posture,
        root: { ...context.entry.posture.root, x: t },
      }),
      frame: (t: number) => ({
        transform: { position: { x: t, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        velocity: { x: 1, y: 0, z: 0 },
        angularVelocity: still,
        acceleration: still,
      }),
    };
    const phone: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanFace.handToFace({ ...context, carrier }),
    );
    assert.equal(phone.family, "handToFace");
    assert.equal(phone.decisive, "atEar");
    assert.equal(phone.overlay, true);
    const posture = phone.tracks.find((track) => track.type === "posture");
    assert.ok(posture?.type === "posture" && posture.over);
    assert.deepEqual(posture.channels, ["leftHand", "leftArm"]);
    assert.deepEqual(posture.driven, ["leftHand", "leftArm"]);
    assert.ok(!phone.contacts.some(({ part }) => part === "leftHand"));
  });

  /**
   * A paired row over a carrier claims both hands and arms in channel order,
   * and refuses when its second hand is occupied.
   */
  test("A paired row over a carrier drives both arms and refuses a busy second hand", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
    const still: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const carrier: IAutoMovieMotionHumanActionContext.ICarrier = {
      name: "walk",
      posture: (t: number) => ({
        ...context.entry.posture,
        root: { ...context.entry.posture.root, x: t },
      }),
      frame: (t: number) => ({
        transform: { position: { x: t, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
        velocity: { x: 1, y: 0, z: 0 },
        angularVelocity: still,
        acceleration: still,
      }),
    };
    const cream: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanFace.applyCream({
      ...context,
      carrier,
      params: { hand: "left" },
    }));
    assert.equal(cream.decisive, "atFace");
    assert.equal(cream.overlay, true);
    const posture = cream.tracks.find((track) => track.type === "posture");
    assert.ok(posture?.type === "posture" && posture.over);
    assert.deepEqual(posture.channels, ["leftHand", "rightHand", "leftArm", "rightArm"]);
    assert.deepEqual(posture.driven, ["leftHand", "rightHand", "leftArm", "rightArm"]);

    const busy: IAutoMovieMotionError = readMotionFinding(AutoMovieMotionHumanFace.applyCream(
      motionActionContext<IAutoMovieMotionHumanLexiconHabitParams["applyCream"]>(
        body,
        { hand: "left" },
        { holds: { right: "bag" } },
      ),
    ));
    assert.deepStrictEqual([busy.kind, busy.axis, busy.value], ["affordance", "hand", "bag"]);
  });

  /**
   * Phone, camera and grooming rows distinguish the cued presentation and the virtual lighter target.
   */
  test("Daily face actions keep their viewing and grooming cues", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
    assert.equal(requireMotionValue(AutoMovieMotionHumanFace.checkPhone(context)).decisive, "atSheet");
    assert.equal(requireMotionValue(AutoMovieMotionHumanFace.selfie(context)).decisive, "atCamera");
    assert.equal(requireMotionValue(AutoMovieMotionHumanFace.applyLipstick(context)).decisive, "atMouth");
    assert.equal(
      requireMotionValue(AutoMovieMotionHumanFace.blowNose({ ...context, params: { head: 12 } })).decisive,
      "atNose",
    );
    const lighter: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanFace.lightCigarette(context));
    assert.equal(lighter.decisive, "atFlame");
    assert.ok(lighter.contacts.every(({ support }) => support.kind !== "person"));
    assert.ok(((error: IAutoMovieMotionError) => error.axis === "prop")(readMotionFinding(AutoMovieMotionHumanFace.photograph({
        ...context,
        params: {
          prop: "camera",
          target: {
            type: "world",
            transform: {
              position: { x: 0.5, y: body.measure.shoulderHeight, z: 2 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
            },
          },
        },
      }))));
  });

  /**
   * A selfie reaches farther than reading and a bowed head moves into the tissue.
   */
  test("A selfie extends the acting arm and a nose wipe bows and returns", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
    const display: ReturnType<typeof motionActionContext.prepareDisplay> =
      motionActionContext.prepareDisplay(body);
    function extension(plan: IAutoMovieMotionHumanPrepared): number {
      const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
        AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
      const { bones } = display(
        read(instant(plan, "ready"), [], undefined, context.entry.posture),
      );
      return AutoMovieGeometryVector3.distance(
        bones[AutoMovieGeometryBoneIndex.rightUpperArm]!.worldPosition,
        bones[AutoMovieGeometryBoneIndex.rightHand]!.worldPosition,
      );
    }
    assert.ok(
      extension(requireMotionValue(AutoMovieMotionHumanFace.selfie(context))) >
        extension(requireMotionValue(AutoMovieMotionHumanFace.checkPhone(context))),
      "the selfie extends the acting arm beyond the reading pose",
    );

    const bow: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanFace.blowNose({
      ...context,
      params: { head: 12 },
    }));
    const readBow: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
      AutoMovieMotionHumanEvaluator.prepareRead(body, bow);
    function flexion(t: number): number {
      const { joints }: IAutoMovieMotionHumanPosture = readBow(
        t,
        [],
        undefined,
        context.entry.posture,
      );
      return (joints.head?.[0] ?? 0) + (joints.neck?.[0] ?? 0);
    }
    assert.ok(nclose(flexion(instant(bow, "atNose")) - flexion(0), 12));
    assert.ok(nclose(flexion(bow.end), flexion(0)));
  });

  /**
   * Check the puff's dwell, bilateral face contact, and free-hand fanning.
   */
  test("Smoking, cream and fanning preserve their distinct timing and contacts", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
    const smoke: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanFace.smoke(context));
    const dwell: number = instant(smoke, "relax") - instant(smoke, "strokeEnd");
    assert.equal(smoke.decisive, "atMouth");
    assert.ok(dwell >= 1.6 && dwell <= 2.1);
    assert.deepEqual(requireMotionValue(AutoMovieMotionHumanFace.smoke(context)).events, smoke.events);

    const cream: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanFace.applyCream({
      ...context,
      params: { hand: "left" },
    }));
    assert.equal(cream.decisive, "atFace");
    assert.deepEqual(
      cream.contacts.flatMap(({ part, support }) =>
        support.kind === "person" && (part === "leftHand" || part === "rightHand")
          ? [`${part}:${support.region}`]
          : [],
      ).sort(),
      ["leftHand:cheekLeft", "rightHand:cheekRight"],
    );
    const fan: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanFace.fanSelf(context));
    const wave: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanEveryday.gesture({
      ...context,
      params: { kind: "wave", count: 6 },
    }));
    assert.deepEqual(fan.events, wave.events);
    assert.equal(fan.end, wave.end);
    assert.deepEqual(fan.holds, []);
  });
});
