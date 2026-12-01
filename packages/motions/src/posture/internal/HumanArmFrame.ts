import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanColliders,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuditTangleModel } from "../../audit/internal/AutoMovieMotionHumanAuditTangleModel";
import { humanGripChain } from "../../compose/internal/HumanGrip";
import { humanShapeFramingSphere } from "./HumanShapeFraming";
import { HumanArmGeometry } from "./HumanArmGeometry";
import { HumanArmShapes } from "./HumanArmShapes";
import { HumanArmTrajectoryTerms } from "./HumanArmTrajectoryTerms";
import { HumanColliderCorners } from "./HumanColliderCorners";
import { poseBones } from "./poseBones";
import { HumanColliderPlacement } from "./HumanColliderPlacement";
import { prepareHumanArmShapeBox } from "./HumanArmShapeBox";

/*
 * The frame of a base: what an arm is read against at one instant
 * (`HumanArmGeometry.IFrame`), built from a base: the shoulder's parent, the
 * fingertip, the shapes of the body and of another body in the arm's way, and
 * the arm's own colliders and their probes (the tangle audit's corners and bone
 * points) in the frame of the segment each rides on.
 * Parameter setup: The arm.
 * Parameter base: The pose and another body's colliders, the arms of the problem
 * left out of what they hold.
 * Parameter alone: Whether the arm is solved alone, so the other arm is in its way;
 * two arms solved together read each other through their own colliders.
 * Parameter prepared: Optional exact FK reader, shared only across arms of this
 * same base's synchronous frame construction, then released. It is not stored
 * in the frame.
 * Returns: The frame of the base, arm and solve.
 */
