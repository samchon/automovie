import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { nclose } from "@automovie/config";
import {
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreVector3,
} from "@automovie/core";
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
} from "../../../index";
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
  assert.ok(!ordinary.success && ordinary.errors[0]!.axis === "yaw");
  const glance: IAutoMovieMotionHumanPrepared = requireMotionValue(
    AutoMovieMotionHumanEveryday.overShoulderGlance(context),
  );
  assert.ok(glance.events.some((event: IAutoMovieMotionEvent): boolean => event.name === "settled"));
  const behind: ReturnType<typeof AutoMovieMotionHumanEveryday.overShoulderGlance> =
    AutoMovieMotionHumanEveryday.overShoulderGlance({
      ...context,
      params: { target: { kind: "point", frame: "world", at: { x: 0, y: 1.6, z: -2 } } },
    });
  assert.ok(!behind.success && behind.errors[0]!.axis === "yaw");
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
        const slip: number = AutoMovieCoreVector3.distance(actual, expected);
        assert.ok(
          slip <= AutoMovieCoreFilmTolerance.SLIP,
          `${target.site} at ${time}: ${slip} m`,
        );
      }
    }
    assert.ok(
      nclose(
        AutoMovieCoreVector3.distance(sample(0.75).root, atContact.root),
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

