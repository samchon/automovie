import {
  AutoMovieEngineBoneIndex,
  AutoMovieEnginePhysics,
  type AutoMovieEnginePhysicsGjkTypes,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMoviePhysicalShapeBounds,
} from "@automovie/interface";
import type { IHumanFitExteriorPair } from "./IHumanFitExteriorPair";
import type { IHumanFitExteriorClearance } from "./IHumanFitExteriorClearance";
import type { HumanFitExteriorReader } from "./HumanFitExteriorReader";

/*
 * Bind the scene geometry once and query candidate pairs at each pose.
 * Parameter obstacles: The fixed world scene shapes, unchanged during the fit.
 * Parameter influence: Positive distance above which a pair has no row, metres.
 * Parameter contacts: Named groups whose closest pair must remain at contact.
 * Parameter clearance: An interior search target for selected ordinary pairs.
 * Returns: A reader of current influencing pairs from the selected bones.
 */
export function humanFitExteriorPrepare(
  obstacles: readonly IAutoMovieMotionHumanColliders.IExternal[],
  influence: number,
  contacts?: readonly IAutoMovieMotionHumanBodyFitTypes.IExteriorContact[],
  clearance?: IHumanFitExteriorClearance,
): HumanFitExteriorReader {
  const scene: IObstacle[] = [];
  for (const segment of obstacles) {
    const pose: IAutoMovieRigidTransform = {
      position: { ...segment.pose.position },
      rotation: { ...segment.pose.rotation },
    };
    for (const shape of segment.shapes)
      scene.push({
        index: scene.length,
        subject: segment.subject,
        part: segment.part,
        pose,
        shape,
        bounds: AutoMovieEnginePhysics.physicalShapeBounds(pose, shape),
        solid: AutoMovieEnginePhysics.physicalShapeGjkSolid(pose, shape),
      });
  }
  scene.sort(
    (a: IObstacle, b: IObstacle): number => a.bounds.min.x - b.bounds.min.x,
  );
  const held: IHeld | undefined =
    contacts === undefined || contacts.length === 0
      ? undefined
      : bindContacts(scene, contacts);

  return (
    placed: readonly IAutoMovieMotionHumanColliders.IPlaced[],
  ): IHumanFitExteriorPair[] => {
    const result: IHumanFitExteriorPair[] = [];
    const nearest: (IHumanFitExteriorPair | undefined)[] | undefined =
      held === undefined ? undefined : new Array(held.groups.length);
    for (const [s, segment] of placed.entries()) {
      const selected: readonly IHeldMember[] | undefined =
        held?.bones[AutoMovieEngineBoneIndex[segment.bone]];
      const margin: number | undefined =
        clearance?.bones.includes(segment.bone) === true
          ? clearance.distance
          : undefined;
      for (const [i, shape] of segment.shapes.entries()) {
        if (selected !== undefined)
          for (const { groups, obstacle } of selected) {
            const pair: IHumanFitExteriorPair = measurePair(
              segment,
              shape,
              s,
              i,
              obstacle,
            );
            for (const group of groups) {
              const previous: IHumanFitExteriorPair | undefined =
                nearest![group];
              if (
                previous === undefined ||
                pair.contact.distance < previous.contact.distance
              )
                nearest![group] = pair;
            }
            if (pair.contact.distance < influence) result.push(pair);
          }
        const bounds: IAutoMoviePhysicalShapeBounds.IResult =
          AutoMovieEnginePhysics.physicalShapeBounds(segment.pose, shape);
        let solid: AutoMovieEnginePhysicsGjkTypes.ISolid | undefined;
        for (const obstacle of scene) {
          const { min, max }: IObstacle["bounds"] = obstacle.bounds;
          if (min.x - bounds.max.x >= influence) break;
          if (
            selected?.some(
              (member: IHeldMember): boolean => member.obstacle === obstacle,
            ) === true ||
            bounds.min.x - max.x >= influence ||
            min.y - bounds.max.y >= influence ||
            bounds.min.y - max.y >= influence ||
            min.z - bounds.max.z >= influence ||
            bounds.min.z - max.z >= influence
          )
            continue;

          // A positive GJK query target lets zero-radius cores find a
          // separator. An uncertified bound reaches the signed query.
          solid ??= AutoMovieEnginePhysics.physicalShapeGjkSolid(
            segment.pose,
            shape,
          );
          if (
            AutoMovieEnginePhysics.physicalShapeGjk(
              solid,
              obstacle.solid,
              influence,
            ).lower >= influence
          )
            continue;
          const pair: IHumanFitExteriorPair = measurePair(
            segment,
            shape,
            s,
            i,
            obstacle,
            margin,
          );
          if (pair.contact.distance >= influence) continue;
          result.push(pair);
        }
      }
    }
    if (held !== undefined)
      for (const [group, requested] of held.groups.entries()) {
        const pair: IHumanFitExteriorPair | undefined = nearest![group];
        if (pair === undefined)
          throw new Error(
            `Exterior contact bone ${[...requested.bones].join(", ")} has no posed collider`,
          );
        if (pair.held === true) continue;
        pair.held = true;
        if (pair.contact.distance >= influence) result.push(pair);
      }
    return result;
  };
}