export function HumanArmFrame(
  setup: IAutoMovieMotionHumanArmGeometry.ISetup,
  base: HumanArmGeometry.IBase,
  alone: boolean,
  prepared?: IAutoMoviePoseResolution,
): IAutoMovieMotionHumanArmGeometry.IFrame {
  const body: IAutoMovieMotionHumanBody = setup.body;
  const bones: IAutoMovieMotionHumanArmGeometry.ISetup["bones"] = setup.bones;
  const resolved: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
    poseBones(body, base.pose, prepared);
  const side: AutoMovieHumanSide = bones.upper.startsWith("left")
    ? "left"
    : "right";
  const parents: ReadonlyMap<string, IAutoMovieResolvedBone> = resolved;
  const parentBone: string | null = HumanArmGeometry.parent(body, bones.upper);
  const parent: IAutoMovieResolvedBone | undefined =
    parentBone === null ? undefined : parents.get(parentBone);
  if (parent === undefined)
    throw new Error(`The arm's shoulder ${bones.upper} needs a posed parent.`);
  const hand: IAutoMovieResolvedBone = resolved.get(bones.hand)!;
  // The middle fingertip: the distal phalanx's end, its joint carried by
  // the phalanx's own tip offset (`humanGripChain`), the point the speed
  // bound reads. The distal joint alone stood a phalanx short of it.
  const distal: IAutoMovieResolvedBone | undefined = resolved.get(
    `${side}MiddleDistal`,
  );
  const end: IAutoMovieVector3 =
    distal === undefined
      ? hand.worldPosition
      : AutoMovieEngineVector3.add(
          distal.worldPosition,
          AutoMovieEngineQuaternion.rotateVector(
            distal.worldRotation,
            humanGripChain(body, side, "Middle").tip,
          ),
        );
  const unturn: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    hand.worldRotation,
  );
  // The fingertip the speed bound reads, in the hand's frame: on the fingers
  // of the base's `tip` pose where it gives one, so the bound reads the hand
  // the arm carries and not a change of the fingers' shape, which no arm
  // joint makes; the shown fingers' own reach still bounds the corners read.
  const tip: IAutoMovieVector3 =
    base.tip === undefined
      ? AutoMovieEngineQuaternion.rotateVector(
          unturn,
          AutoMovieEngineVector3.subtract(end, hand.worldPosition),
        )
      : carried(base.tip);
  function carried(pose: IAutoMoviePose): IAutoMovieVector3 {
    const shaped: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
      poseBones(body, pose, prepared);
    const carrier: IAutoMovieResolvedBone = shaped.get(setup.bones.hand)!;
    const last: IAutoMovieResolvedBone | undefined = shaped.get(
      `${side}MiddleDistal`,
    );
    return AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(carrier.worldRotation),
      last === undefined
        ? { x: 0, y: 0, z: 0 }
        : AutoMovieEngineVector3.subtract(
            AutoMovieEngineVector3.add(
              last.worldPosition,
              AutoMovieEngineQuaternion.rotateVector(
                last.worldRotation,
                humanGripChain(body, side, "Middle").tip,
              ),
            ),
            carrier.worldPosition,
          ),
    );
  }
  const model: IAutoMovieMotionHumanAuditTangleModel.IModel = body.tangle;

  // Frame part indices keep the audit's own parts first, then each placed
  // external segment once. External parts share no own-body reference or
  // joint exclusions, even when their bone names match the body's. One
  // segment is one part however many goals of the group name it: two arms
  // laid on one partner each read the partner's colliders, equal records
  // that would otherwise be two parts and count each contact twice.
  const others: IAutoMovieMotionHumanColliders.IPlaced[] = [];
  const parts: Map<IAutoMovieMotionHumanColliders.IPlaced, number> = new Map();
  // A key screens hulls by vertex count. Multiple records with that key can
  // have different hulls, so keep the prior candidates by external ordinal.
  const placedKeys: Map<string, number> = new Map();
  const previous: (number | undefined)[] = [];
  for (const segment of base.others) {
    if (parts.has(segment)) continue;
    const p: IAutoMovieMotionHumanColliders.IPlaced["pose"]["position"] =
      segment.pose.position;
    const q: IAutoMovieMotionHumanColliders.IPlaced["pose"]["rotation"] =
      segment.pose.rotation;
    // The segment is named by its bone, its shapes' values and its pose: two
    // readings of one segment may carry equal shape lists that are not one
    // record (a mirrored side's, reflected per reading).
    const key: string = `${segment.bone}|${shapesKey(segment.shapes)}|${p.x}|${p.y}|${p.z}|${q.x}|${q.y}|${q.z}|${q.w}`;
    const first: number | undefined = placedKeys.get(key);
    let at: number | undefined = first;
    while (at !== undefined && !sameHulls(others[at]!.shapes, segment.shapes))
      at = previous[at];
    if (at === undefined) {
      at = others.length;
      others.push(segment);
      placedKeys.set(key, at);
      if (first !== undefined) previous[at] = first;
    }
    parts.set(segment, model.parts.length + at);
  }
  const resting: ReadonlySet<number> = new Set(
    (base.rests ?? [])
      .map(
        (segment: IAutoMovieMotionHumanColliders.IPlaced): number | undefined =>
          parts.get(segment),
      )
      .filter((part: number | undefined): part is number => part !== undefined),
  );
  const own: Map<AutoMovieHumanoidBone, number> = new Map();
  model.parts.forEach(
    (
      part: IAutoMovieMotionHumanAuditTangleModel.IModel["parts"][number],
      i: number,
    ): void => {
      if (!own.has(part.bone)) own.set(part.bone, i);
    },
  );
  // The performer's own segments the hand is laid on rest with it too.
  const restsOwn: ReadonlySet<AutoMovieHumanoidBone> = new Set(
    base.restsOwn ?? [],
  );
  const restingAll: ReadonlySet<number> =
    restsOwn.size === 0
      ? resting
      : new Set([
          ...resting,
          ...model.parts.flatMap(
            (
              part: IAutoMovieMotionHumanAuditTangleModel.IModel["parts"][number],
              i: number,
            ): number[] => (restsOwn.has(part.bone) ? [i] : []),
          ),
        ]);
  const shapes: IAutoMovieMotionHumanArmGeometry.IShape[] = [];
  const placed: IAutoMovieMotionHumanColliders.IPlaced[] =
    HumanColliderPlacement(body, resolved);
  function placeShapes(segment: IAutoMovieMotionHumanColliders.IPlaced): void {
    const part: number = parts.get(segment) ?? own.get(segment.bone) ?? -1;
    for (const shape of segment.shapes)
      shapes.push(
        HumanArmShapes.bounded(
          segment.bone,
          part,
          segment.pose,
          shape,
          prepareHumanArmShapeBox(shape),
        ),
      );
  }

  // The arm's own colliders and their probes, the audit's corners, each
  // carried into the frame of the arm's segment it rides on.
  const surface: IAutoMovieVector3[] = [];
  const byOwner: Record<BuiltByOwnerEntry, IAutoMovieVector3[]> = {
    upper: [],
    lower: [],
    hand: [],
  };
  const owners: BuiltOwnersItem[] = [];
  const segments: number[] = [];
  const indices: number[] = [];
  const colliders: IAutoMovieMotionHumanArmGeometry.IFrame["colliders"] = [];
  const corners: IAutoMovieMotionHumanArmGeometry.IFrame["body"] = [];
  const other: AutoMovieHumanSide = side === "left" ? "right" : "left";
  const frames: Record<BuiltFramesEntry, IAutoMovieResolvedBone> = {
    upper: resolved.get(bones.upper)!,
    lower: resolved.get(bones.lower)!,
    hand,
  };
  const inverses: Partial<Record<InversesEntryItem, IAutoMovieQuaternion>> = {
    hand: unturn,
  };

  // One classification serves the arm's own colliders and the other segments'
  // shapes and probes. Keep every segment the tangle audit reads against the arm
  // except the other arm when it is solved too. Obstacle probes are placed once
  // the arm's own reach is known, so a segment beyond it needs none.
  const obstacles: number[] = [];
  placed.forEach(
    (segment: IAutoMovieMotionHumanColliders.IPlaced, i: number): void => {
      const group: string = AutoMovieMotionHumanAuditTangleModel.group(
        segment.bone,
      );
      const owner: BuiltOwner =
        segment.bone === bones.upper
          ? "upper"
          : segment.bone === bones.lower
            ? "lower"
            : group === bones.hand
              ? "hand"
              : null;
      if (owner === null) {
        const arm: boolean =
          segment.bone === `${other}UpperArm` ||
          segment.bone === `${other}LowerArm` ||
          group === `${other}Hand`;
        if (!alone && arm) return;
        obstacles.push(i);
        placeShapes(segment);
        return;
      }
      const by: IAutoMovieResolvedBone = frames[owner];
      const inverse: IAutoMovieQuaternion =
        inverses[owner] ?? AutoMovieEngineQuaternion.inverse(by.worldRotation);
      inverses[owner] = inverse;
      colliders.push({
        owner,
        bone: segment.bone,
        part: i,
        pose: {
          ...segment.pose,
          position: AutoMovieEngineQuaternion.rotateVector(
            inverse,
            AutoMovieEngineVector3.subtract(
              segment.pose.position,
              by.worldPosition,
            ),
          ),
          rotation: AutoMovieEngineQuaternion.multiply(
            inverse,
            segment.pose.rotation,
          ),
        },
        shapes: segment.shapes,
      });
      // Every probe the audit reads the segment by: its colliders' corners
      // and the points along its bone, which alone catch a limb crossing
      // another between their corners (`AutoMovieMotionHumanAuditTangleModel.reference`).
      const part: IAutoMovieMotionHumanAuditTangleModel.IModel["parts"][number] =
        model.parts[i]!;
      for (let corner: number = 0; corner < part.probes.length; corner++) {
        const probe: IAutoMovieVector3 = part.probes[corner]!;
        segments.push(i);
        indices.push(corner);
        owners.push(owner);
        const point: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineVector3.subtract(
            AutoMovieEngineVector3.add(
              segment.pose.position,
              AutoMovieEngineQuaternion.rotateVector(
                segment.pose.rotation,
                probe,
              ),
            ),
            by.worldPosition,
          ),
        );
        surface.push(point);
        byOwner[owner].push(point);
      }
    },
  );
  for (const segment of others) placeShapes(segment);

  // Segments no human body carries (a prop, an animal) follow the other
  // bodies' parts, each named by its subject and part (`subject:part`): solids
  // read exactly against the arm's own colliders at each waypoint, by their
  // convex distance (`IShape.external`, `HumanArmTrajectoryOverlap.embedded`),
  // and swept by the arm's surface probes between waypoints; no corner of
  // theirs is probed.
  const externals: readonly IAutoMovieMotionHumanColliders.IExternal[] =
    base.externals ?? [];
  externals.forEach(
    (segment: IAutoMovieMotionHumanColliders.IExternal, i: number): void => {
      for (const shape of segment.shapes)
        shapes.push({
          ...HumanArmShapes.bounded(
            `${segment.subject}:${segment.part}`,
            model.parts.length + others.length + i,
            segment.pose,
            shape,
            prepareHumanArmShapeBox(shape),
          ),
          external: true,
          ...(segment.rigid === true ? { rigid: true as const } : {}),
          ...(segment.pressed === undefined
            ? {}
            : { pressed: segment.pressed }),
        });
    },
  );
  function of(owner: BuiltOfOwner): IBuiltOf {
    return sphere(byOwner[owner]);
  }
  const bounds: IAutoMovieMotionHumanArmGeometry.IFrame["bounds"] = {
    upper: of("upper"),
    lower: of("lower"),
    hand: of("hand"),
  };

  // The body's corners the arm can come near at all: within its own
  // length, its widest segment and the pairs' reach of the shoulder.
  const shoulder: IAutoMovieVector3 = frames.upper.worldPosition;
  const length: number =
    AutoMovieEngineVector3.distance(frames.lower.worldPosition, shoulder) +
    AutoMovieEngineVector3.distance(
      hand.worldPosition,
      frames.lower.worldPosition,
    ) +
    AutoMovieEngineVector3.distance(end, hand.worldPosition);
  const around: number =
    length +
    Math.max(bounds.upper.radius, bounds.lower.radius, bounds.hand.radius) +
    HumanArmTrajectoryTerms.REACH;

  // Every probe of a segment lies within its extent of the segment's
  // origin (`IAutoMovieMotionHumanAuditTangleModel.IPart.extent`), so a
  // segment whose origin is farther than that beyond `around` has no
  // corner the filter below keeps, and none is placed.
  for (const i of obstacles) {
    const segment: IAutoMovieMotionHumanColliders.IPlaced = placed[i]!;
    const part: IAutoMovieMotionHumanAuditTangleModel.IModel["parts"][number] =
      model.parts[i]!;
    if (
      AutoMovieEngineVector3.distance(segment.pose.position, shoulder) -
        part.extent >=
      around + MARGIN
    )
      continue;
    for (let corner: number = 0; corner < part.probes.length; corner++) {
      const probe: IAutoMovieVector3 = part.probes[corner]!;
      corners.push({
        point: AutoMovieEngineVector3.add(
          segment.pose.position,
          AutoMovieEngineQuaternion.rotateVector(segment.pose.rotation, probe),
        ),
        part: i,
        corner,
        bone: segment.bone,
      });
    }
  }
  for (const segment of others) {
    let corner: number = 0;
    for (const shape of segment.shapes)
      for (const probe of HumanColliderCorners(shape))
        corners.push({
          point: AutoMovieEngineVector3.add(
            segment.pose.position,
            AutoMovieEngineQuaternion.rotateVector(
              segment.pose.rotation,
              AutoMovieEngineVector3.add(
                shape.transform.position,
                AutoMovieEngineQuaternion.rotateVector(
                  shape.transform.rotation,
                  probe,
                ),
              ),
            ),
          ),
          part: parts.get(segment)!,
          corner: corner++,
          bone: segment.bone,
        });
  }
  const near: IAutoMovieMotionHumanArmGeometry.IFrame["body"] = corners.filter(
    (c: IAutoMovieMotionHumanArmGeometry.IFrame["body"][number]): boolean =>
      AutoMovieEngineVector3.distance(c.point, shoulder) < around,
  );
  return {
    parent: {
      rotation: parent.worldRotation,
      position: parent.worldPosition,
    },
    shoulder,
    tip,
    surface,
    owners,
    segments,
    corners: indices,
    related: model.related,
    resting: restingAll,
    bounds,
    colliders,
    shapes,
    body: near,
    reach: segmentReach(surface, owners, colliders),
  };
}

