import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareStrikingChosenRoll } from "../../striking-held/prepareStrikingChosenRoll";
import { prepareStrikingHeldHand } from "../../striking-held/prepareStrikingHeldHand";
import type { IHumanFirearmReadyProps } from "./IHumanFirearmReadyProps";
import type { IHumanFirearmReadyReady } from "./IHumanFirearmReadyReady";
import { HUMAN_FIREARM_READY_READY } from "./HUMAN_FIREARM_READY_READY";
import { HUMAN_FIREARM_READY_ROLLS } from "./HUMAN_FIREARM_READY_ROLLS";

/**
 * The hand frame of a ready position.
 * Parameter context: The action's context.
 * Parameter props: The weapon, the arm, the chest, the shoulder, the line and the
 * carriage.
 * Returns: The chosen hand frame.
 */
export function humanFirearmReadyPose(
  context: Pick<IAutoMovieMotionHumanActionContext, "body">,
  props: IHumanFirearmReadyProps,
): IAutoMovieMotionHumanStrikingHeld.IHandFrame {
  const { tool, arm, chest, line, low, posture } = props;
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const region: IHumanFirearmReadyReady = low ? HUMAN_FIREARM_READY_READY.lowReady : HUMAN_FIREARM_READY_READY.highReady;
  const sights: IAutoMovieVector3 = low
    ? line
    : AutoMovieEngineVector3.scale(line, -1);
  function frame(
    values: readonly number[],
  ): IAutoMovieMotionHumanStrikingHeld.IHandFrame {
    const [elevation, roll, ahead, rise] = values as readonly [
      number,
      number,
      number,
      number,
    ];
    // The bore along the level line raised by the elevation.
    const e: number = (elevation * Math.PI) / 180;
    const bore: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(line, Math.cos(e)),
      AutoMovieEngineVector3.scale(up, Math.sin(e)),
    );
    return prepareStrikingHeldHand(
      tool,
      tool.length,
      bore,
      roll === 0
        ? sights
        : AutoMovieEngineQuaternion.rotateVector(
            AutoMovieEngineQuaternion.prepareAxisAngle(
              AutoMovieEngineVector3.normalize(bore),
            )(roll),
            sights,
          ),
    )(
      AutoMovieEngineVector3.add(
        chest,
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(line, ahead * arm),
          AutoMovieEngineVector3.scale(up, rise * arm),
        ),
      ),
    );
  }
  const nominal: number[] = [
    region.elevation[2],
    0,
    region.ahead[2],
    region.rise[2],
  ];
  return prepareStrikingChosenRoll(context, tool, tool.length)({
    frame,
    tried: [
      nominal,
      ...HUMAN_FIREARM_READY_ROLLS.map((roll: number): number[] => [
        nominal[0]!,
        roll,
        nominal[2]!,
        nominal[3]!,
      ]),
    ],
    freedoms: [
      {
        kind: "bounded",
        step: 5,
        least: region.elevation[0],
        greatest: region.elevation[1],
      },
      {
        kind: "bounded",
        step: 15,
        least: -region.roll,
        greatest: region.roll,
      },
      {
        kind: "bounded",
        step: 0.05,
        least: region.ahead[0],
        greatest: region.ahead[1],
      },
      {
        kind: "bounded",
        step: 0.05,
        least: region.rise[0],
        greatest: region.rise[1] ?? (props.shoulder.y - chest.y) / arm,
      },
    ],
    posture,
  });
}
