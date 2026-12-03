import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineKinematics,
  AutoMovieEnginePhysics,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPreparedCurve,
  IAutoMovieMotionHumanPreparedRoot,
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionInterval,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanColliderPlacement } from "../../posture/internal/HumanColliderPlacement";
import { prepareHumanPostureRawTranslated } from "../../posture/internal/humanPostureRawTranslated";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareReadHumanFrame } from "./readHumanFrame";

/** Stage the planar placement and bind the final display admission of each group. */
export function prepareHumanGroupContacts(
  people: readonly IAutoMovieMotionHumanSegment.IPerson[],
  declarations: readonly IAutoMovieMotionHumanPerformance.IGroupContacts[],
): () => ReadonlyMap<
  IAutoMovieMotionHumanSegment,
  IAutoMovieMotionHumanPerformanceState.IGroupContactSpan
> {
  const performers = new Map(people.map((person) => [person.performer.subject, person]));
  const seen = new Set<string>();
  const groups = declarations.map((declaration, index) => {
    const axis = `groupContacts[${index}]`;
    const cast = new Map<string, IAutoMovieMotionHumanSegment.IPerson>();
    for (const subject of declaration.members) {
      const person = performers.get(subject);
      if (person === undefined || seen.has(subject))
        throw refuse(
          axis, subject, "each group member must name a distinct performer",
        );
      seen.add(subject);
      cast.set(subject, person);
    }
    if (cast.size < 3)
      throw refuse(axis, cast.size, "group contact requires at least three performers");
    let first = Infinity;
    let last = -Infinity;
    const participating = new Set<string>();
    const edges: IEdge[] = declaration.contacts.map((edge) => {
      const a = endpoint(axis, cast, edge.a);
      const b = endpoint(axis, cast, edge.b);
      if (
        a.subject === b.subject ||
        !Number.isFinite(edge.start) ||
        !Number.isFinite(edge.end) ||
        edge.start < 0 ||
        edge.end <= edge.start
      )
        throw refuse(
          axis, [edge.start, edge.end], "a contact needs two members and a positive film window",
        );
      first = Math.min(first, edge.start);
      last = Math.max(last, edge.end);
      participating.add(a.subject);
      participating.add(b.subject);
      return { a, b, start: edge.start, end: edge.end };
    });
    if (participating.size !== cast.size)
      throw refuse(axis, [...cast.keys()], "every group member needs a declared contact");
    if (declaration.anchor !== undefined)
      align(axis, cast, edges, declaration.anchor);
    return { axis, cast, edges, first, last };
  });
  return () => {
    const records = new Map<
      IAutoMovieMotionHumanSegment,
      IAutoMovieMotionInterval & {
        contacts: IAutoMovieMotionHumanPerformanceState.IGroupContact[];
      }
    >();
    for (const { axis, cast, edges, first, last } of groups) {
      const members: readonly IMemberSpan[] = [...cast].map(([subject, person]) => ({
        subject,
        person,
        segment: poseSpan(axis, person, first, last),
      }));
      admitTranslation(axis, members, first, last);
      const posed = new Map<string, IPlaced>();
      for (const { subject, person, segment } of members) {
        const { body } = person.performer;
        const bones = preparePoseBones(body)(prepareReadHumanFrame(person)(first).pose);
        const colliders = prepareHumanColliderPlacement(body)(bones);
        if (colliders.length === 0 || colliders.length !== body.colliders.segments.length)
          throw refuse(
            axis, subject, "every group member needs its complete displayed colliders",
          );
        const shapes: IShape[] = colliders.flatMap(({ pose, bone, shapes }) =>
          shapes.map((shape) => ({
            bone,
            pose,
            shape,
            bounds: AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(pose),
          })),
        );
        posed.set(subject, { segment, bones, shapes });
        records.set(segment, { start: first, end: last, contacts: [] });
      }
      const placed: IPlacedEdge[] = edges.map((edge) => ({
        ...edge,
        aSite: edge.a.point(posed.get(edge.a.subject)!.bones),
        bSite: edge.b.point(posed.get(edge.b.subject)!.bones),
      }));
      const remaining = new Set(placed);
      const participants = [...posed];
      for (const [i, [a, left]] of participants.entries())
        for (let j = i + 1; j < participants.length; ++j) {
          const [b, right] = participants[j]!;
          const pair = placed.filter((edge) =>
            (edge.a.subject === a && edge.b.subject === b) ||
            (edge.a.subject === b && edge.b.subject === a),
          );
          admitPair(axis, a, left, b, right, pair, remaining);
        }
      for (const edge of placed) {
        const { a, b, aSite, bSite, start, end } = edge;
        const distance = AutoMovieEngineVector3.distance(aSite.point, bSite.point);
        if (
          !Number.isFinite(distance) ||
          distance > AutoMovieEngineFilmTolerance.SITE ||
          !(AutoMovieEngineVector3.dot(aSite.normal, bSite.normal) < 0)
        )
          throw refuse(
            axis, [a.subject, b.subject], "the displayed contact points must coincide and face each other",
          );
        if (remaining.has(edge))
          throw refuse(
            axis, [a.subject, b.subject], "the named regions have no corresponding material contact",
          );
        append(posed.get(a.subject)!.segment, a, b, start, end);
        append(posed.get(b.subject)!.segment, b, a, start, end);
      }
    }
    return records;

    function append(
      segment: IAutoMovieMotionHumanSegment,
      own: IEndpoint,
      other: IEndpoint,
      start: number,
      end: number,
    ): void {
      records.get(segment)!.contacts.push({
        start,
        end,
        contact: {
          kind: "bear",
          load: 0,
          part: own.part,
          region: own.region,
          start: (start - segment.offset) / segment.motion.end,
          end: (end - segment.offset) / segment.motion.end,
          support: {
            kind: "person",
            type: "region",
            subject: other.subject,
            region: other.region,
          },
        },
      });
    }
  };
}

