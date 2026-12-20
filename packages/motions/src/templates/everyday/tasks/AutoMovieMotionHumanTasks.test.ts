import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
} from "@automovie/geometry";
import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import { AutoMovieArchetypeInfant } from "@automovie/archetypes";
import type { IAutoMovieMotionFrameSample, IAutoMovieMotionHumanPreparedInput } from "@automovie/interface";
import assert from "node:assert/strict";
import { readMotionFinding } from "../../../internal/test/motions/readMotionFinding";
import { requireArchetypeFixture } from "../../../internal/test/requireArchetypeFixture";
import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";
import { describe, test } from "vitest";
import { nclose, qclose, vclose } from "@automovie/config";

import type {
  IAutoMovieMotionError,
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedHold,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanObject,
  AutoMovieMotionHumanPose,
  AutoMovieMotionHumanPosture,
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
  const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

  const TIP: IAutoMovieVector3 = { x: 0.03, y: -0.015, z: 0.01 };

  const IDENTITY: IAutoMovieRigidTransform["rotation"] =
    AutoMovieGeometryQuaternion.identity();

  describe("held tool strokes", async (): Promise<void> => {
    const { context, surface, leftFrame, point }: IToolFixture =
      await toolFixture();
    const second: IAutoMovieVector3 = { x: 0.015, y: -0.004, z: 0 };
    const third: IAutoMovieVector3 = { x: 0.015, y: -0.004, z: 0.015 };
    const fourth: IAutoMovieVector3 = { x: 0.015, y: 0.008, z: 0.025 };
    const digit = { type: "pose", digit: "middle", flexion: [8, 4, 2] } as const;
    const paint: AutoMovieMotionHumanTasks.IPaintStroke = {
      brush: "tool",
      tip: "tip",
      surface,
      path: {
        type: "polyline",
        points: [ZERO, { ...second, y: 0 }, { ...third, y: 0 }],
      },
      seconds: 1,
    };
    const hoe: AutoMovieMotionHumanTasks.IHoeBed = {
      hoe: "tool",
      blade: "tip",
      bed: surface,
      raised: ZERO,
      bite: second,
      pullEnd: third,
      lifted: fourth,
      lowerSeconds: 0.25,
      pullSeconds: 0.5,
      liftSeconds: 0.25,
    };
    const sew: AutoMovieMotionHumanTasks.ISewStitch = {
      needle: "tool",
      tip: "tip",
      fabric: surface,
      ready: ZERO,
      pierced: second,
      underFabric: { x: 0.015, y: -0.008, z: 0.008 },
      emerged: third,
      drawn: fourth,
      insertSeconds: 0.25,
      passSeconds: 0.25,
      emergeSeconds: 0.25,
      drawSeconds: 0.25,
      side: "right",
      digits: [{ time: "pierced", digits: [digit], event: "pinchAdjusted" }],
    };
    const local: (shotPoint: IAutoMovieVector3) => IAutoMovieVector3 =
      AutoMovieGeometryRigidTransform.prepareLocalPoint(leftFrame);
    /** Place a world offset from the working tip in the other needle's axes. */
    function loop(offset: IAutoMovieVector3): IAutoMovieVector3 {
      return local({
        x: point.x + offset.x,
        y: point.y + offset.y,
        z: point.z + offset.z,
      });
    }
    const knit: AutoMovieMotionHumanTasks.IKnitStitch = {
      needle: "tool",
      tip: "tip",
      restingNeedle: { type: "held", prop: "resting" },
      ready: loop(ZERO),
      inserted: loop(second),
      wrapped: loop(third),
      drawn: loop(fourth),
      slipped: loop({ x: 0.005, y: 0.01, z: 0.024 }),
      insertSeconds: 0.25,
      wrapSeconds: 0.25,
      drawSeconds: 0.25,
      slipSeconds: 0.25,
      side: "right",
      digits: [{ time: "wrapped", digits: [digit], event: "yarnGuided" }],
    };
    const bandage: AutoMovieMotionHumanTasks.IWrapBandage = {
      roll: "tool",
      site: "tip",
      limb: surface,
      path: { type: "polyline", points: [ZERO, second, fourth] },
      seconds: 1.25,
    };
    const rows: readonly IStrokeExpectation[] = [
      {
        name: "paint",
        prepare: (tool: string): StrokeResult => AutoMovieMotionHumanTasks.paintStroke({
          ...context, params: { ...paint, brush: tool },
        }),
        points: [[1, { ...third, y: 0 }]],
        decisive: "stroke",
        events: [["stroke", 0]],
        frame: paint.surface,
        digits: false,
      },
      {
        name: "hoe",
        prepare: (tool: string): StrokeResult => AutoMovieMotionHumanTasks.hoeBed({
          ...context, params: { ...hoe, hoe: tool },
        }),
        points: [[0.25, second], [0.75, third], [1, fourth]],
        decisive: "bite",
        events: [
          ["bite", 0.25],
          ["pullEnd", 0.75],
          ["lifted", 1],
        ],
        frame: hoe.bed,
        digits: false,
      },
      {
        name: "bandage",
        prepare: (tool: string): StrokeResult => AutoMovieMotionHumanTasks.wrapBandage({
          ...context, params: { ...bandage, roll: tool },
        }),
        points: [[1.25, fourth]],
        decisive: "wrapped",
        events: [
          ["wrap", 0],
          ["wrapped", 1.25],
        ],
        frame: bandage.limb,
        digits: false,
      },
      {
        name: "sew",
        prepare: (tool: string): StrokeResult => AutoMovieMotionHumanTasks.sewStitch({
          ...context, params: { ...sew, needle: tool },
        }),
        points: [[0.25, second], [0.5, sew.underFabric], [0.75, third], [1, fourth]],
        decisive: "pierced",
        events: [
          ["pierced", 0.25],
          ["underFabric", 0.5],
          ["emerged", 0.75],
          ["drawn", 1],
          ["pinchAdjusted", 0.25],
        ],
        frame: sew.fabric,
        digits: true,
      },
      {
        name: "knit",
        prepare: (tool: string): StrokeResult => AutoMovieMotionHumanTasks.knitStitch({
          ...context, params: { ...knit, needle: tool },
        }),
        points: [[0.25, second], [0.5, third], [0.75, fourth], [1, { x: 0.005, y: 0.01, z: 0.024 }]],
        decisive: "drawn",
        events: [
          ["inserted", 0.25],
          ["wrapped", 0.5],
          ["drawn", 0.75],
          ["slipped", 1],
          ["yarnGuided", 0.5],
        ],
        frame: knit.restingNeedle,
        digits: true,
      },
    ];
    const display: ReturnType<typeof AutoMovieMotionHumanPosture.prepareDisplay> =
      AutoMovieMotionHumanPosture.prepareDisplay(context.body);
    const readWrist: ReturnType<typeof context.body.poseResolution.prepareBones> =
      context.body.poseResolution.prepareBones(["rightHand"]);
    const heldInWrist: IAutoMovieRigidTransform =
      AutoMovieGeometryRigidTransform.prepareRelative(wristAt(context.entry.posture))(
        context.prop("tool").frame(context.offset),
      );
    const toolTip: IAutoMovieVector3 =
      AutoMovieGeometryRigidTransform.preparePoint(heldInWrist)(TIP);
    function wristAt(posture: IAutoMovieMotionHumanPosture): IAutoMovieRigidTransform {
      const wrist: IAutoMovieResolvedBone =
        readWrist.map(display(posture))[AutoMovieGeometryBoneIndex.rightHand]!;
      return { position: wrist.worldPosition, rotation: wrist.worldRotation };
    }

    function whole(contact: IAutoMovieMotionHumanPreparedContact): boolean {
      return nclose(contact.start, 0, 1e-12) && nclose(contact.end, 1, 1e-12);
    }

    function owners(plan: IAutoMovieMotionHumanPrepared, expected: readonly string[]): void {
      const grips: string[] = [];
      const feet: string[] = [];
      for (const contact of plan.contacts) {
        assert.ok(whole(contact));
        if (contact.kind === "plant") feet.push(contact.part);
        else {
          assert.ok(contact.kind === "grip" && contact.support.kind === "prop");
          grips.push(`${contact.part}:${contact.support.subject}`);
        }
      }
      assert.deepEqual(feet.sort(), ["leftFoot", "rightFoot"]);
      assert.deepEqual(grips.sort(), expected);
      assert.deepEqual(plan.holds.map(({ side, prop, start }: IAutoMovieMotionHumanPreparedHold): string => {
        assert.equal(context.entry.holds[side], prop);
        assert.ok(nclose(start, 0, 1e-12));
        return `${side}Hand:${prop}`;
      }).sort(), expected);
      assert.deepEqual(plan.launches, []);
    }

    for (const row of rows) {
      test(`${row.name} keeps the working grip and reaches the authored tip marks`, (): void => {
        const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(row.prepare("tool"));
        assert.equal(plan.decisive, row.decisive);
        for (const [event, seconds] of row.events) assertEvent(plan, event, seconds);
        assert.ok(plan.inputs.some(({ name, target }: IAutoMovieMotionHumanPreparedInput): boolean =>
          name === "trace.right" && target.type === row.frame.type));
        assert.ok(plan.tracks.some((track: IAutoMovieMotionHumanPreparedTrack): boolean =>
          track.type === "limb" && track.limb === "rightArm" &&
          nclose(track.start, 0, 1e-12) && nclose(track.end, plan.end, 1e-12)));
        owners(plan, row.name === "knit" ? ["leftHand:resting", "rightHand:tool"] : ["rightHand:tool"]);
        assert.equal(plan.defaults.some(({ key }: IAutoMovieMotionHumanPrepared["defaults"][number]): boolean =>
          key === "contact.touch"), row.digits);
        const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
          AutoMovieMotionHumanEvaluator.prepareRead(context.body, plan);
        const inputs: ReturnType<typeof AutoMovieMotionHumanFrame.prepareSample>[] =
          plan.inputs.map(({ target }: IAutoMovieMotionHumanPreparedInput): ReturnType<typeof AutoMovieMotionHumanFrame.prepareSample> =>
            AutoMovieMotionHumanFrame.prepareSample(context, { target }),
          );
        function showAt(t: number): IAutoMovieRigidTransform {
          return wristAt(
            read(
              t,
              inputs.map((input: ReturnType<typeof AutoMovieMotionHumanFrame.prepareSample>): IAutoMovieMotionFrameSample => requireMotionValue(input(t))),
              undefined,
              context.entry.posture,
            ),
          );
        }
        function checkTip(seconds: number, offset: IAutoMovieVector3): void {
          const tip: IAutoMovieVector3 = AutoMovieGeometryRigidTransform.preparePoint(showAt(seconds))(toolTip);
          assert.ok(vclose(tip, {
            x: point.x + offset.x,
            y: point.y + offset.y,
            z: point.z + offset.z,
          }, AutoMovieCoreFilmTolerance.SITE), `the tip reaches its mark at ${seconds} s`);
        }
        checkTip(0, ZERO);
        for (const [seconds, offset] of row.points) checkTip(seconds, offset);
        const mid: IAutoMovieRigidTransform = showAt(0.61);
        showAt(0.14);
        const replay: IAutoMovieRigidTransform = showAt(0.61);
        assert.ok(vclose(mid.position, replay.position) && qclose(mid.rotation, replay.rotation));
        if (row.name === "paint") {
          const repeat: NonNullable<IAutoMovieMotionHumanPrepared["interrupts"]["paintStroke"]>[number] | undefined =
            plan.interrupts.paintStroke?.[0];
          assert.ok(repeat?.window.start === 1 && repeat.window.end === 1 && repeat.keep?.includes("grip") === true);
        }
      });

      test(`${row.name} refuses an unheld tool without publishing its stroke`, (): void => {
        const result: StrokeResult = row.prepare("unheld");
        assert.ok(!result.success && result.value !== null);
        const finding: IAutoMovieMotionError = readMotionFinding(result);
        assert.deepEqual([finding.kind, finding.axis], ["affordance", "groups[1][0].props.effector.prop"]);
        assert.deepEqual(result.value.events, []);
        assert.deepEqual(result.value.inputs, []);
        owners(result.value, row.name === "knit" ? ["leftHand:resting"] : []);
      });
    }

    test("refuses missing sites, collapsed pulls and simultaneous digit keys", (): void => {
      assert.deepEqual(resultRefusal((): ReturnType<typeof AutoMovieMotionHumanTasks.wrapBandage> =>
          AutoMovieMotionHumanTasks.wrapBandage({
            ...context,
            params: { ...bandage, site: "absent" },
          }),
        ), ["affordance", "groups[1][0].props.effector.site"], "an unavailable roll site refuses");
      assert.deepEqual(resultRefusal((): ReturnType<typeof AutoMovieMotionHumanTasks.hoeBed> =>
          AutoMovieMotionHumanTasks.hoeBed({
            ...context,
            params: { ...hoe, pullSeconds: 0 },
          }),
        ), ["parameter", "ratios"], "a zero-length pull would place two waypoints at one instant");
      assert.deepEqual(resultRefusal((): ReturnType<typeof AutoMovieMotionHumanTasks.sewStitch> =>
          AutoMovieMotionHumanTasks.sewStitch({
            ...context,
            params: { ...sew, digits: [sew.digits[0]!, sew.digits[0]!] },
          }),
        ), ["parameter", "keys[1].time"], "repeated digit key times refuse on the stitch clock");
    });
  });

  /**
   * Brick placement schedules a bedding dwell before releasing the held prop.
   *
   * Scenarios:
   * 1. The brick reaches the course at 0.5 s and is released at 0.75 s.
   * 2. The chosen hand's custody window ends at release.
   * 3. A different holding hand cannot place the brick.
   */
  async function brick(): Promise<void> {
    const { context, surface }: IToolFixture = await toolFixture();
    const params: AutoMovieMotionHumanTasks.ISetBrick = {
      brick: "tool",
      side: "right",
      beddingSite: "tip",
      course: surface,
      approachSeconds: 0.5,
      bedSeconds: 0.25,
      withdrawSeconds: 0.25,
    };
    const plan: IAutoMovieMotionHumanPrepared =
      requireMotionValue(AutoMovieMotionHumanTasks.setBrick({ ...context, params }));
    assertEvent(plan, "bedded", 0.5);
    assertEvent(plan, "released", 0.75);
    assert.deepEqual(plan.decisive, "bedded", "bedding is decisive");
    assert.ok(plan.contacts.some(({ part, kind, support, start, end }) =>
        part === "rightHand" && kind === "grip" && support.kind === "prop" &&
        support.subject === params.brick && nclose(start, 0, 1e-12) &&
        nclose(end, 0.75, 1e-12)), "the laying hand releases the named brick at the end of the dwell");
    assert.deepEqual(resultRefusal((): ReturnType<typeof AutoMovieMotionHumanTasks.setBrick> =>
        AutoMovieMotionHumanTasks.setBrick({
          ...context,
          params: { ...params, side: "left" },
        }),
      ), ["affordance", "groups[2][0].props.prop"], "the other hand lacks custody");
  }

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

  interface IToolFixture {
    context: IAutoMovieMotionHumanActionContext;
    surface: IAutoMovieMotionFrameTarget;
    leftFrame: IAutoMovieRigidTransform;
    point: IAutoMovieVector3;
  }

  type StrokeResult = ReturnType<typeof AutoMovieMotionHumanTasks.paintStroke>;

  interface IStrokeExpectation {
    prepare(tool: string): StrokeResult;
    points: readonly (readonly [number, IAutoMovieVector3])[];
    name: string;
    decisive: string;
    events: readonly (readonly [string, number])[];
    frame: IAutoMovieMotionFrameTarget;
    digits: boolean;
  }

  /** Stage short tool strokes around the display of a bent, already held wrist. */
  async function toolFixture(): Promise<IToolFixture> {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const entry: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
    );
    const rest: IAutoMovieMotionHumanPosture = entry.entry.posture;
    const posture: IAutoMovieMotionHumanPosture = {
      ...rest,
      joints: {
        ...rest.joints,
        rightUpperArm: [35, 22, 0],
        rightLowerArm: [75, 0, 0],
      },
    };
    const posed: IAutoMovieMotionHumanActionContext =
      motionActionContext(body, {}, { posture });
    const bones = body.poseResolution.prepareBones(["rightHand", "leftHand"])
      .map(posed.entry.pose);
    /** Read the entry grip's bone frame. */
    function hand(side: AutoMovieHumanSide): IAutoMovieRigidTransform {
      const bone: IAutoMovieResolvedBone =
        bones[AutoMovieGeometryBoneIndex[`${side}Hand`]]!;
      return { position: bone.worldPosition, rotation: bone.worldRotation };
    }
    const offset: IAutoMovieRigidTransform = {
      position: { x: 0.025, y: -0.01, z: 0.015 },
      rotation: AutoMovieGeometryQuaternion.inverse(hand("right").rotation),
    };
    const tool: IAutoMovieMotionHumanProp = {
      subject: "tool",
      frame: { position: ZERO, rotation: IDENTITY },
      points: { tip: { point: TIP, normal: UP } },
      affordances: [
        {
          id: "tip",
          kind: "surface",
          frame: {
            translation: TIP,
            rotation: IDENTITY,
            scale: { x: 1, y: 1, z: 1 },
          },
          extent: null,
        },
      ],
    };
    const resting: IAutoMovieMotionHumanProp = {
      subject: "resting",
      frame: { position: ZERO, rotation: IDENTITY },
      points: {},
    };
    const leftFrame: IAutoMovieRigidTransform = hand("left");
    const rightFrame: IAutoMovieRigidTransform =
      AutoMovieGeometryRigidTransform.prepareCompose(hand("right"))(offset);
    const point: IAutoMovieVector3 =
      AutoMovieGeometryRigidTransform.preparePoint(rightFrame)(TIP);
    return {
      context: motionActionContext(body, {}, {
        posture,
        holds: { right: tool.subject, left: resting.subject },
        carried: { right: offset, left: { position: ZERO, rotation: IDENTITY } },
        props: [tool, resting],
      }),
      surface: {
        type: "world",
        transform: { position: point, rotation: IDENTITY },
      },
      leftFrame,
      point,
    };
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
    await brick();
    await carry();
    await underneath();
    await chestCompression();
  });

});

