import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPerformanceHold,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { HumanPerformanceHold } from "./HumanPerformanceHold";
import { HumanPerformanceObject } from "./HumanPerformanceObject";
import { HumanPerformanceRead } from "./HumanPerformanceRead";
import { refuseHumanMissing } from "./refuseHumanMissing";
import type { IHumanHoldCarrier } from "./IHumanHoldCarrier";
import type { IHumanMountVisit } from "./IHumanMountVisit";
import { findHumanProp } from "./findHumanProp";

/*
 * The carrier reader of one prop read at a film second: a worn span rides its
 * bone, a mounted one the other prop's socket, a held one its hand's grip
 * socket as the performance displays it.
 *
 * A mounted span reads its socket's prop with this read's visit appended to
 * the socket chain, so a chain that returns to a prop at the same second is
 * refused by the hold's read (`HumanPerformanceHold.frame`).
 */
export function prepareHumanHoldCarrier(
  self: IAutoMovieMotionHumanPerformanceState,
  subject: string,
  seconds: number,
  path: readonly IHumanMountVisit[],
): IHumanHoldCarrier {
  const visited: readonly IHumanMountVisit[] = [...path, { subject, seconds }];
  return (
    w: IAutoMovieMotionHumanPerformanceState.IGrip,
    at: number,
    supplied?: IAutoMovieMotionHumanPerformanceHold.IPropOwn,
  ): IAutoMovieRigidTransform => {
    if (w.mount !== undefined)
      return socket(self, w.mount, at, supplied, visited);
    if (w.bone === undefined)
      return HumanPerformanceRead.hand(self, w.subject, w.side, at);
    const bone: IAutoMovieResolvedBone = HumanPerformanceRead.bones(
      self,
      w.subject,
      at,
      [w.bone],
    )[AutoMovieEngineBoneIndex[w.bone]]!;
    return { position: bone.worldPosition, rotation: bone.worldRotation };
  };
}

/*
 * A prop's socket in the world at a film second: the prop's own frame and the
 * socket as the prop's articulations pose it then (a bow's nocking point drawn
 * back with its string). The performer's supplied bones stay the source of
 * every worn or held ancestor's frame, as for a direct hold.
 */
function socket(
  self: IAutoMovieMotionHumanPerformanceState,
  mount: IAutoMovieMotionHumanPerformanceState.IGripMount,
  seconds: number,
  own: IAutoMovieMotionHumanPerformanceHold.IPropOwn | undefined,
  path: readonly IHumanMountVisit[],
): IAutoMovieRigidTransform {
  const onto: IAutoMovieMotionHumanProp | undefined = findHumanProp(self, mount.prop)?.prop;
  if (onto === undefined)
    throw refuseHumanMissing("prop", mount.prop, [
      ...self.props.map(({ prop }): string => prop.subject),
    ]);

  // A receiver that publishes its contacts' displayed frames carries the
  // socket where it displays it, as a put-down onto it aimed.
  const placed: IAutoMovieMotionHumanProp.IPlacedPoint | undefined =
    onto.point?.(
      mount.point,
      seconds,
      HumanPerformanceObject.state(self, onto, seconds),
    );
  if (placed?.rotation !== undefined)
    return { position: placed.point, rotation: placed.rotation };
  const frame: IAutoMovieRigidTransform = HumanPerformanceHold.frame(
    self,
    mount.prop,
    seconds,
    own,
    path,
  );
  const affordances: readonly IAutoMovieAffordance[] =
    onto.articulate === undefined
      ? (onto.affordances ?? [])
      : HumanPerformanceObject.pose(self, onto, seconds).affordances;
  const at: IAutoMovieAffordance | undefined = affordances.find(
    (a: IAutoMovieAffordance): boolean => a.id === mount.point,
  );
  if (at === undefined)
    throw refuseHumanMissing(
      "prop",
      `${mount.prop}.${mount.point}`,
      affordances.map((a: IAutoMovieAffordance): string => a.id),
      "point",
    );
  return {
    position: AutoMovieEngineVector3.add(
      frame.position,
      AutoMovieEngineQuaternion.rotateVector(
        frame.rotation,
        at.frame.translation,
      ),
    ),
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(frame.rotation, at.frame.rotation),
    ),
  };
}
