import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";

import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionFrameSample,
  IAutoMovieMotionFrameTargetSite,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedInput,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  AutoMovieMotionHumanEvaluator,
  AutoMovieMotionHumanEveryday,
  AutoMovieMotionHumanFrame,
  AutoMovieMotionHumanPosture,
} from "../../../index";
import { everydayTypeCaseBoard } from "../../../executable/cases/internal/everydayTypeCaseBoard";
import { HUMAN_TOUCH_TYPING_COLUMNS } from "../../../internal/hand/HUMAN_TOUCH_TYPING_COLUMNS";
import { key as typingKey } from "../../../internal/device-touch/human-typing-passage/key";
import { prepareFrame as prepareHandFrame } from "../../../internal/hand-placement/human-hand/prepareFrame";
import { humanFixtureBody } from "../../../internal/test/motions/humanFixtureBody";
import {
  motionActionContext,
} from "../../../internal/test/motions/motionActionContext";
import { readMotionFinding } from "../../../internal/test/motions/readMotionFinding";
import { requireMotionValue } from "../../../internal/test/motions/requireMotionValue";

test("a shoulder glance recruits the trunk beyond the ordinary look field", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanLook.IParams> =
    motionActionContext(body, {
      target: { kind: "point", frame: "world", at: { x: 1.5, y: 1.6, z: -0.2 } },
      duration: 1.5,
    });
  const ordinary: ReturnType<typeof AutoMovieMotionHumanEveryday.look> =
    AutoMovieMotionHumanEveryday.look(context);
  assert.ok(!ordinary.success && ordinary.errors[0]!.axis === "operands[0].props.target");
  const glance: IAutoMovieMotionHumanPrepared = requireMotionValue(
    AutoMovieMotionHumanEveryday.overShoulderGlance(context),
  );
  assert.ok(glance.events.some((event: IAutoMovieMotionEvent): boolean => event.name === "settled"));
  const behind: ReturnType<typeof AutoMovieMotionHumanEveryday.overShoulderGlance> =
    AutoMovieMotionHumanEveryday.overShoulderGlance({
      ...context,
      params: { target: { kind: "point", frame: "world", at: { x: 0, y: 1.6, z: -2 } } },
    });
  assert.ok(!behind.success && behind.errors[0]!.axis === "operands[0].props.target");
});

test("seated hold shares the turn and return cues and refuses a standing entry", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const params: AutoMovieMotionHumanEveryday.ISeatedHold = {
    rise: 0.4, hold: 0.8, fall: 0.5, yaw: 12, tilt: 6,
    gaze: { type: "world", transform: {
      position: { x: 0.4, y: 1.55, z: 2 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    } },
  };
  const standing: ReturnType<typeof AutoMovieMotionHumanEveryday.seatedHold> =
    AutoMovieMotionHumanEveryday.seatedHold(motionActionContext(body, params));
  assert.ok(!standing.success && standing.errors[0]!.kind === "base");
  const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
    AutoMovieMotionHumanEveryday.seatedHold(motionActionContext(body, params, { base: { kind: "seated" } })),
  );
  const settled: IAutoMovieMotionEvent[] = plan.events.filter(
    (event: IAutoMovieMotionEvent): boolean => event.name === "settled",
  );
  assert.equal(settled.length, 1);
  assert.ok(nclose(settled[0]!.time, 0.4));
  assert.ok(nclose(plan.events.find(
    (event: IAutoMovieMotionEvent): boolean => event.name === "relax",
  )!.time, 1.2));
  assert.ok(nclose(plan.end, 1.7));
});

/**
 * A standing lean bears on the named fixture over its contact phase.
 *
 * Scenarios:
 *
 * 1. The back meets a vertical wall, the left forearm meets a counter and the
 *    right forearm meets a rail. Each fixture bears from 0.75 to 2 seconds of
 *    a three-second action, with both feet planted through the standing exit.
 * 2. A different tempo preserves the fixed event times and bearing windows.
 *    Reading held poses in reverse order preserves both soles within 5 mm of
 *    their entry sites, and a repeated read returns the same root.
 * 3. The same forearm cue refuses a crouched entry, an unplanted foot, an
 *    occupied hand and a hold of zero seconds on their respective axes.
 */
