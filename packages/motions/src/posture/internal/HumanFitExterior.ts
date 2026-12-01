import {
  AutoMovieEnginePhysics,
  type AutoMovieEnginePhysicsGjkTypes,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanQuadraticProgram,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapePairContact,
  IAutoMovieRigidTransform, IAutoMoviePhysicalShapeBounds,
} from "@automovie/interface";

import { humanJacobianVelocity } from "./HumanJacobian";
import type { IHumanBodyFitRowsStep } from "./IHumanBodyFitRowsStep";
import { HUMAN_BODY_FIT_REQUIRED_TOLERANCE } from "./HUMAN_BODY_FIT_REQUIRED_TOLERANCE";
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
      const selected: Map<number, IHeldMember> | undefined = held?.bones.get(
        segment.bone,
      );
      const margin: number | undefined =
        clearance?.bones.has(segment.bone) === true
          ? clearance.distance
          : undefined;
      for (const [i, shape] of segment.shapes.entries()) {
        if (selected !== undefined)
          for (const { groups, obstacle } of selected.values()) {
            const pair: IHumanFitExteriorPair = measurePair(segment, shape, s, i, obstacle);
            for (const group of groups) {
              const previous: IHumanFitExteriorPair | undefined = nearest![group];
              if (
                previous === undefined ||
                pair.contact.distance < previous.contact.distance
              )
                nearest![group] = pair;
            }
            if (pair.contact.distance < influence) result.push(pair);
          }
        const bounds: IAutoMoviePhysicalShapeBounds.IResult = AutoMovieEnginePhysics.physicalShapeBounds(segment.pose, shape);
        let solid: AutoMovieEnginePhysicsGjkTypes.ISolid | undefined;
        for (const obstacle of scene) {
          const { min, max }: IObstacle["bounds"] = obstacle.bounds;
          if (min.x - bounds.max.x >= influence) break;
          if (
            selected?.has(obstacle.index) === true ||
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
 * The physical miss of the same target used by the pair's model row.
 */
export function humanFitExteriorMiss(pair: IHumanFitExteriorPair): number {
  const delta: number = goal(pair) - pair.contact.distance;
  return pair.held === true ? Math.abs(delta) : Math.max(0, delta);
}

/*
 * Keep an ordinary pair clear or aim at the midpoint of a selected contact's
 * numerical interval. The moving witness contributes minus its velocity
 * along the measured normal from body to the fixed obstacle.
 * Parameter step: The current geometric Jacobian and the step's units.
 * Parameter pair: The actual gap and witnesses already read at this iterate.
 * Parameter mm: Millimetres per metre, the quadratic program's row unit.
 * Returns: The linearized signed gap row in millimetres.
 */
export function humanFitExteriorRow(
  step: Pick<IHumanBodyFitRowsStep, ExteriorStep>,
  pair: IHumanFitExteriorPair,
  mm: number,
): IAutoMovieMotionHumanQuadraticProgram.IRow {
  const { distance, normal, pointA }: IAutoMoviePhysicalShapePairContact =
    pair.contact;
  const target: number = goal(pair);
  const lower: number = (target === 0 ? -distance : target - distance) * mm;
  return {
    key: pair.key,
    index: step.index,
    coef: step.motions.map(
      (motion: IAutoMovieMotionHumanJacobian.IMotion, i: number): number =>
        -AutoMovieEngineVector3.dot(
          humanJacobianVelocity(motion, pair.bone, pointA),
          normal,
        ) *
        step.units[i]! *
        mm,
    ),
    l: lower,
    u: pair.held === true ? lower : Infinity,
    weight: step.price,
  };
}

/*
 * The midpoint of the accepted nonpenetrating contact interval, metres.
 */
const HELD_GOAL: number = HUMAN_BODY_FIT_REQUIRED_TOLERANCE / 2;

/*
 * The local model and merit share this same signed separation target.
 */
function goal(pair: IHumanFitExteriorPair): number {
  return pair.held === true ? HELD_GOAL : (pair.clearance ?? 0);
}

/*
 * Resolve each named part to its actual shapes independently of AABB order.
 */
function bindContacts(
  scene: readonly IObstacle[],
  contacts: readonly IAutoMovieMotionHumanBodyFitTypes.IExteriorContact[],
): IHeld {
  const groups: IHeld["groups"] = [];
  const bones: IHeld["bones"] = new Map();
  for (const declared of contacts) {
    const names: Set<AutoMovieHumanoidBone> = new Set(
      typeof declared.bone === "string" ? [declared.bone] : declared.bone,
    );
    if (
      groups.some(
        (other: IHeldGroup): boolean =>
          other.subject === declared.subject &&
          other.part === declared.part &&
          other.bones.size === names.size &&
          [...names].every((bone) => other.bones.has(bone)),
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
      let selected: Map<number, IHeldMember> | undefined = bones.get(bone);
      if (selected === undefined) {
        selected = new Map();
        bones.set(bone, selected);
      }
      for (const obstacle of matching) {
        const member: IHeldMember | undefined = selected.get(obstacle.index);
        if (member === undefined)
          selected.set(obstacle.index, { groups: [group], obstacle });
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
 * The parts of a fit step that write a row from a measured gap.
 */
type ExteriorStep = "motions" | "units" | "index" | "price";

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
  bones: ReadonlySet<AutoMovieHumanoidBone>;
};

/*
 * Contact declarations indexed by the moving bone and material shape.
 */
interface IHeld {
  groups: IHeldGroup[];
  bones: Map<AutoMovieHumanoidBone, Map<number, IHeldMember>>;
}