function endpoint(
  axis: string,
  cast: ReadonlyMap<string, IAutoMovieMotionHumanSegment.IPerson>,
  input: IAutoMovieMotionHumanPerformance.IGroupContactEndpoint,
): IEndpoint {
  const body = cast.get(input.subject)?.performer.body;
  const surface = body?.surfaces.regions[input.region];
  if (body === undefined || surface === undefined)
    throw refuse(
      axis, [input.subject, input.region], "a contact must name a surface region of a group member",
    );
  const index = AutoMovieEngineBoneIndex[surface.bone];
  if (body.rest[index] === undefined)
    throw refuse(axis, input.region, "the contact region's bone must belong to the admitted rig");
  const read = AutoMovieEngineKinematics.prepareResolveAutoMovieHumanoidSurfacePointNormal(surface);
  return { ...input, bone: surface.bone, point: (bones) => read(bones[index]!) };
}

/** Solve root displacements from the group sites' planar equality graph. */
function align(
  axis: string,
  cast: ReadonlyMap<string, IAutoMovieMotionHumanSegment.IPerson>,
  edges: readonly IEdge[],
  anchor: string,
): void {
  if (!cast.has(anchor)) throw refuse(axis, anchor, "the fixed actor must belong to its group");
  const poses = new Map([...cast].map(([name, person]) => {
    if (person.holds.length !== 0 || person.standing.root === null)
      throw refuse(axis, name, "aligned group members need an unheld standing entry");
    return [name, preparePoseBones(person.performer.body)(person.standing)] as const;
  }));
  const links = new Map<string, IShiftEdge[]>();
  for (const { a, b } of edges) {
    const delta = AutoMovieEngineVector3.subtract(
      a.point(poses.get(a.subject)!).point,
      b.point(poses.get(b.subject)!).point,
    );
    if (
      !Number.isFinite(delta.x) || !Number.isFinite(delta.y) || !Number.isFinite(delta.z) ||
      Math.abs(delta.y) > AutoMovieEngineFilmTolerance.SITE
    )
      throw refuse(
        axis, [a.subject, b.subject], "group alignment cannot move a planted actor vertically",
      );
    connect(a.subject, b.subject, { x: delta.x, y: 0, z: delta.z });
    connect(b.subject, a.subject, { x: -delta.x, y: 0, z: -delta.z });
  }
  const shifts = new Map<string, IAutoMovieVector3>([[anchor, { x: 0, y: 0, z: 0 }]]);
  // Map iteration visits the next attached member once, in edge order.
  for (const [subject, shift] of shifts)
    for (const { toward, delta } of links.get(subject) ?? []) {
      const target = AutoMovieEngineVector3.add(shift, delta);
      const prior = shifts.get(toward);
      if (!Number.isFinite(target.x) || !Number.isFinite(target.z))
        throw refuse(axis, toward, "the contact placement must be finite");
      if (prior === undefined) shifts.set(toward, target);
      else if (AutoMovieEngineVector3.distance(prior, target) > AutoMovieEngineFilmTolerance.REFINEMENT)
        throw refuse(axis, [subject, toward], "the contact cycle cannot close with planar actor translations");
    }
  if (shifts.size !== cast.size)
    throw refuse(axis, anchor, "every aligned performer must connect to the fixed actor");
  for (const [subject, shift] of shifts) {
    if (shift.x === 0 && shift.z === 0) continue;
    const person = cast.get(subject)!;
    person.initial = prepareHumanPostureRawTranslated(person.initial)(
      AutoMovieEngineVector3.add(person.initial.root, shift),
    );
    const root = person.standing.root!;
    person.standing = {
      ...person.standing,
      root: {
        ...root,
        translation: AutoMovieEngineVector3.add(root.translation, shift),
      },
    };
  }

  function connect(from: string, toward: string, delta: IAutoMovieVector3): void {
    const list = links.get(from) ?? [];
    if (list.length === 0) links.set(from, list);
    list.push({ toward, delta });
  }
}

