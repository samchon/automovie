import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionPropLaunch,
  IAutoMoviePhysicalShapeSphere,
} from "@automovie/interface";

/**
 * A compound prop may have a spherical grasp without flying as a ball. The
 * round power grip must describe the one sphere exactly, as on the flesh of
 * an apple with a stalk. Its other colliders stay with the prop throughout.
 */
export function humanPropGripSphere(
  prop: IAutoMovieMotionHumanProp,
  grip: IAutoMovieAffordance | undefined = prop.affordances?.find(
    (site: IAutoMovieAffordance): boolean => site.id === "grip",
  ),
): IAutoMovieMotionPropLaunch.ISphere | undefined {
  if (
    prop.fixed === true ||
    prop.worn !== undefined ||
    prop.motion !== undefined ||
    prop.body?.drag !== undefined ||
    prop.soft !== undefined ||
    prop.shapes === undefined ||
    prop.shapes.length < 2 ||
    grip?.kind !== "handle" ||
    grip.symmetry !== "round" ||
    grip.grip !== "power"
  ) return undefined;
  let sphere: IAutoMoviePhysicalShapeSphere | undefined;
  for (const shape of prop.shapes) {
    if (shape.kind !== "sphere") continue;
    if (sphere !== undefined) return undefined;
    sphere = shape;
  }
  if (
    sphere === undefined ||
    !(sphere.radius > 0) ||
    !Number.isFinite(sphere.radius) ||
    grip.aperture !== 2 * sphere.radius
  ) return undefined;
  const { position } = sphere.transform;
  const { translation } = grip.frame;
  return position.x === translation.x &&
    position.y === translation.y &&
    position.z === translation.z
    ? { centre: position, radius: sphere.radius }
    : undefined;
}
