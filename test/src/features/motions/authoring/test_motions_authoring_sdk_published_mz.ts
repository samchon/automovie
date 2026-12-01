import { AutoMovieEngineRandom } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanIntercept,
  IAutoMovieMotionHumanPhasesScaled,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRepeatJoint,
  IAutoMovieMotionHumanStep,
  IAutoMovieMotionHumanWeaponBlockLeg,
  IAutoMovieMotionHumanWeaponEvadeUnder,
} from "@automovie/interface";
import {
  AutoMovieMotionHumanIntercept,
  AutoMovieMotionHumanLook,
  AutoMovieMotionHumanPhases,
  AutoMovieMotionHumanRepeat,
  AutoMovieMotionHumanStep,
  AutoMovieMotionHumanWeapon,
} from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

/**
 * The step, look, weapon, intercept, repeat and phase commands published for
 * template authors reach a customer through the package entry.
 *
 * Scenarios:
 *
 * 1. The walk's cut table and yielded channels read lazily, so loading the
 *    entry evaluates no walk before its module.
 * 2. `Look.share` measures the share of a window the layers spend on a person:
 *    a face look over the first second of two is half.
 * 3. `Look.glances` starts each turn on the partner's face and replays the
 *    same layers from the same seed.
 * 4. Each pending command is a function on its owner, and each new option
 *    type-checks on its owner's contract.
 */
export function test_motions_authoring_sdk_published_mz(): void {
  // 1. The walk's cuts and yields read on demand.
  TestValidator.predicate(
    "walk cuts are a table keyed by the action cut into",
    Object.keys(AutoMovieMotionHumanStep.cuts()).length > 0,
  );
  TestValidator.predicate(
    "walk yields are channels",
    Array.isArray(AutoMovieMotionHumanStep.yields()),
  );

  // 2. Half of a two-second window is on the partner's face.
  const layers: IAutoMovieMotionHumanGaze.ILayer[] = [
    { target: { kind: "person", subject: "b", region: "face" }, from: 0 },
    {
      target: { kind: "point", at: { x: 1, y: 1.6, z: 1 }, frame: "world" },
      from: 1,
    },
  ];
  TestValidator.equals(
    "face share",
    AutoMovieMotionHumanLook.share({ layers, from: 0, to: 2 }),
    0.5,
  );

  // 3. Seeded glances open on the face and replay.
  const glances = (): IAutoMovieMotionHumanGaze.ILayer[] =>
    AutoMovieMotionHumanLook.glances({
      subject: "a",
      turns: [
        { speaker: "a", from: 0, to: 4 },
        { speaker: "b", from: 4, to: 8 },
      ],
      partner: (): string => "b",
      random: AutoMovieEngineRandom.createRandom("glances"),
      eyes: 1.6,
    });
  const first: IAutoMovieMotionHumanGaze.ILayer[] = glances();
  TestValidator.equals(
    "first look is the partner's face",
    first[0]!.target.kind,
    "person",
  );
  TestValidator.equals(
    "second turn opens on the face",
    first.find(
      (layer: IAutoMovieMotionHumanGaze.ILayer): boolean => layer.from === 4,
    )?.target.kind,
    "person",
  );
  TestValidator.equals("same seed, same layers", glances(), first);

  // 4. The pending commands and options are on their owners' contracts.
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
    TestValidator.equals("command", typeof command, "function");
  const scaled: IAutoMovieMotionHumanPhasesScaled = {
    type: "scaled",
    seconds: 0.6,
    by: "hipHeight",
    reference: 0.92,
  };
  const orbit: IAutoMovieMotionHumanRepeatJoint = {
    type: "joint",
    angles: { neck: [20, 0, 0] },
    orbit: { neck: [0, 15, 0] },
  };
  const solve: Pick<IAutoMovieMotionHumanIntercept.ISolve, "beneath"> = {
    beneath: (seconds: number): IAutoMovieMotionHumanPosture => {
      throw new Error(`no posture is read at ${seconds} s`);
    },
  };
  const check: IAutoMovieMotionHumanWeaponBlockLeg["kind"] = "check";
  const roll: IAutoMovieMotionHumanWeaponEvadeUnder["kind"] = "roll";
  const measured: IAutoMovieMotionHumanStep.IOverMeasure = {
    lead: 0.82,
    trail: 0.77,
  };
  TestValidator.equals(
    "options",
    [scaled.type, orbit.type, typeof solve.beneath, check, roll],
    ["scaled", "joint", "function", "check", "roll"],
  );
  TestValidator.predicate("swing measure", measured.lead > 0);
}
