import {
  AutoMovieGeometryViolationCollector,
  AutoMovieGeometryPhysics as Geometry,
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryPhysicalHullFaces as Hull,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMoviePhysicalShape,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { AutoMoviePhysicsDeck as Deck } from "../../physics/dynamics/AutoMoviePhysicsDeck";
import type { IBody } from "../xpbd/IBody";
import { massBody } from "../xpbd/massBody";
import { prepareBoxStep } from "../xpbd/prepareBoxStep";
import { deckImpulse } from "./deckImpulse";

/** One shared XPBD history from release through the last requested film second. */
export function simulateDeck(
  rows: readonly Deck.IBody[],
  floor: number,
  duration: number,
): Deck.IHistory {
  // PrecisionDeck publishes 120 Hz intervals. Use the 16 substeps and
  // single Jacobi pass of simulateRigidScene and simulateFreeBodies.
  const rate: number = 120;
  const count: number = Math.round(duration * rate);
  if (!rows.length || count <= 0 || count >= 0xffff_ffff ||
      Math.abs(count - duration * rate) > Number.EPSILON * Math.max(1, count))
    throw new RangeError("A deck needs a whole number of 120 Hz intervals.");
  const zero: Vector = { x: 0, y: 0, z: 0 };
  const identity: Frame = { position: zero, rotation: Q.identity() };
  const issues = new AutoMovieGeometryViolationCollector();
  const bodies: IBody[] = [];
  const tracks: Deck.ITrack[] = [];
  const origins: ((frame: Frame) => Frame)[] = [];
  const bounds: ReturnType<typeof Geometry.preparePhysicalShapeBounds>[][] = [];
  const releases = new Set<number>();
  const ticks: number[] = [];
  const responses: Map<string, number>[] = [];
  let extent: number = 0;
  let speed: number = 0;
  for (const [i, row] of rows.entries()) {
    const { profile, from, fixed, velocity, spin } = row;
    const exact = (row.delay ?? 0) * rate;
    const tick = Math.round(exact);
    if (
      tick < 0 ||
      tick >= count ||
      Math.abs(tick - exact) > Number.EPSILON * Math.max(1, count)
    )
      throw new RangeError("A deck release must fall on a 120 Hz interval before the end.");
    ticks.push(tick);
    releases.add(tick);
    const segment = profile.segments[0];
    if (profile.segments.length !== 1 || !segment || profile.joints.length || !segment.shapes.length ||
        (fixed && (V.length(velocity) || V.length(spin))))
      throw new RangeError("A deck body needs a single placed rigid segment.");
    const { centerOfMass, inertia, inertiaRotation, mass } = segment;
    if (mass <= 0 || mass !== profile.mass || inertia.x > inertia.y + inertia.z ||
        inertia.y > inertia.x + inertia.z || inertia.z > inertia.x + inertia.y)
      throw new RangeError("The segment needs its profile mass and physical principal moments.");
    issues.unitQuaternion("inertiaRotation", inertiaRotation, "principal axes");
    issues.unitQuaternion("from", from.rotation, "placement");
    const principal: Frame = {
      position: centerOfMass,
      rotation: inertiaRotation,
    };
    const relative = Rigid.prepareRelative(principal);
    const placed = Rigid.prepareCompose(from)(principal);
    const materials = new Map(profile.materials.map((m) => [m.id, m]));
    const response = new Map<string, number>();
    const colliders = [...segment.shapes, ...segment.contactShapes ?? []].map((
      item,
    ) => {
      const material = materials.get(item.material);
      if (!material || response.has(item.id) || material.friction < 0 ||
          material.restitution < 0 || material.restitution > 1 || material.compliance !== 0)
        throw new RangeError("Each deck collider needs a distinct identity and a rigid material.");
      response.set(item.id, material.restitution);
      issues.unitQuaternion("transform", item.transform.rotation, "collider");
      const shape: IAutoMoviePhysicalShape = { ...item, transform: relative(item.transform) };
      if (shape.kind === "hull") {
        shape.hull = Hull.build(shape.points);
        if (!shape.hull.faces.length)
          throw new RangeError("A hull needs positive volume.");
      } else if (shape.kind === "box" ? (shape.halfExtents.x <= 0 || shape.halfExtents.y <= 0 || shape.halfExtents.z <= 0)
        : shape.radius <= 0 || (shape.kind === "capsule" && shape.halfLength < 0))
        throw new RangeError("Invalid collider dimensions.");
      return { shape, friction: material.friction };
    });
    if (issues.items.length)
      throw new RangeError("Deck frames must have unit rotations.");
    const body = massBody(
      {
        center: placed.position,
        orientation: placed.rotation,
        mass: fixed ? null : mass,
        ...colliders[0]!,
        restitution: 0,
      },
      i,
      inertia,
    );
    body.attachments = colliders.slice(1);
    body.spin = spin;
    body.velocity =
      V.add(velocity, V.cross(spin, V.subtract(placed.position, from.position)));
    const measures = colliders.map(({ shape }) =>
      Geometry.preparePhysicalShapeBounds(shape),
    );
    for (const measure of measures) {
      const { min, max } = measure(placed);
      extent =
        Math.max(extent, Math.abs(min.x), Math.abs(max.x), Math.abs(min.z), Math.abs(max.z), max.y - min.y);
    }
    speed = Math.max(speed, V.length(body.velocity));
    bounds.push(measures);
    origins.push(Rigid.prepareParent(principal));
    bodies.push(body);
    responses.push(response);
    tracks.push({ frames: [], contacts: [] });
  }
  // Pad the finite backup floor by one initial free-travel envelope.
  // Validate every predicted domain before accepting the history.
  extent += duration * (speed + Gravity.STANDARD * duration);
  const halfExtents = { x: extent, y: extent, z: extent };
  const ground: IAutoMoviePhysicalShape = {
    id: "floor",
    material: "floor",
    transform: identity,
    kind: "box",
    halfExtents,
  };
  bodies.push(
    massBody(
      {
        mass: null,
        center: { ...zero, y: floor - extent },
        orientation: identity.rotation,
        shape: ground,
        halfExtents,
        restitution: 0,
        friction: 0,
      },
      rows.length,
      zero,
    ),
  );
  if (!releases.has(0))
    throw new RangeError("At least one body must open the deck history.");
  // Keep the original indices for contacts. A future release is absent from
  // the broad phase as well as integration until its own launch interval.
  const prepare = (tick: number) => prepareBoxStep(
    bodies.filter(({ index }) => index === rows.length || ticks[index]! <= tick),
    Gravity.down(),
    1 / (16 * rate),
    1,
  );
  let advance = prepare(0);
  const seen = new Set<number>();
  for (let k: number = 0; k <= count * 16; ++k) {
    if (k) {
      const tick = (k - 1) / 16;
      if (tick && releases.has(tick)) advance = prepare(tick);
      const incoming = bodies.map(({ velocity, orientation, spin }) => ({
        velocity,
        orientation,
        spin,
      }));
      for (const contact of advance()) {
        const a = contact.a.index;
        const b = contact.b.index;
        if (!contact.impulse || a === rows.length || b === rows.length)
          continue;
        const pair: number = a * bodies.length + b;
        if (!seen.has(pair)) {
          const time = (k - 1) / (16 * rate);
          tracks[a]!.contacts.push({ index: b, time });
          tracks[b]!.contacts.push({ index: a, time });
          seen.add(pair);
        }
        const restitution = (responses[a]!.get(contact.shapeA!.id)! +
          responses[b]!.get(contact.shapeB!.id)!) /
          2;
        if (restitution) deckImpulse(contact, restitution, incoming);
      }
    }
    for (const [i, track] of tracks.entries()) {
      if (k <= ticks[i]! * 16) {
        if (!(k % 16)) track.frames.push(rows[i]!.from);
        continue;
      }
      const body = bodies[i]!;
      const frame: Frame = {
        position: body.center,
        rotation: body.orientation,
      };
      if (body.inverseMass) for (const measure of bounds[i]!) {
        const { min, max } = measure(frame);
        if (
          min.x < -extent ||
          max.x > extent ||
          min.z < -extent ||
          max.z > extent ||
          max.y < floor - 2 * extent
        )
          throw new RangeError("The body left the backup floor domain.");
      }
      if (!(k %
        16))
        track.frames.push(rows[i]!.fixed ? rows[i]!.from : origins[i]!(frame));
    }
  }
  return { rate, tracks };
}