/**
 * A held infant is brought into the carrying arm's crook and rocked there.
 *
 * Scenarios:
 *
 * 1. The approach ends at `held`, the hold lasts its authored seconds, and the
 *    carrying grip stays through the `relax` cut.
 * 2. Changing the approach and hold lengths changes the plan's end, and an
 *    absent sway leaves the rock motion out.
 * 3. A missing held infant and a zero approach are refused.
 */
describe("tasks hold infant plan", () => {
  test("cradles the held infant through its approach and hold and keeps the grip", async () => {
    const IDENTITY = AutoMovieGeometryQuaternion.identity();
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const infant = AutoMovieMotionHumanObject.prop(
      "infant",
      requireArchetypeFixture(AutoMovieArchetypeInfant.create()),
      { at: { x: 0, y: 1, z: 0 }, yaw: 0 },
    );
    const options = {
      props: [infant],
      holds: { right: "infant" as const },
      carried: {
        right: { position: ZERO, rotation: IDENTITY },
      },
    };
    const context = motionActionContext(
      body,
      {
        prop: "infant",
        approachSeconds: 0.9,
        holdSeconds: 2,
        sway: { amplitude: 0.03, period: 1.2 },
      },
      options,
    );
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanTasks.holdInfant(context),
    );
    const event = (name: string): number => {
      const match = plan.events.find((candidate) => candidate.name === name);
      assert.ok(match, `missing ${name}`);
      return match.time;
    };
    assert.equal(plan.decisive, "held");
    assert.equal(plan.family, "holdInfant");
    assert.ok(nclose(event("held"), 0.9, 1e-9));
    assert.ok(nclose(event("relax"), plan.end, 1e-9));
    assert.ok(nclose(plan.end, 2.9, 1e-9));
    assert.ok(
      plan.contacts.some(
        ({ part, kind, support, end }) =>
          part === "rightHand" &&
          kind === "grip" &&
          support.kind === "prop" &&
          support.subject === "infant" &&
          end >= 0.999,
      ),
      "the right hand keeps the infant grip through the end",
    );
    assert.equal(
      plan.interrupts.any?.[0]?.window.start,
      "relax",
      "another act can take over once recovered",
    );

    const plain = requireMotionValue(
      AutoMovieMotionHumanTasks.holdInfant(
        motionActionContext(
          body,
          { prop: "infant", approachSeconds: 0.9, holdSeconds: 2 },
          options,
        ),
      ),
    );
    assert.ok(
      nclose(plain.end, plan.end, 1e-9),
      "removing the sway keeps the same timing",
    );
    assert.notDeepEqual(
      plain.tracks,
      plan.tracks,
      "the rocking sway changes the prepared cradle motion while the timings hold",
    );

    const still = requireMotionValue(
      AutoMovieMotionHumanTasks.holdInfant(
        motionActionContext(
          body,
          { prop: "infant", approachSeconds: 0.4, holdSeconds: 1.1 },
          options,
        ),
      ),
    );
    assert.ok(nclose(still.end, 1.5, 1e-9));

    const unheld = motionActionContext(
      body,
      { prop: "infant", approachSeconds: 0.4, holdSeconds: 1.1 },
      { props: [infant] },
    );
    const finding = readMotionFinding(
      AutoMovieMotionHumanTasks.holdInfant(unheld),
    );
    assert.equal(finding.kind, "participant");
  });
});
