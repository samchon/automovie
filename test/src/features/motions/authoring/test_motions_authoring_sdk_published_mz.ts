import { AutoMovieEngineRandom } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanIntercept,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPhasesScaled,
  IAutoMovieMotionHumanRepeatJoint,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanWeapon,
  IAutoMovieMotionTarget,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanBase,
  AutoMovieMotionHumanIntercept,
  AutoMovieMotionHumanLook,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRepeat,
  AutoMovieMotionHumanStep,
  AutoMovieMotionHumanWeapon,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { humanFixtureBody } from "../../internal/fixtures/humanFixtureBody";
import { motionActionContext } from "../../internal/motionActionContext";
import { nclose } from "../../internal/nclose";

/**
 * Pins the step, look, weapon, intercept, repeat and phase package exports.
 *
 * Scenarios:
 *
 * 1. The walk publishes its named cuts and yielded channels.
 * 2. A look at a face for the first second of a two-second window counts half.
 * 3. Each turn starts on the partner's face and the same seed replays the gaze.
 * 4. The command exports and their option contracts are available to authors.
 */
export async function test_motions_authoring_sdk_published_mz(): Promise<void> {
  TestValidator.equals(
    "walk cut actions",
    Object.keys(AutoMovieMotionHumanStep.cuts()).sort(
      (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0),
    ),
    [
      "approach",
      "gesture",
      "jump",
      "look",
      "rest",
      "run",
      "sit",
      "stand",
      "walk",
    ],
  );
  TestValidator.equals(
    "walk yields the head, hands and swinging arms",
    AutoMovieMotionHumanStep.yields(),
    ["head", "leftHand", "rightHand", "leftArm", "rightArm"],
  );

  const face: IAutoMovieMotionTarget = {
    kind: "person",
    subject: "b",
    region: "face",
  };
  const layers: IAutoMovieMotionHumanGaze.ILayer[] = [
    { target: face, start: 0 },
    {
      target: { kind: "point", at: { x: 1, y: 1.6, z: 1 }, frame: "world" },
      start: 1,
    },
  ];
  TestValidator.predicate(
    "one of two seconds is on the partner",
    nclose(
      AutoMovieMotionHumanLook.share({ layers, start: 0, end: 2 }),
      0.5,
      0,
    ),
  );

  /** Plan both turns from the same stream. */
  function glances(): IAutoMovieMotionHumanGaze.ILayer[] {
    return AutoMovieMotionHumanLook.glances({
      subject: "a",
      turns: [
        { speaker: "a", start: 0, end: 4 },
        { speaker: "b", start: 4, end: 8 },
      ],
      partner: (): string => "b",
      random: AutoMovieEngineRandom.createRandom(
        AutoMovieEngineRandom.deriveSeed("glances"),
      ),
      eyes: 1.6,
    });
  }

  const first: IAutoMovieMotionHumanGaze.ILayer[] = glances();
  TestValidator.equals(
    "both turns open with one gaze at the partner's face",
    first
      .filter(
        ({ start }: IAutoMovieMotionHumanGaze.ILayer): boolean =>
          start === 0 || start === 4,
      )
      .map(
        ({
          start,
          target,
        }: IAutoMovieMotionHumanGaze.ILayer): IAutoMovieMotionHumanGaze.ILayer => ({
          start,
          target,
        }),
      ),
    [
      { start: 0, target: face },
      { start: 4, target: face },
    ],
  );
  TestValidator.equals(
    "same seed replays every layer exactly",
    JSON.stringify(glances()),
    JSON.stringify(first),
  );

  for (const command of [
    AutoMovieMotionHumanStep.over,
    AutoMovieMotionHumanStep.measureOver,
    AutoMovieMotionHumanStep.cross,
    AutoMovieMotionHumanStep.follow,
    AutoMovieMotionHumanStep.lunge,
    AutoMovieMotionHumanStep.chest,
    AutoMovieMotionHumanWeapon.block,
    AutoMovieMotionHumanWeapon.evade,
    AutoMovieMotionHumanIntercept.solve,
    AutoMovieMotionHumanRepeat.of,
    AutoMovieMotionHumanPhases.of,
  ])
    TestValidator.equals("package command", typeof command, "function");

  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const scaled: IAutoMovieMotionHumanPhasesScaled = {
    type: "scaled",
    duration: 0.6,
    by: "hipHeight",
    reference: 0.92,
  };
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    {
      approach: scaled,
      release: 0,
    },
  );
  TestValidator.predicate(
    "the approach scales with the square root of relative hip height",
    nclose(
      phases.time("contact"),
      0.6 * Math.sqrt(body.measure.hipHeight / 0.92),
      1e-9,
    ),
  );

  const orbit: IAutoMovieMotionHumanRepeatJoint = {
    type: "joint",
    angles: { neck: [20, 0, 0] },
    orbit: { neck: [0, 15, 0] },
  };
  const solve: Pick<IAutoMovieMotionHumanIntercept.ISolve, "beneath"> = {
    beneath: AutoMovieMotionHumanBase.entered(context, { phases }),
  };
  const check: IAutoMovieMotionHumanWeapon.IBlock["kind"] = "check";
  const roll: IAutoMovieMotionHumanWeapon.IEvade["kind"] = "roll";
  const measured: IAutoMovieMotionHumanStep.IOverMeasure = {
    lead: 0.82,
    trail: 0.77,
  };
  TestValidator.equals("repeat orbit angles", orbit.orbit?.neck, [0, 15, 0]);
  TestValidator.predicate(
    "a prepared base can carry an intercept",
    solve.beneath!.tracks.length > 0,
  );
  TestValidator.equals(
    "defence kinds and swing measures",
    [check, roll, measured.lead, measured.trail],
    ["check", "roll", 0.82, 0.77],
  );
}
