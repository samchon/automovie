import {
  AutoMovieEngineAir,
  AutoMovieEnginePhysicalProjectile,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieProjectile,
  IAutoMovieProjectileFirstContact,
  IAutoMovieProjectileState,
  IAutoMovieResolveContactEvents,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ISurface as IHumanPropSweepCollidersSurface } from "./ISurface";
import type { Surface as HumanPropSweepCollidersSurface } from "./Surface";

/**
 * The departure of one contact.
 */
export function departed(
  projectile: IAutoMovieProjectile,
  options: IAutoMovieProjectileFirstContact.IOptions,
  contact: IAutoMovieResolveContactEvents.IInitialContact,
  surface: HumanPropSweepCollidersSurface,
): IAutoMovieResolveContactEvents.IDeparture | undefined {
  const state: IAutoMovieProjectileState = AutoMovieEngineAir.prepareProjectile(
    projectile,
  )(contact.start);
  const end: IAutoMovieVector3 =
    options.tail === undefined || state.rotation === undefined
      ? state.position
      : AutoMovieEngineVector3.add(
          state.position,
          AutoMovieEngineQuaternion.rotateVector(state.rotation, options.tail),
        );
  const face: IHumanPropSweepCollidersSurface = surface(
    state.position,
    end,
    contact.start,
  );
  if (
    AutoMovieEngineVector3.dot(
      AutoMovieEngineVector3.subtract(state.velocity, face.velocity),
      face.normal,
    ) <= 0
  )
    return undefined;
  const t: number =
    contact.start +
    AutoMovieEnginePhysicalProjectile.prepareContactStep(
      projectile,
      options,
    )({ start: contact.start, end: contact.end });
  if (t <= contact.start || t > contact.end) return undefined;
  const gap: number = contact.at(t);
  return gap > 0 && gap < Infinity ? { kind: "clearance", time: t } : undefined;
}
