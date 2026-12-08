import type {
  IAutoMovieProjectile,
  IAutoMovieProjectileFirstContact,
  IAutoMovieResolveContactEvents,
} from "@automovie/interface";

import type { Surface as HumanPropSweepCollidersSurface } from "./Surface";
import { departed as humanPropSweepCollidersDeparted } from "./departed";

/**
 * A contact at the sweep's start that the flight leaves, classified by the
 * surface's own motion: the flight's velocity relative to the surface's at
 * its nearest point points out along the normal (a separating contact, Baraff
 * 1989), and the pair's gap reads positive at the scan's next grid second,
 * where the pair is clear. Undefined for a colliding or resting contact, or
 * one still closed a step on, which stays a contact.
 */
export function prepareSeparating(
  surface: HumanPropSweepCollidersSurface,
): (
  projectile: IAutoMovieProjectile,
  options: IAutoMovieProjectileFirstContact.IOptions,
  contact: IAutoMovieResolveContactEvents.IInitialContact,
) => IAutoMovieResolveContactEvents.IDeparture | undefined {
  return (
    projectile: IAutoMovieProjectile,
    options: IAutoMovieProjectileFirstContact.IOptions,
    contact: IAutoMovieResolveContactEvents.IInitialContact,
  ): IAutoMovieResolveContactEvents.IDeparture | undefined =>
    humanPropSweepCollidersDeparted(projectile, options, contact, surface);
}
