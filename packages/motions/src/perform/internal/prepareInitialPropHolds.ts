import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieGripKind,
  AutoMovieHumanSide,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGrasp,
  IAutoMovieMotionHumanGrip,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanProp,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanGraspTarget } from "../../internal/grasp-target/HumanGraspTarget";
import { prepareCloseHumanGrip } from "../../compose/internal/prepareCloseHumanGrip";
import { prepareHumanGraspHand } from "../../compose/internal/prepareHumanGraspHand";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanHand } from "../../posture/internal/HumanHand";

/*
 * The props a performer holds from the film's start
 * (`IAutoMovieMotionHumanProp.held`), each resolved once through the grasp of
 * its affordance (`HumanGrasp`, the grasp `AutoMovieMotionHumanGrip.at`
 * resolves): the wrist the grasp lays on the affordance, with the prop at its
 * own frame's origin, gives the prop's frame in the hand's grip frame (the
 * grip socket's point with the hand's rotation, the frame a held prop rides),
 * and the digits closed on the prop's solids at that wrist (Miller and Allen
 * 2004's stopping rule, `closeHumanGrip`). Both depend only on where the prop
 * lies in the hand, so neither reads the performer's pose or the second.
 *
 * Refuses with `parameter` (axis `props.<subject>.held`) a held prop that also
 * declares `worn`, `mounted`, `motion`, `fixed: true` or `soft`, or a hand
 * that would hold two props; with `affordance` (axis
 * `props.<subject>.held.site`) an affordance the prop does not declare, and
 * (axis `props.<subject>.shapes`) a prop with no solid for the digits.
 */
export function prepareInitialPropHolds(
  body: IAutoMovieMotionHumanBody,
  performer: string,
  props: Iterable<IAutoMovieMotionHumanProp>,
): prepareInitialPropHolds.IHeld[] {
  const out: prepareInitialPropHolds.IHeld[] = [];
  let left: prepareInitialPropHolds.IHeld | undefined;
  let right: prepareInitialPropHolds.IHeld | undefined;
  for (const prop of props) {
    const held: IAutoMovieMotionHumanProp.IHeld | undefined = prop.held;
    if (held === undefined || held.subject !== performer) continue;
    const axis: string = `props.${prop.subject}.held`;
    if (
      prop.worn !== undefined ||
      prop.mounted !== undefined ||
      prop.motion !== undefined ||
      prop.fixed === true ||
      prop.soft !== undefined
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis,
        value: held,
        reason: `${prop.subject} must be rigid and have one initial placement authority`,
        fix: "use either the held hand or the conflicting prop declaration",
      });
    const taken: prepareInitialPropHolds.IHeld | undefined =
      held.side === "left" ? left : right;
    if (taken !== undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis,
        value: held.side,
        reason: `${performer}'s ${held.side} hand already holds ${taken.prop} from the film's start`,
        fix: "hold each prop in its own hand",
      });
    const affordance: IAutoMovieAffordance | undefined = prop.affordances?.find(
      (a: IAutoMovieAffordance): boolean => a.id === held.site,
    );
    if (affordance === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: `${axis}.site`,
        value: held.site,
        feasible: {
          kind: "alternatives",
          values: (prop.affordances ?? []).map(
            (a: IAutoMovieAffordance): string => a.id,
          ),
        },
        reason: `${prop.subject} declares no affordance named ${held.site}`,
        fix: "name an affordance the prop declares",
      });
    if ((prop.shapes ?? []).length === 0)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: `props.${prop.subject}.shapes`,
        value: prop.subject,
        reason: "the held prop has no solid for the digits to close on",
        fix: "give the prop its physical shapes",
      });
    // The grasp with the prop at its own frame's origin: the wrist is then
    // the hand in the prop's frame.
    const target: IAutoMovieMotionHumanGrasp.ITarget = HumanGraspTarget(
      prop,
      held.site,
    ).at(ORIGIN);
    const wrist: IAutoMovieMotionHumanHand.IWrist = prepareHumanGraspHand(
      body,
      held.side,
    )(target);
    const grip: AutoMovieGripKind = held.grip ?? target.grip;
    const closed: IAutoMovieMotionHumanGrip.ICloseResult = prepareCloseHumanGrip(
      body,
      held.side,
      grip,
    )(wrist, target.colliders);
    const socket: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      wrist.point,
      AutoMovieEngineQuaternion.rotateVector(
        wrist.rotation,
        HumanHand.prepareOffset(body, held.side, "grip")().point,
      ),
    );
    const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      wrist.rotation,
    );
    const own: prepareInitialPropHolds.IHeld = {
      prop: prop.subject,
      side: held.side,
      site: held.site,
      grip,
      axialRoll: grip === "power" && affordance.symmetry === "round",
      fingers: closed.joints,
      offset: {
        position: AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineVector3.scale(socket, -1),
        ),
        rotation: AutoMovieEngineQuaternion.normalize(inverse),
      },
    };
    if (held.side === "left") left = own;
    else right = own;
    out.push(own);
  }
  return out;
}

export namespace prepareInitialPropHolds {
  /*
   * A prop held from the film's start: the prop, the hand, the closed digits
   * and the prop's frame in the hand's grip frame.
   */
  export interface IHeld {
    prop: string;
    side: AutoMovieHumanSide;
    site: string;
    grip: AutoMovieGripKind;
    axialRoll: boolean;
    fingers: IAutoMovieMotionHumanGrip.ICloseResult["joints"];
    offset: IAutoMovieRigidTransform;
  }
}

/*
 * The prop's own frame at the world's origin.
 */
const ORIGIN: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
