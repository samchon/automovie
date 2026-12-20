import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { readMotionFinding } from "../../../internal/test/motions/readMotionFinding";
import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";

import type {
  IAutoMovieMotionError,
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanTasks,
} from "../../../index";
import { ZERO } from "../../../internal/reference-frames/ZERO";
import { humanFixtureBody } from "../../../internal/test/motions/humanFixtureBody";
import {
  motionActionContext,
} from "../../../internal/test/motions/motionActionContext";

/**
 * Work and craft templates preserve their staged bases, contacts and cues.
 *
 * Scenarios:
 * 1. Painting, hoeing, bandaging, sewing and knitting direct the held tips.
 *    The feet keep their entry plants, and the hand that entered with the
 *    tool grips it through the act and holds it past the end.
 * 2. Brick placement releases after the bedding dwell. Two performers on
 *    one carry each retain their grip and publish one shared load track.
 * 3. An underbody reach preserves a lying base. The first-aid plans can
 *    place the rescuer's hands and read the other performer's press.
 * 4. Invalid timing, unavailable sites or custody, and unsuitable entries
 *    refuse beside their admitted counterparts.
 */
describe("tasks work craft plans", () => {
  const IDENTITY: IAutoMovieRigidTransform["rotation"] =
    AutoMovieGeometryQuaternion.identity();

  /** Verify two independent role plans share the same rigid load course. */
  async function carry(): Promise<void> {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const separation: number = 0.68;
    const shoulder: number = body.measure.shoulderHalfWidth;
    const gripRadius: number = 0.018;
    const alongPlank: IAutoMovieRigidTransform["rotation"] =
      AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90);
    const departure: IAutoMovieRigidTransform = {
      position: {
        x: 0,
        y: (body.measure.waistHeight + body.measure.shoulderHeight) / 2,
        z: 0.36,
      },
      rotation: IDENTITY,
    };
    const handles: readonly IAutoMovieAffordance[] = [
      {
        id: "front",
        kind: "bar",
        aperture: 2 * gripRadius,
        symmetry: "round",
        extent: null,
        frame: {
          translation: { x: shoulder, y: 0, z: 0 },
          rotation: { x: 0, y: 1, z: 0, w: 0 },
          scale: { x: 1, y: 1, z: 1 },
        },
      },
      {
        id: "rear",
        kind: "bar",
        aperture: 2 * gripRadius,
        symmetry: "round",
        extent: null,
        frame: {
          translation: { x: separation - shoulder, y: 0, z: 0 },
          rotation: IDENTITY,
          scale: { x: 1, y: 1, z: 1 },
        },
      },
    ];
    const load: IAutoMovieMotionHumanProp = {
      subject: "plank",
      frame: departure,
      points: {},
      affordances: handles,
      shapes: handles.map(({ id, frame }) => ({
        id,
        kind: "capsule",
        material: "wood",
        radius: gripRadius,
        halfLength: 0.055,
        transform: {
          position: frame.translation,
          rotation: alongPlank,
        },
      })),
    };
    const params: AutoMovieMotionHumanTasks.ICarryWorkLoad = {
      load: load.subject,
      frame: { type: "world", transform: { position: ZERO, rotation: IDENTITY } },
      departure,
      arrival: { ...departure, position: { ...departure.position, z: 0.395 } },
      holders: [
        { subject: "front", side: "left", site: "front", start: "start" },
        { subject: "rear", side: "right", site: "rear", start: "start" },
      ],
      travelSeconds: 1.2,
      settleSeconds: 0.3,
    };
    const front: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.ICarryWorkLoad> =
      motionActionContext(body, params, { subject: "front", props: [load] });
    const rear: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanTasks.ICarryWorkLoad> =
      motionActionContext(body, params, {
        subject: "rear",
        props: [load],
        at: { x: separation, y: 0, z: 0 },
      });
    const writer: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanTasks.carryWorkLoad(
      front,
    ));
    const follower: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanTasks.carryWorkLoad(
      rear,
    ));
    for (const [plan, side] of [
      [writer, "left"],
      [follower, "right"],
    ] as const) {
      assertEvent(plan, "carry", 0);
      assertEvent(plan, "carried", 1.2);
      assert.deepEqual(plan.decisive, "carried", "the arrival is decisive");
      assert.ok(nclose(plan.end, 1.5, 1e-12) &&
        plan.contacts.some(({ part, kind, start, end, support }) =>
          part === `${side}Hand` && kind === "grip" && start === 0 && end === 1 &&
          support.kind === "prop" && support.subject === "plank") &&
        plan.holds.some((hold) => hold.side === side && hold.prop === "plank"), `the ${side} grip lasts through the 0.3 s settle and into the next action`);
    }
    assert.deepEqual([writer, follower].map((plan) =>
        plan.tracks.filter((track) => track.type === "prop" && track.prop === load.subject).length), [1, 0], "only the first carrier publishes the load track");
    const walking: IAutoMovieMotionHumanPrepared = requireMotionValue(AutoMovieMotionHumanTasks.carryWorkLoad(
      {
        ...front,
        params: {
          ...params,
          arrival: { ...departure, position: { ...departure.position, z: 0.58 } },
          route: {
            target: {
              type: "world",
              transform: { position: { x: 0, y: 0, z: 0.22 }, rotation: IDENTITY },
            },
            pace: "slow",
          },
          travelSeconds: 2.5,
        },
      },
    ));
    assertEvent(walking, "carried", 2.5);
    assert.ok(walking.events.some(
        ({ name, time }) => name === "lastFootfall" && time > 0 && time <= 2.5,
      ), "a carrier given a floor route takes a step before the shared arrival");
    assert.deepEqual(resultRefusal((): ReturnType<typeof AutoMovieMotionHumanTasks.carryWorkLoad> =>
        AutoMovieMotionHumanTasks.carryWorkLoad({
          ...rear,
          params: {
            ...params,
            holders: [
              params.holders[0]!,
              { ...params.holders[1]!, site: "missing" },
            ],
          },
        }),
      ), ["affordance", "groups[1][0].props.holders[1].site"], "the carry refuses an unavailable site on the rear role");
    assert.deepEqual(resultRefusal((): ReturnType<typeof AutoMovieMotionHumanTasks.carryWorkLoad> =>
        AutoMovieMotionHumanTasks.carryWorkLoad({
          ...front,
          params: { ...params, travelSeconds: 0 },
        }),
      ), ["parameter", "groups[1][0].props.path[1].time"], "the carry refuses when the load has no time between its two poses");
  }

  /** The underbody reach preserves the entry support and uses the free arm. */
  async function underneath(): Promise<void> {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const entry: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
    );
    const posture: IAutoMovieMotionHumanPosture = {
      ...entry.entry.posture,
      ...AutoMovieMotionHumanPose.lying({ yaw: 0, turn: 0 }),
      root: { x: 0, y: 0.24, z: 0 },
      joints: AutoMovieMotionHumanPose.lyingAngles().supine,
      limbs: {},
    };
    const lying: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      {
        posture,
        base: { kind: "lying" },
        supports: [{ part: "back", kind: "lie", support: { kind: "ground" } }],
      },
    );
    const shoulder: IAutoMovieResolvedBone = body.poseResolution
      .prepareBones(["rightUpperArm"])
      .map(lying.entry.pose)[AutoMovieGeometryBoneIndex.rightUpperArm]!;
    const params: AutoMovieMotionHumanTasks.IWorkUnderCar = {
      side: "right",
      target: {
        type: "world",
        transform: {
          position: {
            x: shoulder.worldPosition.x - 0.02,
            y: shoulder.worldPosition.y + 0.37,
            z: shoulder.worldPosition.z + 0.12,
          },
          rotation: { x: 1, y: 0, z: 0, w: 0 },
        },
      },
      approachSeconds: 0.8,
      holdSeconds: 0.3,
      withdrawSeconds: 0.8,
    };
    const plan: IAutoMovieMotionHumanPrepared =
      requireMotionValue(AutoMovieMotionHumanTasks.workUnderCar({ ...lying, params }));
    assertEvent(plan, "contact", 0.8);
    assertEvent(plan, "withdraw", 1.1);
    assert.deepEqual(plan.decisive, "contact", "the inspection contact is decisive");
    assert.ok(plan.tracks.some((track) => track.type === "limb" && track.limb === "rightArm") &&
      plan.tracks.every((track) => track.type !== "limb" || track.limb !== "leftArm") &&
      plan.contacts.some(({ part, start, end }) => part === "back" && start === 0 && end === 1), "only the working arm reaches and the back stays supported");
    assert.deepEqual(resultRefusal((): ReturnType<typeof AutoMovieMotionHumanTasks.workUnderCar> => AutoMovieMotionHumanTasks.workUnderCar({ ...entry, params })), ["base", "base"], "the work requires a lying entry");
    assert.deepEqual(resultRefusal((): ReturnType<typeof AutoMovieMotionHumanTasks.workUnderCar> =>
        AutoMovieMotionHumanTasks.workUnderCar({
          ...lying,
          entry: { ...lying.entry, holds: { right: "tool" } },
          params,
        }),
      ), ["affordance", "require.free[0]"], "an occupied hand cannot reach for the panel");
  }

  /**
   * The rescuer keeps the entry kneel and the casualty reads a live press.
   *
   * Scenarios:
   * 1. Both reaching arms are scheduled on the kneeling base.
   * 2. The lying response reads the named press frame for the whole window.
   * 3. A standing entry and a zero depth refuse at their respective axes.
   */
  async function chestCompression(): Promise<void> {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const kneeling: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      {
        base: { kind: "kneeling" },
        supports: [
          {
            part: "leftLowerLeg",
            region: "kneeLeft",
            kind: "plant",
            support: { kind: "ground" },
          },
          {
            part: "rightLowerLeg",
            region: "kneeRight",
            kind: "plant",
            support: { kind: "ground" },
          },
        ],
      },
    );
    const shoulders = body.poseResolution
      .prepareBones(["leftUpperArm", "rightUpperArm"])
      .map(kneeling.entry.pose);
    /** Stage a target below and ahead of the entry shoulder. */
    function pressFrame(side: AutoMovieHumanSide): IAutoMovieMotionFrameTarget {
      const { worldPosition: point }: IAutoMovieResolvedBone =
        shoulders[AutoMovieGeometryBoneIndex[`${side}UpperArm`]]!;
      return {
        type: "world",
        transform: {
          position: { x: point.x, y: point.y - 0.3, z: point.z + 0.45 },
          rotation: IDENTITY,
        },
      };
    }
    const reach: AutoMovieMotionHumanTasks.ICprReach = {
      leftPalm: pressFrame("left"),
      rightPalm: pressFrame("right"),
      reachSeconds: 0.5,
      holdSeconds: 0.25,
    };
    const reachPlan: IAutoMovieMotionHumanPrepared =
      requireMotionValue(AutoMovieMotionHumanTasks.cprReach({ ...kneeling, params: reach }));
    assertEvent(reachPlan, "handsPlaced", 0.5);
    assert.ok(reachPlan.tracks.some((t) => t.type === "limb" && t.limb === "leftArm") &&
      reachPlan.tracks.some((t) => t.type === "limb" && t.limb === "rightArm") &&
      reachPlan.contacts.some(({ region }) => region === "kneeLeft") &&
      reachPlan.contacts.some(({ region }) => region === "kneeRight"), "both arms are planned over the original knee supports");
    assert.deepEqual(resultRefusal((): ReturnType<typeof AutoMovieMotionHumanTasks.cprReach> =>
        AutoMovieMotionHumanTasks.cprReach({
          ...kneeling,
          entry: { ...kneeling.entry, base: { kind: "standing" } },
          params: reach,
        }),
      ), ["base", "base"], "a standing rescuer cannot use the kneeling placement");

    const lying: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      {
        base: { kind: "lying" },
        supports: [{ part: "back", kind: "lie", support: { kind: "ground" } }],
        props: [
          {
            subject: "press",
            frame: { position: ZERO, rotation: IDENTITY },
            points: {},
            motion: (t: number): IAutoMovieRigidTransform => ({
              position: { x: 0, y: -0.025 * t, z: 0 },
              rotation: IDENTITY,
            }),
          },
        ],
      },
    );
    const response: AutoMovieMotionHumanTasks.ICprChestResponse = {
      by: { type: "root", entity: "press" },
      depth: 0.025,
      seconds: 1.25,
    };
    const chestPlan: IAutoMovieMotionHumanPrepared =
      requireMotionValue(AutoMovieMotionHumanTasks.cprChestResponse({ ...lying, params: response }));
    assertEvent(chestPlan, "compressionWindow", 0);
    assert.ok(chestPlan.tracks.some((track) =>
        track.type === "compression" &&
        track.bone === body.surfaces.regions.sternum.bone &&
        nclose(track.start, 0, 1e-12) && nclose(track.end, 1.25, 1e-12) &&
        chestPlan.inputs.some(({ name, target }) =>
          name === track.input && target.type === "root" && target.entity === "press")), "the sternum reads the pressing frame over the whole lying window");
    assert.ok(chestPlan.contacts.some(({ part, start, end }) =>
        part === "back" && nclose(start, 0, 1e-12) && nclose(end, 1, 1e-12)), "the plan leaves the back supported");
    const declined = readMotionFinding(
        AutoMovieMotionHumanTasks.cprChestResponse({
          ...lying,
          params: { ...response, depth: 0 },
        }),
    );
    assert.deepEqual([declined.kind, declined.axis], ["parameter", "groups[0][0].props.depth"], "zero depth refuses");
  }

  /** Read one authored event in action seconds. */
  function assertEvent(
    plan: IAutoMovieMotionHumanPrepared,
    name: string,
    seconds: number,
  ): void {
    assert.ok(plan.events.filter((event) => event.name === name).length === 1 &&
      nclose(plan.events.find((event) => event.name === name)!.time, seconds, 1e-12), `${name} at ${seconds} seconds`);
  }

  function resultRefusal(read: () => Parameters<typeof readMotionFinding>[0]): readonly string[] {
    const finding: IAutoMovieMotionError = readMotionFinding(read());
    return [finding.kind, finding.axis];
  }

  test("Work and craft templates preserve their staged bases, contacts and cues", async () => {
    await carry();
    await underneath();
    await chestCompression();
  });

});
