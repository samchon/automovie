import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanHeld,
  IAutoMovieMotionHumanStrikingHeld,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { prepareHumanHeldPoint } from "../held-prop/prepareHumanHeldPoint";
import { preparePoseBones } from "../body-kinematics/preparePoseBones";
import { createBareStrikingTool } from "../striking-held/createBareStrikingTool";
import { readStrikingHeldFrame } from "../striking-held/readStrikingHeldFrame";
import { measureStrikingFistRadius } from "../striking-contact/measureStrikingFistRadius";
import type { IPrecisionStrokeFormsForm } from "./PrecisionStrokeForms";
import type { IPrecisionStrokeToolStrokeTool } from "./IPrecisionStrokeToolStrokeTool";
import { prepareFrame as humanHandPrepareFrame } from "../hand-placement/human-hand/prepareFrame";

/*
 * What a precision stroke strikes with, read from the implement as the hand
 * holds it: the tool in the hand's frame, its face, and the second hand's place
 * on its handle. The stroke reads it from its entry
 * (`createPrecisionSportStroke`) and the address from the stance it tries
 * (`PrecisionStrokeForms.address`), so both meet the ball with one tool.
 *
 * A held implement strikes with its named working point and face; a bare hand
 * strikes with its grip socket and the palm's normal, read in the hand bone's
 * frame at the entry pose. Except for a cue, which strikes along its own axis,
 * the tool's axis is squared to the face and the face is its edge. Two hands
 * close on a swung implement's handle, the second grip socket two fists' widths
 * from the first along the axis toward the butt; a cue, a one-handed stroke and
 * a bare hand have none.
 * Parameter body: The body.
 * Parameter side: The striking hand.
 * Parameter form: The row's form.
 * Parameter held: The implement in the striking hand's grip frame; none for a bare
 * hand.
 * Parameter entry: The pose the stroke starts from, whose hand frame a bare palm is
 * read in.
 * Returns: The tool, its face in the hand's frame and the second hand's place.
 * When the implement lacks the row's working point.
 */
export function precisionStrokeTool(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  form: IPrecisionStrokeFormsForm,
  held: IAutoMovieMotionHumanHeld.IHeld | undefined,
  entry: IAutoMoviePose,
): IPrecisionStrokeToolStrokeTool {
  const read: IAutoMovieMotionHumanStrikingHeld.ITool =
    held === undefined
      ? createBareStrikingTool(body, side)
      : readStrikingHeldFrame(held, { tip: form.point });
  const face: IAutoMovieVector3 =
    held === undefined
      ? palm(body, side, entry)
      : prepareHumanHeldPoint(held)(form.point).direction;
  const tool: IAutoMovieMotionHumanStrikingHeld.ITool =
    form.point === "tip"
      ? read
      : {
          ...read,
          axis: AutoMovieEngineVector3.normalize(
            AutoMovieEngineVector3.subtract(
              read.axis,
              AutoMovieEngineVector3.scale(
                face,
                AutoMovieEngineVector3.dot(read.axis, face),
              ),
            ),
          ),
          edge: face,
        };
  return {
    tool,
    face,
    support:
      form.point === "tip" || form.oneHand === true || held === undefined
        ? null
        : {
            handle: "axis",
            offset: {
              x: -2 * measureStrikingFistRadius(body.measure.hand),
              y: 0,
              z: 0,
            },
          },
  };
}

/*
 * The palm's normal in the hand bone's frame at the entry pose.
 */
function palm(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  entry: IAutoMoviePose,
): IAutoMovieVector3 {
  const hand: "leftHand" | "rightHand" =
    side === "left" ? "leftHand" : "rightHand";
  const bones: IAutoMovieResolvedBones = preparePoseBones(body, [hand])(entry);
  return AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.inverse(
      bones[AutoMovieEngineBoneIndex[hand]]!.worldRotation,
    ),
    humanHandPrepareFrame(body, side, "palm")(bones).normal,
  );
}

export type { IPrecisionStrokeToolStrokeTool } from "./IPrecisionStrokeToolStrokeTool";