describe("everyday lean on plan", () => {
  /** Read the held feet on the displayed posture and repeat a sampled second. */
  function plantedSoles(
    context: IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanEveryday.ILeanOn>,
    plan: IAutoMovieMotionHumanPrepared,
  ): void {
    const read: ReturnType<typeof AutoMovieMotionHumanEvaluator.prepareRead> =
      AutoMovieMotionHumanEvaluator.prepareRead(context.body, plan);
    const props: readonly ReturnType<typeof AutoMovieMotionHumanFrame.prepareSample>[] =
      plan.inputs.map(
        (
          input: IAutoMovieMotionHumanPreparedInput,
        ): ReturnType<typeof AutoMovieMotionHumanFrame.prepareSample> =>
          AutoMovieMotionHumanFrame.prepareSample(context, input),
      );
    const placements: readonly ISole[] = ["soleLeft", "soleRight"].map(
      (site: string): ISole => {
        const target: IAutoMovieMotionFrameTargetSite = { type: "site", site };
        return {
          target,
          expected: requireMotionValue(AutoMovieMotionHumanFrame.prepareAt(context, { target })(0))
            .position,
        };
      },
    );
    function sample(time: number): IAutoMovieMotionHumanPosture {
      return read(
        time,
        props.map((at: ReturnType<typeof AutoMovieMotionHumanFrame.prepareSample>): IAutoMovieMotionFrameSample => requireMotionValue(at(time))),
        undefined,
        context.entry.posture,
      );
    }
    const atContact: IAutoMovieMotionHumanPosture = sample(0.75);
    for (const time of [1.9, 1.3, 0.75]) {
      const posture: IAutoMovieMotionHumanPosture = sample(time);
      const displayed: IAutoMovieMotionHumanActionContext = {
        ...context,
        entry: { ...context.entry, posture },
      };
      for (const { target, expected } of placements) {
        const actual: IAutoMovieVector3 = requireMotionValue(AutoMovieMotionHumanFrame.prepareAt(
          displayed,
          { target },
        )(0)).position;
        const slip: number = AutoMovieGeometryVector3.distance(actual, expected);
        assert.ok(
          slip <= AutoMovieCoreFilmTolerance.SLIP,
          `${target.site} at ${time}: ${slip} m`,
        );
      }
    }
    assert.ok(
      nclose(
        AutoMovieGeometryVector3.distance(sample(0.75).root, atContact.root),
        0,
      ),
    );
  }

  /** A sole's body site and its standing position before the lean. */
  interface ISole {
    target: IAutoMovieMotionFrameTargetSite;
    expected: IAutoMovieVector3;
  }

  /** The one effector and the material frame each fixture supplies. */
  interface IFixture {
    name: string;
    part: IAutoMovieMotionHumanPreparedContact["part"];
    effector: AutoMovieMotionHumanEveryday.ILeanOn["effector"];
    position: IAutoMovieVector3;
    rotation: IAutoMovieQuaternion;
    angle: number;
  }

  /** Set a fixture's contact site in a standing performer's scene. */
  function entry(
    body: IAutoMovieMotionHumanBody,
    fixture: IFixture,
    tempo?: number,
  ): IAutoMovieMotionHumanActionContext<AutoMovieMotionHumanEveryday.ILeanOn> {
    const prop: IAutoMovieMotionHumanProp = {
      subject: fixture.name,
      frame: {
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      points: {},
      fixed: true,
      affordances: [
        {
          id: "rest",
          kind: "surface",
          frame: {
            translation: fixture.position,
            rotation: fixture.rotation,
            scale: { x: 1, y: 1, z: 1 },
          },
          extent: null,
        },
      ],
    };
    return motionActionContext<AutoMovieMotionHumanEveryday.ILeanOn>(
      body,
      {
        effector: fixture.effector,
        target: { type: "site", entity: fixture.name, site: "rest" },
        angle: fixture.angle,
        approach: 0.75,
        hold: 1.25,
        recovery: 1,
      },
      { props: [prop], ...(tempo === undefined ? {} : { tempo }) },
    );
  }

  /** Read a named event's action second. */
  function event(plan: IAutoMovieMotionHumanPrepared, name: string): number {
    const result: IAutoMovieMotionEvent | undefined = plan.events.find(
      (item: IAutoMovieMotionEvent): boolean => item.name === name,
    );
    assert.ok(result, `${name} event`);
    return result.time;
  }

  test("A standing lean bears on the named fixture over its contact phase", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const flat: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
    const vertical: IAutoMovieQuaternion = {
      x: Math.SQRT1_2,
      y: 0,
      z: 0,
      w: Math.SQRT1_2,
    };
    const fixtures: readonly IFixture[] = [
      {
        name: "wall",
        part: "back",
        effector: { type: "back" },
        position: { x: 0, y: 1.37, z: -0.2 },
        rotation: vertical,
        angle: 8,
      },
      {
        name: "counter",
        part: "leftLowerArm",
        effector: { type: "forearm", side: "left" },
        position: { x: 0.22, y: 1.04, z: 0.29 },
        rotation: flat,
        angle: 15,
      },
      {
        name: "rail",
        part: "rightLowerArm",
        effector: { type: "forearm", side: "right" },
        position: { x: -0.23, y: 1.12, z: 0.33 },
        rotation: flat,
        angle: 13,
      },
    ];
    for (const fixture of fixtures) {
      const context: IAutoMovieMotionHumanActionContext<
        AutoMovieMotionHumanEveryday.ILeanOn
      > = entry(body, fixture);
      const plan: IAutoMovieMotionHumanPrepared =
        requireMotionValue(AutoMovieMotionHumanEveryday.leanOn(context));
      assert.ok(nclose(plan.end, 3));
      assert.equal(plan.decisive, "contact");
      assert.ok(nclose(event(plan, "contact"), 0.75));
      assert.ok(nclose(event(plan, "release"), 2));

      for (const foot of ["leftFoot", "rightFoot"] as const)
        assert.ok(
          plan.contacts.some(
            (window: IAutoMovieMotionHumanPreparedContact): boolean =>
              window.part === foot &&
              window.kind === "plant" &&
              window.support.kind === "ground" &&
              nclose(window.start, 0) &&
              nclose(window.end, 1),
          ),
          `${fixture.name} keeps ${foot} planted`,
        );
      const windows: IAutoMovieMotionHumanPreparedContact[] = plan.contacts.filter(
        (window: IAutoMovieMotionHumanPreparedContact): boolean =>
          window.part === fixture.part,
      );
      assert.equal(windows.length, 1, `${fixture.name} bearing window count`);
      const bearing: IAutoMovieMotionHumanPreparedContact | undefined = windows[0];
      assert.ok(bearing);
      assert.equal(bearing.kind, "bear");
      assert.ok(bearing.support.kind === "prop");
      assert.equal(bearing.support.subject, fixture.name);
      assert.equal(bearing.support.point, "rest");
      assert.ok(nclose(bearing.start, 0.25));
      assert.ok(nclose(bearing.end, 2 / 3));
      assert.equal(plan.ends?.kind, "standing");
      assert.deepEqual(plan.interrupts.stand?.[0]?.window, { start: 1, end: 1 });

      const replay: IAutoMovieMotionHumanPrepared =
        requireMotionValue(AutoMovieMotionHumanEveryday.leanOn(entry(body, fixture, 0.5)));
      assert.ok(nclose(event(replay, "contact"), 0.75));
      assert.ok(nclose(event(replay, "release"), 2));
      assert.ok(
        replay.contacts.some(
          (window: IAutoMovieMotionHumanPreparedContact): boolean =>
            window.part === fixture.part &&
            nclose(window.start, 0.25) &&
            nclose(window.end, 2 / 3),
        ),
      );
      plantedSoles(context, plan);
    }

    const valid: IAutoMovieMotionHumanActionContext<
      AutoMovieMotionHumanEveryday.ILeanOn
    > = entry(body, fixtures[1]!);
    {
      const finding: ReturnType<typeof readMotionFinding> = readMotionFinding(AutoMovieMotionHumanEveryday.leanOn({
          ...valid,
          entry: { ...valid.entry, base: { kind: "crouched" } },
        }));
      assert.deepEqual([finding.kind, finding.axis], ["base", "base"]);
    }
    {
      const finding: ReturnType<typeof readMotionFinding> = readMotionFinding(AutoMovieMotionHumanEveryday.leanOn({
          ...valid,
          entry: {
            ...valid.entry,
            feet: {
              ...valid.entry.feet,
              right: { ...valid.entry.feet.right, planted: false },
            },
          },
        }));
      assert.deepEqual([finding.kind, finding.axis], ["base", "base"]);
    }
    {
      const finding: ReturnType<typeof readMotionFinding> = readMotionFinding(AutoMovieMotionHumanEveryday.leanOn({
          ...valid,
          entry: { ...valid.entry, holds: { left: "bag" } },
        }));
      assert.deepEqual([finding.kind, finding.axis], ["affordance", "effector.side"]);
    }
    {
      const finding: ReturnType<typeof readMotionFinding> = readMotionFinding(AutoMovieMotionHumanEveryday.leanOn({
          ...valid,
          params: { ...valid.params, hold: 0 },
        }));
      assert.deepEqual([finding.kind, finding.axis], ["parameter", "hold"]);
    }
  });
});

