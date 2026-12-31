import { AutoMovieGeometryRigidTransform, AutoMovieGeometryRotationOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedRig, IAutoMovieStagedSamplePresent } from "@automovie/interface";

/** Read the vertical centre and speed from played links, even when the root is held still. */
export function readMassHeight(rig: IAutoMovieResolvedRig) {
  const masses = new Map(rig.rig.links.map(({ id, mass }) => [id, mass]));
  const parts = rig.links.flatMap(({ id }, link) => {
    const mass = masses.get(id);
    return mass && mass.mass > 0 ? [{ id, link, ...mass }] : [];
  });
  return (state: IAutoMovieStagedSamplePresent) => {
    const { frames, velocities } = state;
    if (!velocities || !parts.length) return undefined;
    let total = 0, height = 0, speed = 0;
    const links = parts.map(({ id, link, centre, mass }) => {
      const at = 7 * link, rate = 6 * link;
      const offset = AutoMovieGeometryRigidTransform.prepareDirection({
        position: { x: 0, y: 0, z: 0 },
        rotation: { x: frames[at + 3]!, y: frames[at + 4]!, z: frames[at + 5]!, w: frames[at + 6]! },
      })(centre);
      const y = frames[at + 1]! + offset.y;
      // The link origin moves, and the offset sweeps about it in world axes.
      const vy = velocities[rate + 1]! + (velocities[rate + 5]! * offset.x - velocities[rate + 3]! * offset.z) / AutoMovieGeometryRotationOperations.RAD2DEG;
      total += mass;
      height += y * mass;
      speed += vy * mass;
      return { id, mass, y, vy };
    });
    return { total, y: height / total, vy: speed / total, links };
  };
}
