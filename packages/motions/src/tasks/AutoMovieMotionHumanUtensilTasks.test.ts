import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";
import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRigidTransform,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionFrameTargetWorld,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanGrip,
  AutoMovieMotionHumanHandFrame,
  AutoMovieMotionHumanRefusal,
  AutoMovieMotionHumanUtensilTasks,
} from "../index";
import { ORIGIN } from "../internal/reference-frames/ORIGIN";
import { ZERO } from "../internal/reference-frames/ZERO";
import { captureRefusal } from "../internal/test/motions/captureRefusal";
import { humanFixtureBody } from "../internal/test/motions/humanFixtureBody";
import {
  motionActionContext,
} from "../internal/test/motions/motionActionContext";
import { testAffordance } from "../internal/test/motions/testAffordance";

/**
 * Check the utensil action family's plan clocks, grip custody and refusals.
 *
 * Scenarios:
 *
 * 1. Scissors, chopsticks and a drill coordinate articulated drives and digits.
 * 2. Cutlery, lids, caps and a wrench keep the working and supporting grips.
 * 3. Sweeping, mopping and vacuuming keep their named grips through tool travel.
 */
describe("tasks utensil template plan", () => {
  const WORLD: IAutoMovieMotionFrameTargetWorld = {
    type: "world",
    transform: ORIGIN,
  };

  /**
   * Preserve the spoon's grip and transfer the portion at the authored cue.
   *
   * @evidence contracts/development/testing.md#behavioral-verification The public scoop uses held entry custody and refuses a loading phase with no time.
   * @evidence contracts/development/testing.md#independent-expectations The fixture's 0.25 s loading and 0.5 s lift give fixed cue times independent of its arm fit.
   */
  test("Scoop transfers food at the loading cue and keeps the entered grip", async () => {
    const { body, posture, right, rightFrame }: IUtensils = await utensils();
    const food: IAutoMovieMotionHumanProp = { subject: "food", frame: rightFrame, points: {} };
    const course: AutoMovieMotionHumanUtensilTasks.IScoop = {
      spoon: right.subject,
      side: "right",
      frame: { type: "world", transform: rightFrame },
      ready: ORIGIN,
      loaded: { ...ORIGIN, position: { x: 0, y: 0, z: 0.005 } },
      lifted: { ...ORIGIN, position: { x: 0, y: 0.005, z: 0.005 } },
      food: { prop: food.subject, point: "tip" },
      scoopSeconds: 0.25,
      liftSeconds: 0.5,
    };
    const context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanUtensilTasks.IScoop> =
      motionActionContext(body, course, {
        posture,
        props: [right, food],
        holds: { right: right.subject },
      });
    const plan: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanUtensilTasks.scoop(context);
    assertEvents(plan, "scooped", [["loading", 0], ["scooped", 0.25], ["lifted", 0.75]]);
    assertGrip(plan, right.subject, "right");
    assert.deepEqual(plan.mounts, [{
      prop: food.subject,
      onto: right.subject,
      point: "tip",
      start: 1 / 3,
    }]);
    assert.deepEqual(plan.interrupts.handToFace?.[0]?.window, { start: 1, end: 1 });
    assert.ok(plan.interrupts.handToFace?.[0]?.keep?.includes("grip"));
    assertRefusal(
      () => AutoMovieMotionHumanUtensilTasks.scoop({
        ...context,
        params: { ...course, scoopSeconds: 0 },
      }),
      "parameter",
      "scoopSeconds",
    );
    assertRefusal(
      () => AutoMovieMotionHumanUtensilTasks.scoop({
        ...context,
        params: { ...course, food: { prop: food.subject, point: "missing" } },
      }),
      "affordance",
      "point",
    );
  });

  /**
   * The scissors, chopsticks and drill use different cues on their drive clocks.
   *
   * Scenarios:
   * 1. The scissor hinge returns at the snip, and chopsticks dwell at closure.
   * 2. The drill keeps the trigger pressed across the feed and withdrawal.
   * 3. A zero dwell is admitted. Grip, ordered seconds and a moving pad site
   *    are required.
   *
   */
  async function checkArticulatedTools(): Promise<void> {
    const { body, posture, right, rightFrame, left }: IUtensils = await utensils();
    const entered: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      {
        posture,
        holds: { right: right.subject, left: left.subject },
        props: [right, left],
      },
    );
    const snip: AutoMovieMotionHumanUtensilTasks.ISnip = {
      scissors: right.subject,
      side: "right",
      thumbRing: "thumbRing",
      openSeconds: 0.25,
      dwellSeconds: 0.125,
      closeSeconds: 0.375,
    };
    const chopsticks: AutoMovieMotionHumanUtensilTasks.IPinchChopsticks = {
      chopsticks: right.subject,
      side: "right",
      indexSite: "indexPad",
      pinchSeconds: 0.25,
      dwellSeconds: 0.25,
      openSeconds: 0.375,
    };
    const drill: AutoMovieMotionHumanUtensilTasks.IDrill = {
      drill: right.subject,
      side: "right",
      trigger: "triggerPad",
      bit: "tip",
      work: { type: "world", transform: rightFrame },
      ready: ZERO,
      depth: { x: 0, y: 0, z: 0.012 },
      squeezeSeconds: 0.25,
      feedSeconds: 0.375,
      withdrawSeconds: 0.25,
      releaseSeconds: 0.125,
    };
    const rows: readonly IDriveExpectation[] = [
      {
        plan: AutoMovieMotionHumanUtensilTasks.snip({ ...entered, params: snip }),
        family: "snip",
        decisive: "snipped",
        events: [
          ["opened", 0.25],
          ["closing", 0.375],
          ["snipped", 0.75],
        ],
        articulation: "scissorHinge",
        keys: [0, 0.25, 0.375, 0.75],
        digit: "rightThumb",
      },
      {
        plan: AutoMovieMotionHumanUtensilTasks.pinchChopsticks({
          ...entered,
          params: chopsticks,
        }),
        family: "pinchChopsticks",
        decisive: "pinched",
        events: [
          ["pinched", 0.25],
          ["opening", 0.5],
        ],
        articulation: "chopstickHinge",
        keys: [0, 0.25, 0.5, 0.875],
        digit: "rightIndex",
      },
      {
        plan: AutoMovieMotionHumanUtensilTasks.drill({
          ...entered,
          params: drill,
        }),
        family: "drill",
        decisive: "fed",
        events: [
          ["feed", 0.25],
          ["fed", 0.625],
          ["withdrawn", 0.875],
        ],
        articulation: "triggerSlider",
        keys: [0, 0.25, 0.875, 1],
        digit: "rightIndex",
      },
    ];
    for (const row of rows) {
      assertEvents(row.plan, row.decisive, row.events);
      assert.deepEqual(row.plan.family, row.family, `${row.family} family`);
      assert.ok(row.plan.drives.length === 1 &&
          row.plan.drives.some(({ prop, articulation, travel }) =>
            prop === right.subject && articulation === row.articulation &&
            sameTimes(travel.times, row.keys)) &&
          row.plan.tracks.some((track) =>
            track.type === "joint" && track.bone.startsWith(row.digit) &&
            sameTimes(track.angles.times, row.keys)) &&
          nclose(row.plan.end, row.keys[row.keys.length - 1]!, 1e-12), `${row.family} drives its joint and keys its working digit on the same clock`);
      assertGrip(row.plan, right.subject, "right");
      assertRepeat(row.plan, row.family);
    }
    const drillPlan: IAutoMovieMotionHumanPrepared = rows[2]!.plan;
    assert.ok(drillPlan.tracks.some((track) =>
        track.type === "limb" && track.limb === "rightArm" &&
        nclose(track.start, 0.25, 1e-12) && nclose(track.end, 0.875, 1e-12)) &&
        drillPlan.inputs.some(({ name, target }) =>
          name === "trace.right" && target.type === "world"), "the feed arm reads the work frame only during the full trigger hold");
    const immediate: IAutoMovieMotionHumanPrepared =
      AutoMovieMotionHumanUtensilTasks.snip({
        ...entered,
        params: { ...snip, dwellSeconds: 0 },
      });
    assertEvents(immediate, "snipped", [
      ["opened", 0.25],
      ["closing", 0.25],
      ["snipped", 0.625],
    ]);
    assert.ok(sameTimes(immediate.drives[0]!.travel.times, [0, 0.25, 0.625]), "an immediate close shares one drive key with the opening");
    assertRefusal(
      () =>
        AutoMovieMotionHumanUtensilTasks.snip({
          ...entered,
          params: { ...snip, side: "left" },
        }),
      "affordance",
      "prop",
    );
    assertRefusal(
      () =>
        AutoMovieMotionHumanUtensilTasks.pinchChopsticks({
          ...entered,
          params: { ...chopsticks, indexSite: "tip" },
        }),
      "affordance",
      "by.site",
    );
    assertRefusal(
      () =>
        AutoMovieMotionHumanUtensilTasks.drill({
          ...entered,
          params: { ...drill, squeezeSeconds: 0 },
        }),
      "parameter",
      "at",
    );
  }

  /**
   * Cutlery, closures and a wrench distinguish the working arm from its support.
   *
   * Scenarios:
   * 1. The knife traces while the fork stays in its entry grip.
   * 2. The lid and screw cap turn before each clears its vessel.
   * 3. The wrench throw leaves its grip and a missing working grip is refused.
   *
   */
  async function checkRigidTools(): Promise<void> {
    const { body, posture, right, rightFrame, left }: IUtensils = await utensils();
    const entered: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      {
        posture,
        holds: { right: right.subject, left: left.subject },
        props: [right, left],
      },
    );
    const frame: IAutoMovieMotionFrameTargetWorld = {
      type: "world",
      transform: rightFrame,
    };
    const turned: IAutoMovieRigidTransform = {
      position: ZERO,
      rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
        4,
      ),
    };
    const closure: AutoMovieMotionHumanUtensilTasks.IClosureCourse = {
      side: "right",
      steady: "left",
      frame,
      loosened: turned,
      lifted: { ...turned, position: { x: 0, y: 0.018, z: 0 } },
      turnSeconds: 0.5,
      liftSeconds: 0.25,
    };
    const cutlery: AutoMovieMotionHumanUtensilTasks.ICutWithKnifeAndFork = {
      knife: right.subject,
      knifeSide: "right",
      blade: "tip",
      fork: left.subject,
      forkSide: "left",
      course: frame,
      path: {
        type: "polyline",
        points: [ZERO, { x: 0, y: -0.008, z: 0.015 }],
      },
      seconds: 0.625,
    };
    const wrench: AutoMovieMotionHumanUtensilTasks.IWrenchTurn = {
      wrench: right.subject,
      side: "right",
      frame,
      via: turned,
      turned: {
        ...turned,
        rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
          8,
        ),
      },
      firstSeconds: 0.25,
      finishSeconds: 0.25,
    };
    const rows: readonly IRigidExpectation[] = [
      {
        plan: AutoMovieMotionHumanUtensilTasks.cutWithKnifeAndFork({
          ...entered,
          params: cutlery,
        }),
        family: "cutWithKnifeAndFork",
        decisive: "cutEnd",
        events: [
          ["cutStart", 0],
          ["cutEnd", 0.625],
        ],
        end: 0.625,
        steady: true,
      },
      {
        plan: AutoMovieMotionHumanUtensilTasks.openJar({
          ...entered,
          params: { ...closure, jar: left.subject, lid: right.subject },
        }),
        family: "openJar",
        decisive: "opened",
        events: [
          ["loosened", 0.5],
          ["opened", 0.75],
        ],
        end: 0.75,
        steady: true,
      },
      {
        plan: AutoMovieMotionHumanUtensilTasks.openBottle({
          ...entered,
          params: {
            ...closure,
            bottle: left.subject,
            cap: right.subject,
            turnSeconds: 0.375,
          },
        }),
        family: "openBottle",
        decisive: "opened",
        events: [
          ["loosened", 0.375],
          ["opened", 0.625],
        ],
        end: 0.625,
        steady: true,
      },
      {
        plan: AutoMovieMotionHumanUtensilTasks.wrenchTurn({
          ...entered,
          params: wrench,
        }),
        family: "wrenchTurn",
        decisive: "turned",
        events: [["turned", 0.5]],
        end: 0.5,
        steady: false,
      },
    ];
    for (const row of rows) {
      assertEvents(row.plan, row.decisive, row.events);
      assert.deepEqual(row.plan.family, row.family, `${row.family} family`);
      assert.ok(nclose(row.plan.end, row.end, 1e-12) &&
          row.plan.tracks.some((track) => track.type === "limb" && track.limb === "rightArm") &&
          row.plan.tracks.every((track) => track.type !== "limb" || track.limb !== "leftArm"), `${row.family} moves the working arm on the authored clock`);
      assertGrip(row.plan, right.subject, "right");
      if (row.steady) assertGrip(row.plan, left.subject, "left");
    }
    assertRepeat(rows[0]!.plan, "cutWithKnifeAndFork");
    assertRefusal(
      () =>
        AutoMovieMotionHumanUtensilTasks.openBottle({
          ...entered,
          params: { ...closure, bottle: left.subject, cap: "unheld" },
        }),
      "affordance",
      "prop",
    );
  }

  /**
   * Three cleaning passes each publish one tool course and its entered grips.
   *
   * Scenarios:
   * 1. The broom and mop each publish two grip contacts and a single prop course.
   * 2. One handle hand follows a vacuum head on the same entered stance.
   * 3. A missing shaft site refuses before work begins.
   *
   */
  async function checkCleaningTools(): Promise<void> {
    const { body, posture, rightFrame, leftFrame }: IUtensils = await utensils();
    const sides: readonly AutoMovieHumanSide[] = ["left", "right"];
    const prop: IAutoMovieMotionHumanProp = {
      subject: "shaft",
      frame: ORIGIN,
      points: {},
      affordances: [
        testAffordance("leftGrip", "bar", ZERO, undefined, {
          aperture: 0.036,
          symmetry: "round",
        }),
        testAffordance("rightGrip", "bar", ZERO, undefined, {
          aperture: 0.036,
          symmetry: "round",
        }),
      ],
      shapes: [
        {
          id: "shaft",
          kind: "capsule",
          material: "steel",
          radius: 0.018,
          halfLength: 0.42,
          transform: {
            position: ZERO,
            rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(
              90,
            ),
          },
        },
      ],
    };
    const unheld: IAutoMovieMotionHumanActionContext =
      motionActionContext(body, {}, { posture, props: [prop] });
    const frames: Readonly<Record<AutoMovieHumanSide, IAutoMovieRigidTransform>> = {
      left: leftFrame,
      right: rightFrame,
    };
    const sites: IAutoMovieAffordance[] = sides.map((side): IAutoMovieAffordance => {
      const id: string = `${side}Grip`;
      const staged = AutoMovieMotionHumanGrip.prepareAt(unheld, {
        side,
        target: { type: "site", entity: prop.subject, site: id },
      })(0);
      return testAffordance(
        id,
        "bar",
        AutoMovieEngineRigidTransform.preparePoint(frames[side])(staged.goal.contact!),
        undefined,
        { aperture: 0.036, symmetry: "round" },
      );
    });
    const shared: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
      {
        posture,
        holds: { left: prop.subject, right: prop.subject },
        props: [{ ...prop, affordances: sites }],
      },
    );
    const floor: AutoMovieMotionHumanUtensilTasks.ITwoHandFloorStroke = {
      tool: prop.subject,
      frame: WORLD,
      ready: ORIGIN,
      far: { ...ORIGIN, position: { x: 0, y: 0, z: 0.005 } },
      recovered: ORIGIN,
      strokeSeconds: 0.5,
      recoverSeconds: 0.25,
      leftGrip: "leftGrip",
      rightGrip: "rightGrip",
    };
    const oneHand: IAutoMovieMotionHumanActionContext = {
      ...shared,
      entry: { ...shared.entry, holds: { right: prop.subject } },
    };
    const rows: readonly ICleaningExpectation[] = [
      {
        plan: AutoMovieMotionHumanUtensilTasks.sweep({ ...shared, params: floor }),
        family: "sweep",
        turn: "swept",
        grips: ["leftGrip", "rightGrip"],
      },
      {
        plan: AutoMovieMotionHumanUtensilTasks.mop({ ...shared, params: floor }),
        family: "mop",
        turn: "pushed",
        grips: ["leftGrip", "rightGrip"],
      },
      {
        plan: AutoMovieMotionHumanUtensilTasks.vacuum({
          ...oneHand,
          params: { ...floor, side: "right", grip: "rightGrip" },
        }),
        family: "vacuum",
        turn: "forward",
        grips: ["rightGrip"],
      },
    ];
    for (const row of rows) {
      assertEvents(row.plan, row.turn, [
        ["stroke", 0],
        [row.turn, 0.5],
        ["recovered", 0.75],
      ]);
      assert.deepEqual(row.plan.family, row.family, `${row.family} family`);
      const courses = row.plan.tracks.filter((track) => track.type === "prop");
      assert.ok(courses.length === 1 && courses[0]!.prop === prop.subject &&
          sameTimes(courses[0]!.position.times, [0, 0.5, 0.75]) &&
          sameTimes(courses[0]!.rotation.times, [0, 0.5, 0.75]), `${row.family} has one course with three keyed poses`);
      assert.deepEqual(row.plan.claims
          .filter(({ entity }) => entity === prop.subject)
          .map(({ site }) => site), row.grips, `${row.family} keeps the named tool sites`);
      assertGrip(row.plan, prop.subject, "right");
      if (row.grips.length === 2) assertGrip(row.plan, prop.subject, "left");
      assertRepeat(row.plan, row.family);
    }
    assertRefusal(
      () =>
        AutoMovieMotionHumanUtensilTasks.sweep({
          ...shared,
          params: { ...floor, leftGrip: "absent" },
        }),
      "affordance",
      "holders[0].site",
    );
  }

  /** A plan with its expected decisive mark and event seconds. */
  interface IPlanExpectation {
    plan: IAutoMovieMotionHumanPrepared;
    family: string;
    decisive: string;
    events: readonly (readonly [string, number])[];
  }

  /** An articulation and the digit that keys it. */
  interface IDriveExpectation extends IPlanExpectation {
    articulation: string;
    keys: readonly number[];
    digit: string;
  }

  /** An arm motion with an optional stationary grip on a second prop. */
  interface IRigidExpectation extends IPlanExpectation {
    end: number;
    steady: boolean;
  }

  /** A cleaning course with its middle cue and held sites. */
  interface ICleaningExpectation {
    plan: IAutoMovieMotionHumanPrepared;
    family: string;
    turn: string;
    grips: readonly string[];
  }

  /** Posed wrists and material props staged around an entered grip. */
  interface IUtensils {
    body: IAutoMovieMotionHumanBody;
    posture: IAutoMovieMotionHumanPosture;
    right: IAutoMovieMotionHumanProp;
    left: IAutoMovieMotionHumanProp;
    rightFrame: IAutoMovieRigidTransform;
    leftFrame: IAutoMovieRigidTransform;
  }

  /** Stage distinct hinge and slider pads at their entry points. */
  async function utensils(): Promise<IUtensils> {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const rest: IAutoMovieMotionHumanPosture = motionActionContext(
      body,
      {},
    ).entry.posture;
    const posture: IAutoMovieMotionHumanPosture = {
      ...rest,
      joints: {
        ...rest.joints,
        leftUpperArm: [35, 22, 0],
        leftLowerArm: [75, 0, 0],
        rightUpperArm: [35, 22, 0],
        rightLowerArm: [75, 0, 0],
      },
    };
    const { entry } = motionActionContext(body, {}, { posture });
    const bones = body.poseResolution
      .prepareBones(["leftHand", "rightHand"])
      .map(entry.pose);
    /** Read the staged wrist frame. */
    function wrist(side: AutoMovieHumanSide): IAutoMovieRigidTransform {
      const bone: IAutoMovieResolvedBone = bones[AutoMovieEngineBoneIndex[`${side}Hand`]]!;
      return { position: bone.worldPosition, rotation: bone.worldRotation };
    }
    const leftFrame: IAutoMovieRigidTransform = wrist("left");
    const rightFrame: IAutoMovieRigidTransform = wrist("right");
    const local: (point: IAutoMovieVector3) => IAutoMovieVector3 =
      AutoMovieEngineRigidTransform.prepareLocalPoint(rightFrame);
    const thumb: IAutoMovieVector3 = local(
      AutoMovieMotionHumanHandFrame.prepareOfPose(body, "right", "thumbPad")(entry.pose).point,
    );
    const index: IAutoMovieVector3 = local(
      AutoMovieMotionHumanHandFrame.prepareOfPose(body, "right", "indexPad")(entry.pose).point,
    );
    const right: IAutoMovieMotionHumanProp = {
      subject: "rightTool",
      frame: rightFrame,
      points: { tip: { point: ZERO, normal: { x: 0, y: 1, z: 0 } } },
      affordances: [
        testAffordance("tip", "socket", ZERO),
        testAffordance(
          "scissorHinge",
          "hinge",
          { ...thumb, z: thumb.z + 0.012 },
          undefined,
          { travel: 12 },
        ),
        testAffordance("thumbRing", "handle", thumb, undefined, {
          rides: "scissorHinge",
        }),
        testAffordance(
          "chopstickHinge",
          "hinge",
          { ...index, z: index.z + 0.012 },
          undefined,
          { travel: 8 },
        ),
        testAffordance("indexPad", "surface", index, undefined, {
          rides: "chopstickHinge",
        }),
        testAffordance("triggerSlider", "slider", index, undefined, {
          travel: 0.002,
        }),
        testAffordance("triggerPad", "button", index, undefined, {
          rides: "triggerSlider",
        }),
      ],
    };
    const left: IAutoMovieMotionHumanProp = {
      subject: "leftTool",
      frame: leftFrame,
      points: {},
    };
    return { body, posture, right, left, rightFrame, leftFrame };
  }

  /** Check the named phase times in plan order. */
  function assertEvents(
    plan: IAutoMovieMotionHumanPrepared,
    decisive: string,
    expected: readonly (readonly [string, number])[],
  ): void {
    assert.deepEqual(plan.decisive, decisive, "decisive event");
    const names: readonly string[] = expected.map(([name]) => name);
    const actual = plan.events.filter(({ name }) => names.includes(name));
    assert.deepEqual(actual.map(({ name }) => name), names, "named events in order");
    assert.ok(sameTimes(
        actual.map(({ time }) => time),
        expected.map(([, seconds]) => seconds),
      ), "named events use the authored seconds");
  }

  /** Check each plan's exact key clock within one picosecond. */
  function sameTimes(actual: readonly number[], expected: readonly number[]): boolean {
    return actual.length === expected.length &&
      actual.every((value, i) => nclose(value, expected[i]!, 1e-12));
  }

  /** Check the named hand's contact and continuing hold. */
  function assertGrip(plan: IAutoMovieMotionHumanPrepared, prop: string, side: AutoMovieHumanSide): void {
    assert.ok(plan.contacts.some(({ part, kind, support, start, end }) =>
        part === `${side}Hand` && kind === "grip" && support.kind === "prop" &&
        support.subject === prop && nclose(start, 0, 1e-12) && nclose(end, 1, 1e-12)) &&
        plan.holds.some((hold) => hold.prop === prop && hold.side === side &&
          nclose(hold.start, 0, 1e-12)), `${side} holds ${prop} throughout the action`);
  }

  /** Check the end cut used by another pass of the same action. */
  function assertRepeat(plan: IAutoMovieMotionHumanPrepared, family: string): void {
    const cut = plan.interrupts[family]?.[0];
    assert.ok(cut?.window.start === 1 && cut.window.end === 1 && cut.keep?.includes("grip") === true, `${family} admits a repeat from its end with the tool still held`);
  }

  /** Check the public command's refusal rather than a failed fit. */
  function assertRefusal(
    read: () => IAutoMovieMotionHumanPrepared,
    kind: AutoMovieMotionHumanRefusal["kind"],
    axis: string,
  ): void {
    const error: AutoMovieMotionHumanRefusal | null =
      captureRefusal(AutoMovieMotionHumanRefusal, read);
    assert.deepEqual([error?.kind, error?.axis], [kind, axis], `refusal on ${axis}`);
  }

  test("Check the utensil action family's plan clocks, grip custody and refusals", async () => {
    await checkArticulatedTools();
    await checkRigidTools();
    await checkCleaningTools();
  });
});