/*
 * Each segment's farthest read point from its joint, metres.
 */
function segmentReach(
  surface: IAutoMovieMotionHumanArmGeometry.IFrame["surface"],
  owners: IAutoMovieMotionHumanArmGeometry.IFrame["owners"],
  colliders: IAutoMovieMotionHumanArmGeometry.IFrame["colliders"],
): IAutoMovieMotionHumanArmGeometry.IFrame["reach"] {
  const far: Record<"upper" | "lower" | "hand", number> = {
    upper: 0,
    lower: 0,
    hand: 0,
  };
  surface.forEach((p: IAutoMovieVector3, i: number): void => {
    const owner: "upper" | "lower" | "hand" = owners[i]!;
    far[owner] = Math.max(far[owner], AutoMovieEngineVector3.length(p));
  });
  for (const collider of colliders)
    for (const shape of collider.shapes) {
      const ball: { centre: IAutoMovieVector3; radius: number } =
        humanShapeFramingSphere(collider.pose, shape);
      far[collider.owner] = Math.max(
        far[collider.owner],
        AutoMovieEngineVector3.length(ball.centre) + ball.radius,
      );
    }
  return far;
}

/*
 * The record of `IBuiltOf`'s site.
 */
type IBuiltOf = {
  centre: IAutoMovieVector3;
  radius: number;
};

