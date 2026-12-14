import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { STRIKING_ROLL_LIMITS } from "../../striking-held/STRIKING_ROLL_LIMITS";
import { prepareStrikingChosenRoll } from "../../striking-held/prepareStrikingChosenRoll";
import { prepareStrikingHeldHand } from "../../striking-held/prepareStrikingHeldHand";
import { prepareStrikingReachMiss } from "../../striking-held/prepareStrikingReachMiss";
import { prepareStrikingRollHand } from "../../striking-held/prepareStrikingRollHand";
import { prepareStrikingRollStrain } from "../../striking-held/prepareStrikingRollStrain";
import { prepareStrikingWristReach } from "../../striking-held/prepareStrikingWristReach";
import { HUMAN_SWORD_LANDING_LEANS } from "./HUMAN_SWORD_LANDING_LEANS";
import { HUMAN_SWORD_LANDING_LEAN_STEP } from "./HUMAN_SWORD_LANDING_LEAN_STEP";
import { HUMAN_SWORD_LANDING_ROLL_STEP } from "./HUMAN_SWORD_LANDING_ROLL_STEP";
import { HUMAN_SWORD_LANDING_TILT_STEP } from "./HUMAN_SWORD_LANDING_TILT_STEP";
import { HUMAN_SWORD_LANDING_TURNS } from "./HUMAN_SWORD_LANDING_TURNS";
import { HUMAN_SWORD_LANDING_TURN_STEP } from "./HUMAN_SWORD_LANDING_TURN_STEP";
import type { IHumanSwordLandingProps } from "./IHumanSwordLandingProps";

/**
 * The hand frame of a cut's contact.
 * Parameter context: The action's context.
 * Parameter props: The blade, the landing part, the target, the line, the travel
 * and the body.
 * Returns: The chosen hand frame.
 */