function poseSpan(
  axis: string,
  person: IAutoMovieMotionHumanSegment.IPerson,
  from: number,
  to: number,
): IAutoMovieMotionHumanSegment {
  const segment = person.entered?.(from);
  if (
    segment === undefined ||
    segment !== person.entered?.(to) ||
    to > segment.end ||
    segment.transition !== undefined ||
    segment.anchors !== undefined ||
    segment.stops.length !== 0 ||
    person.holds.length !== 0 ||
    person.layers.some((layer) => layer.start <= to && from <= layer.end) ||
    person.overlays.some((overlay) => overlay.entryTime <= to && from <= overlay.end) ||
    segment.motion.inputs.length !== 0 ||
    segment.motion.tracks.some((track) =>
      track.start > from - segment.offset || track.end < to - segment.offset ||
      track.weight !== undefined || track.mask !== undefined || track.source !== undefined ||
      (track.type === "root"
        ? track.input !== undefined || track.blend === "add" || !constantRotation(track.rotation)
        : track.type !== "joint" || track.blend !== "replace" || track.transition === true || !constant(track.angles)),
    )
  )
    throw refuse(
      axis,
      person.performer.subject,
      "the contact window needs one stationary root-and-joint pose or shared translation without live writers",
    );
  return segment;
}

function constant(curve: IAutoMovieMotionHumanPreparedCurve): boolean {
  return curve.degree === 0 && curve.times.length === 1;
}

/** A rotation vector on one cell is fixed when its higher powers vanish. */
function constantRotation(curve: IAutoMovieMotionHumanPreparedCurve): boolean {
  const stride: number = curve.degree + 1;
  return (
    constant(curve) ||
    (curve.times.length === 2 &&
      curve.coefficients.length === 3 * stride &&
      curve.coefficients.every(
        (value, index): boolean =>
          index % stride === 0 ? Number.isFinite(value) : value === 0,
      ))
  );
}

/**
 * In the group's translating frame all material points and colliders are
 * fixed. Equal nonconstant coefficients on the same film-clock cell prove
 * fixed relative positions over the entire span, so one pose is sufficient.
 */
function admitTranslation(
  axis: string,
  members: readonly IMemberSpan[],
  from: number,
  to: number,
): void {
  if (
    members.every(({ segment }): boolean =>
      segment.motion.tracks.every(
        (track): boolean => track.type !== "root" || constant(track.position),
      ),
    )
  ) return;

  let reference: IAutoMovieMotionHumanPreparedCurve | undefined;
  for (const { subject, person, segment } of members) {
    const { motion } = segment.composed;
    let root: IAutoMovieMotionHumanPreparedRoot | undefined;
    for (const track of motion.tracks)
      if (track.type === "root") root = track;
    if (
      person.ready !== undefined || person.layers.length !== 0 ||
      person.overlays.length !== 0 || segment.entryTime > from ||
      segment.motion.limits.length !== 0 || segment.motion.physical === true ||
      motion.contacts.length !== 0 || root === undefined ||
      root.start > from || root.end <= to
    )
      throw refuse(axis, subject, "a translating group needs an unplanted root track and fixed joints over the whole contact window");

    const curve: IAutoMovieMotionHumanPreparedCurve = root.position;
    if (
      curve.width !== 3 || curve.degree === 0 || curve.times.length !== 2 ||
      !(curve.times[0]! <= from && to <= curve.times[1]!) ||
      curve.coefficients.length !== 3 * (curve.degree + 1) ||
      !curve.coefficients.every(Number.isFinite) ||
      (reference !== undefined && !sameTranslation(reference, curve))
    )
      throw refuse(axis, subject, "a translating group needs a common prepared translation on the same film-clock cell");
    reference ??= curve;
  }
}

function sameTranslation(
  first: IAutoMovieMotionHumanPreparedCurve,
  next: IAutoMovieMotionHumanPreparedCurve,
): boolean {
  const stride: number = first.degree + 1;
  return (
    next.degree === first.degree &&
    next.times[0] === first.times[0] &&
    next.times[1] === first.times[1] &&
    next.coefficients.every(
      (value, index): boolean =>
        index % stride === 0 || value === first.coefficients[index],
    )
  );
}