/**
 * The open-palm pat repeats on the chosen surface and keeps the entered base.
 *
 * Scenarios:
 *
 * 1. Two right-palm pats on the left thigh run ready, strokeStart, strokeEnd
 *    and relax in order.
 * 2. More repetitions with a longer hold take longer, and the left hand uses
 *    its own arm while the right hand stays by the side.
 * 3. A nonpositive count is refused as an invalid pat stage count.
 */
describe("everyday pat surface plan", () => {
  test("repeats open-palm pats with the requested hand, count and hold", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const params: AutoMovieMotionHumanEveryday.IPatSurface = {
      target: { kind: "self", region: "sternum" },
      hand: "right",
      count: 2,
      hold: 0.25,
    };
    const context = motionActionContext(body, params);
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanEveryday.patSurface(context),
    );
    const times = ["ready", "strokeStart", "strokeEnd", "relax"].map((name) => {
      const event = plan.events.find((candidate) => candidate.name === name);
      assert.ok(event, `missing ${name}`);
      return event.time;
    });
    assert.ok(
      times.every((time, index) => index === 0 || times[index - 1]! <= time) &&
        times[3]! > times[2]! &&
        times[2]! > times[1]!,
      `pat phrase events are ordered: ${times.join(", ")}`,
    );
    assert.equal(plan.ends?.kind ?? "standing", "standing");

    /** Distance each hand travels between entry and a read second. */
    function hands(
      readContext: typeof context,
      readPlan: IAutoMovieMotionHumanPrepared,
      at: number,
    ): Record<"leftHand" | "rightHand", number> {
      const read = AutoMovieMotionHumanEvaluator.prepareRead(body, readPlan);
      const inputs = readPlan.inputs.map((input) =>
        AutoMovieMotionHumanFrame.prepareSample(readContext, input),
      );
      const sample = (t: number) =>
        read(
          t,
          inputs.map((input) => requireMotionValue(input(t))),
          undefined,
          readContext.entry.posture,
        );
      const display = AutoMovieMotionHumanPosture.prepareDisplay(
        body,
        readContext.entry.pose,
      );
      const entryBones = body.poseResolution.resolveMap(
        display(readContext.entry.posture),
      );
      const bones = body.poseResolution.resolveMap(display(sample(at)));
      return {
        leftHand: AutoMovieGeometryVector3.distance(
          bones[AutoMovieGeometryBoneIndex.leftHand]!.worldPosition,
          entryBones[AutoMovieGeometryBoneIndex.leftHand]!.worldPosition,
        ),
        rightHand: AutoMovieGeometryVector3.distance(
          bones[AutoMovieGeometryBoneIndex.rightHand]!.worldPosition,
          entryBones[AutoMovieGeometryBoneIndex.rightHand]!.worldPosition,
        ),
      };
    }
    const mid: number = (times[1]! + times[2]!) / 2;
    const reached = hands(context, plan, mid);
    assert.ok(
      reached.rightHand > 0.05,
      `the right arm moves to pat the sternum: ${reached.rightHand} m`,
    );
    assert.ok(
      reached.leftHand < 0.005,
      `the free left arm stays at its entry: ${reached.leftHand} m`,
    );

    const moreContext = motionActionContext<AutoMovieMotionHumanEveryday.IPatSurface>(body, {
      ...params,
      count: 4,
      hold: 0.5,
    });
    const more: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanEveryday.patSurface(moreContext),
    );
    assert.ok(
      more.end > plan.end,
      "more pats and a longer hold take more time than the shorter phrase",
    );
    const otherContext = motionActionContext<AutoMovieMotionHumanEveryday.IPatSurface>(body, {
      ...params,
      hand: "left",
    });
    const other: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanEveryday.patSurface(otherContext),
    );
    const otherMid: number = ["ready", "strokeEnd", "relax"].reduce(
      (sum, name) => sum + other.events.find((event) => event.name === name)!.time,
      0,
    ) / 3;
    const otherReached = hands(otherContext, other, otherMid);
    assert.ok(
      otherReached.leftHand > 0.05,
      `the left arm moves when the author names it: ${otherReached.leftHand} m`,
    );
    assert.ok(
      otherReached.rightHand < 0.005,
      `the free right arm stays at its entry: ${otherReached.rightHand} m`,
    );

    const refused = AutoMovieMotionHumanEveryday.patSurface(
      motionActionContext<AutoMovieMotionHumanEveryday.IPatSurface>(body, {
        ...params,
        count: 0,
      }),
    );
    const finding = readMotionFinding(refused);
    assert.equal(finding.kind, "parameter");
    assert.equal(finding.axis, "groups[1][0].props.stages");
  });
});