/*
 * Resolve each named part to its actual shapes independently of AABB order.
 */
function bindContacts(
  scene: readonly IObstacle[],
  contacts: readonly IAutoMovieMotionHumanBodyFitTypes.IExteriorContact[],
): IHeld {
  const groups: IHeld["groups"] = [];
  const bones: IHeld["bones"] = [];
  for (const declared of contacts) {
    const names: AutoMovieHumanoidBone[] = (
      typeof declared.bone === "string" ? [declared.bone] : declared.bone
    ).filter(
      (
        value: AutoMovieHumanoidBone,
        at: number,
        list: readonly AutoMovieHumanoidBone[],
      ): boolean => list.indexOf(value) === at,
    );
    if (
      groups.some(
        (other: IHeldGroup): boolean =>
          other.subject === declared.subject &&
          other.part === declared.part &&
          other.bones.length === names.length &&
          [...names].every((bone) => other.bones.includes(bone)),
      )
    )
      continue;
    const matching: IObstacle[] = scene.filter(
      (obstacle: IObstacle): boolean =>
        obstacle.subject === declared.subject &&
        obstacle.part === declared.part,
    );
    if (matching.length === 0)
      throw new Error(
        `Exterior contact part ${declared.subject}.${declared.part} has no collider`,
      );
    const group: number = groups.length;
    groups.push({
      subject: declared.subject,
      part: declared.part,
      bones: names,
    });
    for (const bone of names) {
      const selected: IHeldMember[] =
        bones[AutoMovieEngineBoneIndex[bone]] ?? [];
      bones[AutoMovieEngineBoneIndex[bone]] = selected;
      for (const obstacle of matching) {
        const member: IHeldMember | undefined = selected.find(
          (known: IHeldMember): boolean => known.obstacle === obstacle,
        );
        if (member === undefined) selected.push({ groups: [group], obstacle });
        else member.groups.push(group);
      }
    }
  }
  return { groups, bones };
}

/*
 * Read one exact signed witness for both ordinary and designated pairs.
 */
function measurePair(
  segment: IAutoMovieMotionHumanColliders.IPlaced,
  shape: IAutoMoviePhysicalShape,
  s: number,
  i: number,
  obstacle: IObstacle,
  clearance?: number,
): IHumanFitExteriorPair {
  return {
    key: `exterior:${s}:${i}:${obstacle.index}`,
    bone: segment.bone,
    subject: obstacle.subject,
    part: obstacle.part,
    ...(clearance === undefined ? {} : { clearance }),
    contact: AutoMovieEnginePhysics.shapePairContact(
      segment.pose,
      shape,
      obstacle.pose,
      obstacle.shape,
    ),
  };
}

/*
 * A fixed scene shape and the geometry shared by the fit's trial poses.
 */
interface IObstacle {
  /*
   * Stable ordinal of the shape in the supplied scene.
   */
  index: number;

  /*
   * The owning subject in the scene.
   */
  subject: string;

  /*
   * The material part of that subject.
   */
  part: string;

  /*
   * The world frame and its shape.
   */
  pose: IAutoMovieRigidTransform;

  /*
   * The actual physical shape in that frame.
   */
  shape: IAutoMoviePhysicalShape;

  /*
   * World axis bounds for conservative influence filtering.
   */
  bounds: IAutoMoviePhysicalShapeBounds.IResult;

  /*
   * The fixed world core and radius used for GJK.
   */
  solid: AutoMovieEnginePhysicsGjkTypes.ISolid;
}

/*
 * A designated collider and the groups whose minima it can supply.
 */
interface IHeldMember {
  groups: number[];
  obstacle: IObstacle;
}

/*
 * One prepared group, irrespective of the order the caller named its bones.
 */
type IHeldGroup = Pick<
  IAutoMovieMotionHumanBodyFitTypes.IExteriorContact,
  "subject" | "part"
> & {
  /*
   * Each of the distinct bones allowed to carry the contact.
   */
  bones: readonly AutoMovieHumanoidBone[];
};

/*
 * Contact declarations by the moving bone, each bone's one a material shape.
 */
interface IHeld {
  groups: IHeldGroup[];
  bones: (IHeldMember[] | undefined)[];
}