function admitPair(
  axis: string,
  a: string,
  left: IPlaced,
  b: string,
  right: IPlaced,
  edges: readonly IPlacedEdge[],
  remaining: Set<IPlacedEdge>,
): void {
  const site = AutoMovieEngineFilmTolerance.SITE;
  for (const x of left.shapes)
    for (const y of right.shapes) {
      if (
        separated(x.bounds, y.bounds, 0) &&
        (separated(x.bounds, y.bounds, site) ||
          !edges.some((edge) => remaining.has(edge) && matches(edge, x, y)))
      )
        continue;
      const prepareX = (x.prepared ??= AutoMovieEnginePhysics.prepareShapeContact(x.shape));
      const prepareY = (y.prepared ??= AutoMovieEnginePhysics.prepareShapeContact(y.shape));
      const distance = AutoMovieEnginePhysics.readShapePairContact(
        prepareX,
        prepareY,
        x.pose,
        y.pose,
        [x.bounds, y.bounds],
      ).distance;
      if (!Number.isFinite(distance) || distance < -AutoMovieEngineFilmTolerance.SELF)
        throw refuse(
          axis,
          {
            first: { subject: a, bone: x.bone, shape: x.shape.id, position: x.pose.position },
            second: { subject: b, bone: y.bone, shape: y.shape.id, position: y.pose.position },
            distance,
          },
          "the placed bodies interpenetrate beyond the film bound or have no certified gap",
        );
      if (distance <= site)
        for (const edge of edges) {
          if (!remaining.has(edge) || !matches(edge, x, y)) continue;
          const p = edge.a.subject === a ? edge.aSite : edge.bSite;
          const q = edge.a.subject === a ? edge.bSite : edge.aSite;
          if (onSurface(p, x.pose, prepareX) && onSurface(q, y.pose, prepareY))
            remaining.delete(edge);
        }
    }

  function matches(edge: IEdge, x: IShape, y: IShape): boolean {
    return edge.a.subject === a
      ? edge.a.bone === x.bone && edge.b.bone === y.bone
      : edge.b.bone === x.bone && edge.a.bone === y.bone;
  }
}

function onSurface(
  site: ISite,
  pose: IAutoMovieRigidTransform,
  shape: ReturnType<typeof AutoMovieEnginePhysics.prepareShapeContact>,
): boolean {
  const contact = shape.nearest(pose, site.point, site.point);
  return Math.abs(contact.distance) <= AutoMovieEngineFilmTolerance.SITE &&
    AutoMovieEngineVector3.dot(contact.normal, site.normal) > 0;
}

function separated(
  a: IAutoMoviePhysicalShapeBounds.IResult,
  b: IAutoMoviePhysicalShapeBounds.IResult,
  pad: number,
): boolean {
  return (
    a.max.x + pad < b.min.x || b.max.x + pad < a.min.x ||
    a.max.y + pad < b.min.y || b.max.y + pad < a.min.y ||
    a.max.z + pad < b.min.z || b.max.z + pad < a.min.z
  );
}

function refuse(axis: string, value: unknown, reason: string): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis,
    value,
    reason,
    fix: "stage distinct performers in a clear relative pose on a hold or a shared translation",
  });
}

interface IEndpoint extends IAutoMovieMotionHumanPerformance.IGroupContactEndpoint {
  bone: AutoMovieHumanoidBone;
  point: (bones: IAutoMovieResolvedBones) => ISite;
}

interface IEdge extends IAutoMovieMotionHumanPerformance.IGroupContact {
  a: IEndpoint;
  b: IEndpoint;
}

interface IPlacedEdge extends IEdge {
  aSite: ISite;
  bSite: ISite;
}

interface ISite {
  point: IAutoMovieVector3;
  normal: IAutoMovieVector3;
}

interface IShiftEdge {
  toward: string;
  delta: IAutoMovieVector3;
}

interface IMemberSpan {
  readonly subject: string;
  readonly person: IAutoMovieMotionHumanSegment.IPerson;
  readonly segment: IAutoMovieMotionHumanSegment;
}

interface IPlaced {
  segment: IAutoMovieMotionHumanSegment;
  bones: IAutoMovieResolvedBones;
  shapes: readonly IShape[];
}

interface IShape {
  bone: AutoMovieHumanoidBone;
  pose: IAutoMovieRigidTransform;
  shape: IAutoMoviePhysicalShape;
  bounds: IAutoMoviePhysicalShapeBounds.IResult;
  prepared?: ReturnType<typeof AutoMovieEnginePhysics.prepareShapeContact>;
}