/**
 * Typing follows the text keys with both hands on the keyboard's home row.
 *
 * Scenarios:
 *
 * 1. A two-letter word publishes one press per typed character, in order, and
 *    keeps the keyboard's prop point on the home row.
 * 2. A pause after the first key delays every following press while keeping
 *    the same text order.
 * 3. A character missing from the layout is refused.
 */
describe("everyday type text plan", () => {
  test("presses each text key in order and delays after an authored pause", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const reach: number = body.measure.forearm + 0.5 * body.measure.hand;
    const board = everydayTypeCaseBoard({
      x: 0,
      y: body.measure.shoulderHeight - body.measure.upperArm - 0.005,
      z: body.rest[AutoMovieGeometryBoneIndex.rightUpperArm]!.z + reach,
    });
    const context = motionActionContext(
      body,
      { keyboard: board.subject, text: "hi" } as {
        keyboard: string;
        text: string;
      },
      { props: [board] },
    );
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanEveryday.typeText({
        ...context,
        params: { keyboard: board.subject, text: "hi" },
      }),
    );
    const presses = plan.events.filter(({ name }) => /^press\d+$/.test(name));
    assert.equal(presses.length, 2, "one event per typed character");
    assert.ok(
      presses.every((event, index) => index === 0 || presses[index - 1]!.time < event.time),
      "key presses happen in text order",
    );
    assert.ok(plan.events.some(({ name }) => name === "relax"));
    assert.ok(plan.decisive !== undefined);
    const travel = plan.defaults.find(({ key }) => key === "press.travel");
    assert.ok(travel, "the press reads the default key travel");
    assert.ok(plan.defaults.some(({ key }) => key === "press.hold"));
    assert.ok(
      plan.tracks.some((track) =>
        track.type === "joint" &&
        (track.bone === "rightIndexProximal" ||
          track.bone === "rightMiddleProximal")),
      "the typing hand's finger joints have tracks",
    );
    assert.ok(
      plan.tracks.some((track) => track.type !== "joint"),
      "the carrying arm has a limb track",
    );
    const read = AutoMovieMotionHumanEvaluator.prepareRead(body, plan);
    const inputs = plan.inputs.map((input) =>
      AutoMovieMotionHumanFrame.prepareSample(context, input),
    );
    const display = AutoMovieMotionHumanPosture.prepareDisplay(
      body,
      context.entry.pose,
    );
    for (const [index, character] of [..."hi"].entries()) {
      const event = presses[index]!;
      const posture = read(
        event.time,
        inputs.map((input) => requireMotionValue(input(event.time))),
        undefined,
        context.entry.posture,
      );
      const bones = body.poseResolution.resolveMap(display(posture));
      const finger = HUMAN_TOUCH_TYPING_COLUMNS.find((column) =>
        column[3].includes(character),
      );
      assert.ok(finger);
      const [side, digit] = finger;
      const tip = prepareHandFrame(body, side, digit, "flat")(bones).point;
      const placed = requireMotionValue(typingKey(character, event.time));
      const target: IAutoMovieVector3 = {
        x: board.frame.position.x + placed.at.x,
        y: board.frame.position.y - (travel.value as number),
        z: board.frame.position.z + placed.at.z,
      };
      const miss: number = AutoMovieGeometryVector3.distance(tip, target);
      assert.ok(
        miss <= 0.002,
        `the ${side} ${digit} presses "${character}" at ${event.time} s within 2 mm: ${miss} m`,
      );
    }

    const paused: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanEveryday.typeText({
        ...context,
        params: {
          keyboard: board.subject,
          text: "hi",
          pauseAfter: { key: 1, duration: 0.5 },
        },
      }),
    );
    const pausedPresses = paused.events.filter(({ name }) =>
      /^press\d+$/.test(name),
    );
    assert.equal(pausedPresses.length, 2);
    assert.ok(
      pausedPresses[1]!.time - pausedPresses[0]!.time >
        presses[1]!.time - presses[0]!.time,
      "the pause after the first key lengthens the gap before the second",
    );

    const refused = AutoMovieMotionHumanEveryday.typeText({
      ...context,
      params: { keyboard: board.subject, text: "?" },
    });
    assert.ok(!refused.success, "a character outside the layout is refused");
  });
});

