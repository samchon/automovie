import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmTarget,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanOperateInsert,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBend } from "../../../authoring/AutoMovieMotionHumanBend";
import { prepareOffset } from "../../hand-placement/human-hand/prepareOffset";
import { preparePlaceHumanHandSurface } from "../../hand-placement/preparePlaceHumanHandSurface";
import { bend as operateHandBend } from "../../object-affordances/operation/operate-hand-2/bend";
import type { IPrepareMovingPlaced } from "./IPrepareMovingPlaced";
import type { IPrepareMovingResult } from "./IPrepareMovingResult";
import { prepareDepth } from "./prepareDepth";
import { prepareGrip } from "./prepareGrip";

/*
 * Inserting a held prop along a socket's axis: a rammer down a bore, a sword
 * into its scabbard, a magazine into its well, an arrow back into a quiver, a
 * key into a lock.
 *
 * The hand holds the prop as it entered the operation (`StrikingHeld`) and the
 * goal is the prop's working point (`tip`) on the socket's axis: at the
 * socket's mouth when the stroke begins, then pushed in along the axis, the
 * inverse of the socket's outward normal, by `depth`. The prop's line is kept
 * on the axis, so the hand's place and turn follow from the prop's own line as
 * the hand holds it (`prepareStrikingRollHand`), and the elbow is placed by the bend
 * search. With `withdraw` the prop is drawn back out over the second half of
 * the stroke along the same axis: the depth at a progress `p` of the stroke is
 * `depth (1 - cos 2 pi p) / 2`, at rest at the mouth, at the bottom and at the
 * mouth again, so the reversal at the bottom has no jump in speed. Without it
 * the depth is `depth p`, and the prop is left home.
 */

/**
 * Share original fixed insertion geometry between complete arm targets and
 * the lean's actual wrist-only reach observations. Both pre-solve the fixed
 * axis roll at mouth and bottom depth plus the stroke's AutoKnots elbow hints
 * once during preparation so playback samples run in O(1) without per-frame
 * roll search or elbow sweep.
 */
export function prepareMoving(
  context: IAutoMovieMotionHumanActionContext,
  mechanism: IAutoMovieMotionHumanOperateInsert.IMechanism,
  tool: IAutoMovieMotionHumanStrikingHeld.ITool,
  socket: IAutoMovieMotionHumanOperateInsert.ITargetSocket,
): IPrepareMovingResult {
  const side: AutoMovieHumanSide = tool.side;
  const handAt: ReturnType<typeof prepareGrip> = prepareGrip(
    context,
    mechanism,
    tool,
    socket,
  );
  const grip: IAutoMovieVector3 = prepareOffset(
    context.body,
    side,
    "grip",
    "relaxed",
  )().point;
  const place: ReturnType<typeof preparePlaceHumanHandSurface> =
    preparePlaceHumanHandSurface(grip);
  const inward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    AutoMovieEngineVector3.normalize(socket.normal),
    -1,
  );
  const depthOf: ReturnType<typeof prepareDepth> = prepareDepth(mechanism);
  const peakRatio: number = mechanism.withdraw === true ? 0.5 : 1;
  const peakDepth: number = depthOf(peakRatio);
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const startHand: IAutoMovieMotionHumanStrikingHeld.IHandFrame = handAt(
    entry,
    0,
  );
  const peakHand: IAutoMovieMotionHumanStrikingHeld.IHandFrame =
    peakDepth > 1e-9 ? handAt(entry, peakRatio) : startHand;
  const turn: (u: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareSlerp(
      startHand.rotation,
      peakHand.rotation,
    );
  function placedStatic(ratio: number): IPrepareMovingPlaced {
    const d: number = depthOf(ratio);
    const u: number =
      peakDepth > 1e-9 ? Math.min(1, Math.max(0, d / peakDepth)) : 0;
    const rotation: IAutoMovieQuaternion = u === 0 ? startHand.rotation : turn(u);
    const tipAt: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      socket.point,
      AutoMovieEngineVector3.scale(inward, d),
    );
    const hand: IAutoMovieMotionHumanStrikingHeld.IHandFrame = {
      point: AutoMovieEngineVector3.subtract(
        tipAt,
        AutoMovieEngineQuaternion.rotateVector(rotation, tool.tip),
      ),
      rotation,
    };
    return {
      hand,
      wrist: place(hand.point, hand.rotation),
    };
  }
  const fittedBend: ReturnType<typeof operateHandBend> = operateHandBend(
    context,
    side,
    (ratio: number) => ({ success: true, value: placedStatic(ratio).wrist }),
  );
  const solve: AutoMovieMotionHumanBend.PresetReader | undefined =
    fittedBend.success
      ? undefined
      : AutoMovieMotionHumanBend.prepareSolve({
          body: context.body,
          side,
          fallback: "hang",
        });
  return {
    wrist: (
      _posture: IAutoMovieMotionHumanPosture,
      ratio: number,
    ): IAutoMovieMotionHumanHand.IWrist => placedStatic(ratio).wrist,
    target: (
      posture: IAutoMovieMotionHumanPosture,
      ratio: number,
    ): IAutoMovieMotionHumanArmTarget.ITarget => {
      const { hand, wrist }: IPrepareMovingPlaced = placedStatic(ratio);
      return {
        surface: "grip",
        shape: "relaxed",
        point: hand.point,
        rotation: hand.rotation,
        bend: fittedBend.success
          ? fittedBend.value(posture, ratio, wrist.point)
          : solve!({
              posture,
              point: wrist.point,
              rotation: hand.rotation,
            }).value,
      };
    },
  };
}
