import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPerformanceHold,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieResolvedBone,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { HumanPerformanceObject } from "./HumanPerformanceObject";
import { HumanPerformanceRead } from "./HumanPerformanceRead";
import { refuseHumanMissing } from "./refuseHumanMissing";
import type { IHumanHoldCarrier } from "./IHumanHoldCarrier";

import { findHumanProp } from "./findHumanProp";

/*
 * The carrier of one span: a worn span rides its bone, a mounted one the other
 * prop's socket, a held one its hand's grip socket as the performance displays
 * it. The span fixes the bone, the socket's prop and, for a prop that never
 * articulates, the socket itself.
 *
 * A mounted span reads its socket's prop with the read's visits handed on, so a
 * chain that returns to a prop at the same second is refused by the prop's read.
 */
export function prepareHumanHoldCarrier(
  self: IAutoMovieMotionHumanPerformanceState,
  w: IAutoMovieMotionHumanPerformanceState.IGrip,
): IHumanHoldCarrier {
  if (w.mount !== undefined) return prepareSocket(self, w.mount);
  const { subject, side, bone } = w;
  if (bone === undefined)
    return (at: number): IAutoMovieRigidTransform =>
      HumanPerformanceRead.hand(self, subject, side, at);
  const requested: readonly AutoMovieHumanoidBone[] = [bone];
  const index: number = AutoMovieEngineBoneIndex[bone];
  return (at: number): IAutoMovieRigidTransform => {
    const worn: IAutoMovieResolvedBone = HumanPerformanceRead.bones(
      self,
      subject,
      at,
      requested,
    )[index]!;
    return { position: worn.worldPosition, rotation: worn.worldRotation };
  };
}

/*
 * A prop's socket in the world at a film second: the prop's own frame and the
 * socket as the prop's articulations pose it then (a bow's nocking point drawn
 * back with its string). The performer's supplied bones stay the source of
 * every worn or held ancestor's frame, as for a direct hold.
 */
function prepareSocket(
  self: IAutoMovieMotionHumanPerformanceState,
  mount: IAutoMovieMotionHumanPerformanceState.IGripMount,
): IHumanHoldCarrier {
  const state: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
    findHumanProp(self, mount.prop);
  if (state === undefined)
    throw refuseHumanMissing("prop", mount.prop, [
      ...self.props.map(({ prop }): string => prop.subject),
    ]);
  const onto: IAutoMovieMotionHumanProp = state.prop;
  function socket(
    affordances: readonly IAutoMovieAffordance[],
  ): IAutoMovieAffordance | undefined {
    return affordances.find(
      (a: IAutoMovieAffordance): boolean => a.id === mount.point,
    );
  }
  const still: IAutoMovieAffordance | undefined =
    onto.articulate === undefined ? socket(onto.affordances ?? []) : undefined;
  return (
    at: number,
    own: IAutoMovieMotionHumanPerformanceHold.IPropOwn | undefined,
    path: readonly IAutoMovieMotionHumanPerformanceState.IMountVisit[],
  ): IAutoMovieRigidTransform => {
    // A receiver that publishes its contacts' displayed frames carries the
    // socket where it displays it, as a put-down onto it aimed.
    const placed: IAutoMovieMotionHumanProp.IPlacedPoint | undefined =
      onto.point?.(
        mount.point,
        at,
        HumanPerformanceObject.state(self, onto, at),
      );
    if (placed?.rotation !== undefined)
      return { position: placed.point, rotation: placed.rotation };
    const frame: IAutoMovieRigidTransform = state.frame(at, own, path);
    const posed: readonly IAutoMovieAffordance[] =
      onto.articulate === undefined
        ? (onto.affordances ?? [])
        : HumanPerformanceObject.pose(self, onto, at).affordances;
    const found: IAutoMovieAffordance | undefined = still ?? socket(posed);
    if (found === undefined)
      throw refuseHumanMissing(
        "prop",
        `${mount.prop}.${mount.point}`,
        posed.map((a: IAutoMovieAffordance): string => a.id),
        "point",
      );
    return {
      position: AutoMovieEngineVector3.add(
        frame.position,
        AutoMovieEngineQuaternion.rotateVector(
          frame.rotation,
          found.frame.translation,
        ),
      ),
      rotation: AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(
          frame.rotation,
          found.frame.rotation,
        ),
      ),
    };
  };
}