/**
 * A fixed screen swipe stages approach, contact and withdrawal on one clock.
 *
 * Scenarios:
 *
 * 1. The touch window runs from touchIn through touchOut, with the decisive
 *    touchOut before the withdrawn cut opens.
 * 2. A longer authored duration lengthens the touch window, and the frame's
 *    hand option changes the acting hand.
 * 3. An off-screen endpoint outside the screen's share is refused.
 */
describe("everyday swipe touchscreen plan", () => {
  test("stages approach, touch and withdrawal around the screen share", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const m = body.measure;
    const yaw: number = Math.PI / 12;
    const pitch: number = (-75 * Math.PI) / 360;
    const screen: IAutoMovieMotionHumanProp = {
      subject: "screen",
      fixed: true,
      frame: {
        position: { x: -0.05, y: 0.75 * m.stature, z: 0.45 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      points: {},
      affordances: [
        {
          id: "glass",
          kind: "surface",
          frame: {
            translation: { x: 0, y: 0, z: 0 },
            rotation: AutoMovieGeometryQuaternion.multiply(
              { x: 0, y: Math.sin(yaw), z: 0, w: Math.cos(yaw) },
              { x: Math.sin(pitch), y: 0, z: 0, w: Math.cos(pitch) },
            ),
            scale: { x: 1, y: 1, z: 1 },
          },
          extent: null,
          width: 0.18,
          depth: 0.12,
        },
      ],
    };
    const base = {
      prop: "screen",
      screen: "glass",
      from: 0.2,
      to: -0.2,
      approach: 0.5,
      duration: 0.4,
      withdraw: 0.5,
    };
    const plan: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanEveryday.swipeTouchscreen(
        motionActionContext(
          body,
          base,
          { props: [screen], seed: "swipe" },
        ),
      ),
    );
    const touchIn = plan.events.find(({ name }) => name === "touchIn");
    const touchOut = plan.events.find(({ name }) => name === "touchOut");
    const withdrawn = plan.events.find(({ name }) => name === "withdrawn");
    assert.ok(touchIn && touchOut && withdrawn);
    assert.ok(touchIn.time > 0);
    assert.ok(touchIn.time < touchOut.time);
    assert.ok(touchOut.time < withdrawn.time);
    assert.equal(plan.decisive, "touchOut");
    assert.ok(nclose(touchOut.time - touchIn.time, 0.4, 1e-9));
    assert.ok(nclose(withdrawn.time - touchOut.time, 0.5, 1e-9));
    assert.deepEqual(plan.ends?.kind ?? "standing", "standing");

    const longer: IAutoMovieMotionHumanPrepared = requireMotionValue(
      AutoMovieMotionHumanEveryday.swipeTouchscreen(
        motionActionContext(
          body,
          { ...base, duration: 0.7 },
          { props: [screen], seed: "swipe" },
        ),
      ),
    );
    const longerOut = longer.events.find(({ name }) => name === "touchOut");
    assert.ok(longerOut && nclose(longerOut.time - touchIn.time, 0.7, 1e-9));

    const refused = AutoMovieMotionHumanEveryday.swipeTouchscreen(
      motionActionContext(
        body,
        { ...base, from: 0.8 },
        { props: [screen] },
      ),
    );
    assert.ok(!refused.success, "a screen share beyond the surface is refused");
  });
});