/*
 * The alternatives of `BuiltOfOwner`'s site.
 */
type BuiltOfOwner = "upper" | "lower" | "hand";

/*
 * The alternatives of `BuiltOwner`'s site.
 */
type BuiltOwner = "upper" | "lower" | "hand" | null;

/*
 * The alternatives of `InversesEntryItem`'s site.
 */
type InversesEntryItem = "upper" | "lower" | "hand";

/*
 * The alternatives of `BuiltFramesEntry`'s site.
 */
type BuiltFramesEntry = "upper" | "lower" | "hand";

/*
 * The alternatives of `BuiltOwnersItem`'s site.
 */
type BuiltOwnersItem = "upper" | "lower" | "hand";

/*
 * The alternatives of `BuiltByOwnerEntry`'s site.
 */
type BuiltByOwnerEntry = "upper" | "lower" | "hand";

/*
 * The slack a segment's sphere test keeps over the corner filter, metres: far
 * below any probe's spacing, far above the rounding of a rotated probe's
 * length, so the test leaves out only segments none of whose corners the filter
 * keeps.
 */
const MARGIN: number = 1e-9;

/*
 * A shape list's coarse key: each shape's kind, transform and dimensions or
 * hull vertex count. A matching key still requires `sameHulls`.
 */
function shapesKey(
  shapes: IAutoMovieMotionHumanColliders.IPlaced["shapes"],
): string {
  return shapes
    .map(
      (
        shape: IAutoMovieMotionHumanColliders.IPlaced["shapes"][number],
      ): string => {
        const p: IAutoMovieVector3 = shape.transform.position;
        const q: IAutoMovieQuaternion = shape.transform.rotation;
        const size: string =
          shape.kind === "sphere"
            ? `${shape.radius}`
            : shape.kind === "capsule"
              ? `${shape.radius}|${shape.halfLength}`
              : shape.kind === "box"
                ? `${shape.halfExtents.x}|${shape.halfExtents.y}|${shape.halfExtents.z}`
                : `${shape.points.length}`;
        return `${shape.kind}|${p.x}|${p.y}|${p.z}|${q.x}|${q.y}|${q.z}|${q.w}|${size}`;
      },
    )
    .join(";");
}