export function humanSwordLandingFrame(
  context: Pick<IAutoMovieMotionHumanActionContext, "body">,
  props: IHumanSwordLandingProps,
): IAutoMovieMotionHumanStrikingHeld.IHandFrame {
  const { tool, back, target, reach, travel, posture }: IHumanSwordLandingProps = props;
  const toward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(target, reach),
  );
  const turning: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(travel);
  const strain: ReturnType<typeof prepareStrikingRollStrain> =
    prepareStrikingRollStrain(context, tool);
  const choose: ReturnType<typeof prepareStrikingChosenRoll> =
    prepareStrikingChosenRoll(context, tool, back);
  const wrist: ReturnType<typeof prepareStrikingWristReach> =
    prepareStrikingWristReach(context, tool);
  const miss: ReturnType<typeof prepareStrikingReachMiss> =
    prepareStrikingReachMiss(context, tool, back);
  const coneCos: number = Math.cos((props.cone * Math.PI) / 180) - 1e-6;
  const admits = (
    frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame,
    bound: number = STRIKING_ROLL_LIMITS.MISS,
  ): boolean => {
    const axis: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      frame.rotation,
      tool.axis,
    );
    if (AutoMovieEngineVector3.dot(axis, toward) < coneCos) return false;
    const distance = wrist(frame, posture);
    return (
      distance.distance <= distance.limit &&
      miss(frame, posture) <= bound
    );
  };
  const leaning = (
    lean: number,
    turn: number,
  ): IAutoMovieMotionHumanStrikingHeld.IHandFrame =>
    prepareStrikingHeldHand(
      tool,
      back,
      AutoMovieEngineQuaternion.rotateVector(
        turning(turn),
        AutoMovieEngineVector3.subtract(
          toward,
          AutoMovieEngineVector3.scale(travel, lean),
        ),
      ),
      travel,
    )(target);
  // The line leaned further, `tilt` degrees inside `cone`
  // toward `around`, and an edgeless tool rolled `roll` degrees about it.
  function free(
    values: readonly number[],
  ): IAutoMovieMotionHumanStrikingHeld.IHandFrame {
    const [lean, turn, roll, tilt, around] = values as readonly [
      number,
      number,
      number,
      number,
      number,
    ];
    const frame: IAutoMovieMotionHumanStrikingHeld.IHandFrame = leaning(
      lean,
      turn,
    );
    if (roll === 0 && tilt === 0) return frame;
    const run: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      frame.rotation,
      tool.axis,
    );
    const aside: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.cross(run, travel),
    );
    const leant: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.prepareAxisAngle(run)(around),
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.prepareAxisAngle(aside)(tilt),
        run,
      ),
    );
    return prepareStrikingHeldHand(
      tool,
      back,
      leant,
      AutoMovieEngineQuaternion.rotateVector(
        AutoMovieEngineQuaternion.prepareAxisAngle(leant)(roll),
        travel,
      ),
    )(target);
  }
  const straightTried: number[][] = [
    ...HUMAN_SWORD_LANDING_LEANS.map((lean: number): number[] => [
      lean,
      0,
      0,
      0,
      0,
    ]),
    [0, 0, 0, 0, 0],
  ];
  // Tier 1 fast path: try straight-line leans (zero turn/tilt/roll) first.
  const straight: IAutoMovieMotionHumanStrikingHeld.IHandFrame = choose({
    frame: free,
    tried: straightTried,
    freedoms: [
      {
        kind: "bounded",
        step: HUMAN_SWORD_LANDING_LEAN_STEP,
        least: 0,
        greatest: 1,
      },
      { kind: "bounded", step: 0, least: 0, greatest: 0 },
      { kind: "bounded", step: 0, least: 0, greatest: 0 },
      { kind: "bounded", step: 0, least: 0, greatest: 0 },
      { kind: "wrapped", step: 0, period: 360 },
    ],
    posture,
  });
  if (admits(straight)) return straight;
  // Tier 2: rank lean-and-turn candidates before enumerating the full cone grid.
  const turned: [number, number][] = HUMAN_SWORD_LANDING_TURNS.flatMap(
    (turn: number): [number, number][] =>
      HUMAN_SWORD_LANDING_LEANS.map((lean: number): [number, number] => [lean, turn]),
  )
    .map((values: [number, number]): [[number, number], number] => [
      values,
      strain(leaning(values[0], values[1]), posture),
    ])
    .sort(
      (
        x: [[number, number], number],
        y: [[number, number], number],
      ): number => x[1] - y[1],
    )
    .map((c: [[number, number], number]): [number, number] => c[0]);
  const turnedTried: number[][] = [
    ...straightTried,
    ...turned.map(([lean, turn]: [number, number]): number[] => [
      lean,
      turn,
      0,
      0,
      0,
    ]),
  ];
  const turnedChosen: IAutoMovieMotionHumanStrikingHeld.IHandFrame = choose({
    frame: free,
    tried: turnedTried,
    freedoms: [
      {
        kind: "bounded",
        step: HUMAN_SWORD_LANDING_LEAN_STEP,
        least: 0,
        greatest: 1,
      },
      {
        kind: "bounded",
        step: HUMAN_SWORD_LANDING_TURN_STEP,
        least: -180,
        greatest: 180,
      },
      { kind: "bounded", step: 0, least: 0, greatest: 0 },
      { kind: "bounded", step: 0, least: 0, greatest: 0 },
      { kind: "wrapped", step: 0, period: 360 },
    ],
    posture,
  });
  if (admits(turnedChosen)) return turnedChosen;
  // Tier 3: off the line — leaned inside the cone and an edgeless tool
  // rolled, the least strained first (`prepareStrikingRollStrain`), the
  // `STRIKING_ROLL_LIMITS.TRIED` best of them.
  const off: number[][] = [];
  for (const lean of HUMAN_SWORD_LANDING_LEANS)
    for (
      let tilt: number = HUMAN_SWORD_LANDING_TILT_STEP;
      tilt <= props.cone + 1e-9;
      tilt += HUMAN_SWORD_LANDING_TILT_STEP
    )
      for (let around: number = 0; around < 360; around += 45)
        for (
          let roll: number = 0;
          roll < (tool.rolls ? 360 : 1);
          roll += HUMAN_SWORD_LANDING_ROLL_STEP
        )
          off.push([lean, 0, roll, tilt, around]);
  const ranked: number[][] = off
    .map((values: number[]): [number[], number] => [
      values,
      strain(free(values), posture),
    ])
    .sort(
      (x: [number[], number], y: [number[], number]): number => x[1] - y[1],
    )
    .slice(0, STRIKING_ROLL_LIMITS.TRIED)
    .map((c: [number[], number]): number[] => c[0]);
  const chosen: IAutoMovieMotionHumanStrikingHeld.IHandFrame = choose({
    frame: free,
    tried: ranked,
    // The turn and the roll stay inside the half turn either way they are
    // tried in; the direction of the lean goes the whole way round.
    freedoms: [
      {
        kind: "bounded",
        step: HUMAN_SWORD_LANDING_LEAN_STEP,
        least: 0,
        greatest: 1,
      },
      {
        kind: "bounded",
        step: HUMAN_SWORD_LANDING_TURN_STEP,
        least: -180,
        greatest: 180,
      },
      {
        kind: "bounded",
        step: tool.rolls ? HUMAN_SWORD_LANDING_ROLL_STEP : 0,
        least: -180,
        greatest: 180,
      },
      {
        kind: "bounded",
        step: HUMAN_SWORD_LANDING_TILT_STEP,
        least: 0,
        greatest: props.cone,
      },
      { kind: "wrapped", step: 45, period: 360 },
    ],
    posture,
  });
  if (tool.rolls || admits(chosen)) return chosen;
  // When the held grip cannot orient the exact edge along `travel` within the
  // authored cone and wrist ROM, keep the landing blade line within `cone` and
  // choose the least-strained wrist-feasible roll about that axis.
  return prepareStrikingRollHand(
    context,
    tool,
    back,
    toward,
    props.cone,
  )(target, posture);
}