/*
 * Check hull coordinates in matching shape lists without serializing them.
 * Primitive dimensions, shape order, transforms and hull counts are already
 * equal by `shapesKey`.
 */
function sameHulls(
  first: IAutoMovieMotionHumanColliders.IPlaced["shapes"],
  second: IAutoMovieMotionHumanColliders.IPlaced["shapes"],
): boolean {
  if (first === second) return true;
  for (let i: number = 0; i < first.length; ++i) {
    const shape = first[i]!;
    if (shape.kind !== "hull") continue;
    const other = second[i]!;
    if (other.kind !== "hull") return false;
    if (shape.points === other.points) continue;
    for (let j: number = 0; j < shape.points.length; ++j) {
      const a: IAutoMovieVector3 = shape.points[j]!;
      const b: IAutoMovieVector3 = other.points[j]!;
      if (a.x !== b.x || a.y !== b.y || a.z !== b.z) return false;
    }
  }
  return true;
}

/*
 * The record of `ISphereResult`'s site.
 */
type ISphereResult = {
  centre: IAutoMovieVector3;
  radius: number;
};

/*
 * A sphere about points: their mean and the farthest one's distance.
 */
function sphere(points: readonly IAutoMovieVector3[]): ISphereResult {
  const scale: number = 1 / Math.max(1, points.length);
  let x: number = 0;
  let y: number = 0;
  let z: number = 0;
  for (const p of points) {
    x += p.x * scale;
    y += p.y * scale;
    z += p.z * scale;
  }
  const centre: IAutoMovieVector3 = { x, y, z };
  let radius: number = 0;
  for (const p of points) {
    radius = Math.max(radius, AutoMovieEngineVector3.distance(p, centre));
  }
  return { centre, radius };
}
