import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionChain,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * A leg's articulation between its key times, and the closed form that lands
 * its foot exactly at a sample.
 *
 * The keys sit at the leg's phase nodes, as in towr's phase-based nodes
 * (towr d6c6787, towr/src/nodes_variables_phase_based.cc, BSD-3-Clause): every
 * touchdown and lift-off, and the apex that splits each swing, where
 * Cheetah-Software's FootSwingTrajectory also splits its swing (c71c5a1,
 * common/src/Controllers/FootSwingTrajectory.cpp, MIT). From key to key each
 * link turns by a cubic Hermite polynomial in the tangent space of the
 * segment's first key, with towr's coefficients (towr/src/polynomial.cc,
 * CubicHermitePolynomial::UpdateCoeff). A key's angular velocity is its
 * stance's chord rate at a touchdown or lift-off, so a stance turns at one
 * rate between its keys and the swing leaves and meets it smoothly; at an apex
 * it is the three-point rate of both chords (C. de Boor, "A Practical Guide to
 * Splines", 1978, ch. IV). The end rate is mapped into the segment's tangent
 * space by the inverse right Jacobian, so the turn is continuous in rate.
 *
 * At a sample the guided links fix the bent link's world attitude, and so the
 * point where its origin must lie for the tip's joint to land on its goal. The
 * two links before it reach that point by the two-link closed form, as
 * ozz-animation's IKTwoBoneJob does (744eb9d,
 * src/animation/runtime/ik_two_bone_job.cc, MIT), bent to the side its middle
 * joint takes at rest, held in the frame that carries the pair, as ozz's
 * pole_vector holds the bend plane; the bent link keeps its guided world attitude and the tip takes the
 * sole's. Out of the pair's span, the bent link turns about the foot's joint
 * just far enough to bring its origin into the span; a foot beyond the whole
 * chain's reach from the guided links keeps the guides and falls short.
 */
export namespace leggedArticulation {
  /* One key: its time and every link's articulation there. */
  export interface IKey {
    time: number;
    rotations: readonly IAutoMovieQuaternion[];
    /*
     * Which side's chord sets the key's angular velocity: the segment before
     * it (a lift-off, ending a stance), after it (a touchdown, starting one) or
     * both, weighted by the three-point rule.
     */
    rate: "before" | "after" | "both";
  }

  /* Each link's guided articulation at a time, clamped to the keys. */
  export type Guide = (t: number) => readonly IAutoMovieQuaternion[];

  export function prepare(keys: readonly IKey[]): Guide {
    const times: readonly number[] = keys.map((key: IKey): number => key.time);
    const last: number = times.length - 1;
    const spans: number[] = [];
    for (let i: number = 0; i < last; ++i)
      spans.push(times[i + 1]! - times[i]!);
    // Per link: each segment's start rotation and its polynomial in that
    // rotation's own tangent space, so no reference rotation enters.
    const starts: IAutoMovieQuaternion[][] = [];
    const segments: ISegment[][] = [];
    const links: number = keys[0]!.rotations.length;
    for (let j: number = 0; j < links; ++j) {
      const q: IAutoMovieQuaternion[] = keys.map(
        (key: IKey): IAutoMovieQuaternion =>
          AutoMovieEngineQuaternion.normalize(key.rotations[j]!),
      );
      // Each segment's chord, the body rotation vector from one key to the
      // next; its axis is the same in either key's frame.
      const chords: IAutoMovieVector3[] = [];
      for (let i: number = 0; i < last; ++i)
        chords.push(
          log(
            AutoMovieEngineQuaternion.multiply(
              AutoMovieEngineQuaternion.inverse(q[i]!),
              q[i + 1]!,
            ),
          ),
        );
      // Three-point body angular velocities at the keys; one-sided at the
      // ends.
      const velocities: IAutoMovieVector3[] = q.map(
        (_: IAutoMovieQuaternion, i: number): IAutoMovieVector3 => {
          if (last === 0) return ZERO;
          const side: IKey["rate"] = keys[i]!.rate;
          if (i === 0 || (side === "after" && i < last))
            return AutoMovieEngineVector3.scale(chords[i]!, 1 / spans[i]!);
          if (i === last || side === "before")
            return AutoMovieEngineVector3.scale(
              chords[i - 1]!,
              1 / spans[i - 1]!,
            );
          const before: number = spans[i - 1]!;
          const after: number = spans[i]!;
          return AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.add(
              AutoMovieEngineVector3.scale(chords[i - 1]!, after / before),
              AutoMovieEngineVector3.scale(chords[i]!, before / after),
            ),
            1 / (before + after),
          );
        },
      );
      starts.push(q.slice(0, Math.max(1, last)));
      segments.push(
        chords.map(
          (chord: IAutoMovieVector3, i: number): ISegment =>
            hermite(
              ZERO,
              velocities[i]!,
              chord,
              // The end rate in the tangent space whose exponential reaches
              // the next key with its body angular velocity there.
              inverseRightJacobian(chord, velocities[i + 1]!),
              spans[i]!,
            ),
        ),
      );
    }
    const keyBy: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        times.length,
        (index: number): number => times[index]!,
      );
    function at(t: number): readonly IAutoMovieQuaternion[] {
      if (last === 0 || !(t > times[0]!)) return keys[0]!.rotations;
      if (t >= times[last]!) return keys[last]!.rotations;
      const low: number = keyBy(t) - 1;
      const local: number = t - times[low]!;
      return starts.map(
        (
          start: readonly IAutoMovieQuaternion[],
          j: number,
        ): IAutoMovieQuaternion => {
          const s: ISegment = segments[j]![low]!;
          return AutoMovieEngineQuaternion.multiply(
            start[low]!,
            exp({
              x: s.a.x + local * (s.b.x + local * (s.c.x + local * s.d.x)),
              y: s.a.y + local * (s.b.y + local * (s.c.y + local * s.d.y)),
              z: s.a.z + local * (s.b.z + local * (s.c.z + local * s.d.z)),
            }),
          );
        },
      );
    }
    return at;
  }

  /*
   * The chain's articulation with its tip link's joint on `tip` and the tip
   * link at `rotation`, from guides on a free chain of three links or more.
   * With three, the first two links reach the tip's joint directly. A supplied
   * world bend direction chooses the intermediate joint's side independently
   * of how the parent is tilted. A world attitude can also guide the bent link
   * above the tip while the proximal links change their bend.
   */
  export function prepareClose(
    chain: readonly IAutoMovieMotionChain.ILink[],
    side: IAutoMovieVector3,
  ): (
    parent: IAutoMovieRigidTransform,
    guides: readonly IAutoMovieQuaternion[],
    tip: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
    guide?: IClosureGuide,
  ) => IAutoMovieQuaternion[] {
    const n: number = chain.length;
    if (n === 3) return prepareReachTip(chain, side);
    const bent: number = n - 2;
    const first: number = n - 4;
    const offset: IAutoMovieVector3 = chain[n - 1]!.rest.position;
    // The pair's span: the sum and difference of its two links' lengths.
    const upper: number = AutoMovieEngineVector3.length(
      chain[first + 1]!.rest.position,
    );
    const lower: number = AutoMovieEngineVector3.length(
      chain[bent]!.rest.position,
    );
    const near: number = Math.abs(upper - lower);
    const far: number = upper + lower;
    const bending: ReturnType<typeof prepareBend> = prepareBend(
      [chain[first]!, chain[first + 1]!],
      side,
      chain[bent]!.rest.position,
    );
    // Each link's world frame from its parent's, by its rest placement.
    const advances: ReturnType<typeof prepareAdvance>[] = chain.map(
      (link: IAutoMovieMotionChain.ILink): ReturnType<typeof prepareAdvance> =>
        prepareAdvance(link.rest),
    );
    return (
      parent: IAutoMovieRigidTransform,
      guides: readonly IAutoMovieQuaternion[],
      tip: IAutoMovieVector3,
      rotation: IAutoMovieQuaternion,
      guide?: IClosureGuide,
    ): IAutoMovieQuaternion[] => {
      const frames: IAutoMovieRigidTransform[] = [];
      let frame: IAutoMovieRigidTransform = parent;
      for (let j: number = 0; j <= bent; ++j) {
        frame = advances[j]!(frame, guides[j]!);
        frames.push(frame);
      }
      const base: IAutoMovieRigidTransform =
        first === 0 ? parent : frames[first - 1]!;
      const root: IAutoMovieVector3 = frames[first]!.position;
      let attitude: IAutoMovieQuaternion = guide?.distal ?? frames[bent]!.rotation;
      let target: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        tip,
        AutoMovieEngineQuaternion.rotateVector(attitude, offset),
      );
      // Bring the bent link's origin into the pair's span by turning the bent
      // link about the foot's joint.
      const distance: number = AutoMovieEngineVector3.distance(target, root);
      if (distance > far || distance < near) {
        const moved: IAutoMovieVector3 | null = onSpan(
          root,
          tip,
          target,
          AutoMovieEngineVector3.length(offset),
          distance > far ? far : near,
        );
        if (moved !== null) {
          attitude = AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(
              between(
                AutoMovieEngineVector3.subtract(tip, target),
                AutoMovieEngineVector3.subtract(tip, moved),
              ),
              attitude,
            ),
          );
          target = moved;
        }
      }
      const rotations: IAutoMovieQuaternion[] = [...guides];
      const pair: readonly IAutoMovieQuaternion[] | null = bending(
        [guides[first]!, guides[first + 1]!],
        base,
        root,
        target,
        guide?.bend,
      );
      if (pair !== null) {
        rotations[first] = pair[0]!;
        rotations[first + 1] = pair[1]!;
      }
      const carried: IAutoMovieRigidTransform = advances[first + 1]!(
        advances[first]!(base, rotations[first]!),
        rotations[first + 1]!,
      );
      rotations[bent] = AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.inverse(
            AutoMovieEngineQuaternion.multiply(
              carried.rotation,
              chain[bent]!.rest.rotation,
            ),
          ),
          attitude,
        ),
      );
      rotations[n - 1] = AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.inverse(
            AutoMovieEngineQuaternion.multiply(
              attitude,
              chain[n - 1]!.rest.rotation,
            ),
          ),
          rotation,
        ),
      );
      return rotations;
    };
  }

  /** World guides for the proximal bend and the link immediately above the tip. */
  export interface IClosureGuide {
    bend: IAutoMovieVector3 | undefined;
    distal: IAutoMovieQuaternion | undefined;
  }

  /*
   * The side the pair before a chain's bent link bends to at rest, a unit
   * direction in the frame that carries the pair: ozz's pole_vector. The pair
   * is the two links before the next-to-last, or the first two of three.
   */
  export function side(
    chain: readonly IAutoMovieMotionChain.ILink[],
  ): IAutoMovieVector3 | null {
    const n: number = chain.length;
    const first: number = n === 3 ? 0 : n - 4;
    const end: number = n === 3 ? 2 : n - 2;
    const frames: IAutoMovieRigidTransform[] = [];
    let frame: IAutoMovieRigidTransform = {
      position: ZERO,
      rotation: { x: 0, y: 0, z: 0, w: 1 },
    };
    for (let j: number = 0; j <= end; ++j) {
      frame = prepareAdvance(chain[j]!.rest)(frame, {
        x: 0,
        y: 0,
        z: 0,
        w: 1,
      });
      frames.push(frame);
    }
    const root: IAutoMovieVector3 = frames[first]!.position;
    const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      frames[end]!.position,
      root,
    );
    const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      frames[first + 1]!.position,
      root,
    );
    const squared: number = AutoMovieEngineVector3.dot(line, line);
    if (!(squared > 0)) return null;
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      offset,
      AutoMovieEngineVector3.scale(
        line,
        AutoMovieEngineVector3.dot(offset, line) / squared,
      ),
    );
    const length: number = AutoMovieEngineVector3.length(across);
    if (!(length > STRAIGHT * AutoMovieEngineVector3.length(offset)))
      return null;
    const carrier: IAutoMovieQuaternion =
      first === 0 ? { x: 0, y: 0, z: 0, w: 1 } : frames[first - 1]!.rotation;
    return AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(carrier),
      AutoMovieEngineVector3.scale(across, 1 / length),
    );
  }

  /* The rotation vector of a unit quaternion, radians, the short way round. */
  export function log(q: IAutoMovieQuaternion): IAutoMovieVector3 {
    const sign: number = q.w < 0 ? -1 : 1;
    const x: number = sign * q.x;
    const y: number = sign * q.y;
    const z: number = sign * q.z;
    const sine: number = Math.hypot(x, y, z);
    if (sine === 0) return { x: 0, y: 0, z: 0 };
    const scale: number = (2 * Math.atan2(sine, sign * q.w)) / sine;
    return { x: x * scale, y: y * scale, z: z * scale };
  }

  /* The unit quaternion of a rotation vector, radians. */
  export function exp(v: IAutoMovieVector3): IAutoMovieQuaternion {
    const angle: number = Math.hypot(v.x, v.y, v.z);
    if (angle === 0) return { x: 0, y: 0, z: 0, w: 1 };
    const scale: number = Math.sin(angle / 2) / angle;
    return {
      x: v.x * scale,
      y: v.y * scale,
      z: v.z * scale,
      w: Math.cos(angle / 2),
    };
  }
}

/* One polynomial `a + b t + c t^2 + d t^3` of a segment, per component. */
interface ISegment {
  a: IAutoMovieVector3;
  b: IAutoMovieVector3;
  c: IAutoMovieVector3;
  d: IAutoMovieVector3;
}

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/*
 * The sine below which the pair reads as straight along its target, so its
 * middle joint names no bend plane; a thousand times the two-link closed
 * form's own refusal.
 */
const STRAIGHT: number = 1e-6;

/* towr's CubicHermitePolynomial::UpdateCoeff for a segment of duration `T`. */
function hermite(
  p0: IAutoMovieVector3,
  v0: IAutoMovieVector3,
  p1: IAutoMovieVector3,
  v1: IAutoMovieVector3,
  T: number,
): ISegment {
  function component(key: "x" | "y" | "z"): [number, number, number, number] {
    return [
      p0[key],
      v0[key],
      -(3 * (p0[key] - p1[key]) + T * (2 * v0[key] + v1[key])) / (T * T),
      (2 * (p0[key] - p1[key]) + T * (v0[key] + v1[key])) / (T * T * T),
    ];
  }
  const [ax, bx, cx, dx] = component("x");
  const [ay, by, cy, dy] = component("y");
  const [az, bz, cz, dz] = component("z");
  return {
    a: { x: ax, y: ay, z: az },
    b: { x: bx, y: by, z: bz },
    c: { x: cx, y: cy, z: cz },
    d: { x: dx, y: dy, z: dz },
  };
}

/* Prepare a link's world frame from its parent's and its turn. */
function prepareAdvance(
  rest: IAutoMovieRigidTransform,
): (
  parent: IAutoMovieRigidTransform,
  rotation: IAutoMovieQuaternion,
) => IAutoMovieRigidTransform {
  return (
    parent: IAutoMovieRigidTransform,
    rotation: IAutoMovieQuaternion,
  ): IAutoMovieRigidTransform => ({
    position: AutoMovieEngineVector3.add(
      parent.position,
      AutoMovieEngineQuaternion.rotateVector(parent.rotation, rest.position),
    ),
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.multiply(parent.rotation, rest.rotation),
        rotation,
      ),
    ),
  });
}

/*
 * The point at `length` from `center` and `radius` from `root` nearest
 * `toward`: the two spheres' circle, toward the given point. None when the
 * spheres do not meet.
 */
function onSpan(
  root: IAutoMovieVector3,
  center: IAutoMovieVector3,
  toward: IAutoMovieVector3,
  length: number,
  radius: number,
): IAutoMovieVector3 | null {
  const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(center, root);
  const d: number = AutoMovieEngineVector3.length(line);
  if (!(d > 0) || d > radius + length || d < Math.abs(radius - length))
    return null;
  const u: IAutoMovieVector3 = AutoMovieEngineVector3.scale(line, 1 / d);
  const along: number = (d * d + radius * radius - length * length) / (2 * d);
  const ring: number = Math.sqrt(Math.max(0, radius * radius - along * along));
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
    root,
    u,
    along,
  );
  const off: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    toward,
    centre,
  );
  const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    off,
    AutoMovieEngineVector3.scale(u, AutoMovieEngineVector3.dot(off, u)),
  );
  const size: number = AutoMovieEngineVector3.length(across);
  if (!(size > 0)) return null;
  return AutoMovieEngineVector3.addScaled(centre, across, ring / size);
}

/* The least rotation carrying one direction onto another. */
function between(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const a: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(from);
  const b: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(to);
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(a, b);
  const sine: number = AutoMovieEngineVector3.length(axis);
  if (!(sine > 0)) return { x: 0, y: 0, z: 0, w: 1 };
  return AutoMovieEngineQuaternion.prepareAxisAngle(
    AutoMovieEngineVector3.scale(axis, 1 / sine),
  )((Math.atan2(sine, AutoMovieEngineVector3.dot(a, b)) * 180) / Math.PI);
}

/*
 * The first two links of a chain from guides onto a target for a point of the
 * second, by the two-link closed form bent toward end, a direction in the
 * frame carrying the pair; none when that direction lies along the line to the
 * target.
 */
function prepareBend(
  pair: readonly [IAutoMovieMotionChain.ILink, IAutoMovieMotionChain.ILink],
  bend: IAutoMovieVector3,
  point: IAutoMovieVector3,
): (
  guides: readonly [IAutoMovieQuaternion, IAutoMovieQuaternion],
  parent: IAutoMovieRigidTransform,
  root: IAutoMovieVector3,
  target: IAutoMovieVector3,
  bendDirection?: IAutoMovieVector3,
) => readonly IAutoMovieQuaternion[] | null {
  const reach: ReturnType<typeof AutoMovieEngineMotionChain.prepareReach> =
    AutoMovieEngineMotionChain.prepareReach({
      chain: [...pair],
      point,
      solver: { type: "twoBone" },
    });
  return (
    guides: readonly [IAutoMovieQuaternion, IAutoMovieQuaternion],
    parent: IAutoMovieRigidTransform,
    root: IAutoMovieVector3,
    target: IAutoMovieVector3,
    bendDirection?: IAutoMovieVector3,
  ): readonly IAutoMovieQuaternion[] | null => {
    const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      target,
      root,
    );
    const side: IAutoMovieVector3 = bendDirection ??
      AutoMovieEngineQuaternion.rotateVector(parent.rotation, bend);
    const squared: number = AutoMovieEngineVector3.dot(line, line);
    if (
      !(squared > 0) ||
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(
          side,
          AutoMovieEngineVector3.scale(
            line,
            AutoMovieEngineVector3.dot(side, line) / squared,
          ),
        ),
      ) <=
        STRAIGHT * AutoMovieEngineVector3.length(side)
    )
      return null;
    return reach({
      base: [...guides],
      parent,
      target,
      pole: AutoMovieEngineVector3.add(root, side),
    }).rotations;
  };
}

/* A three-link chain's first two links onto the tip's joint, the tip after. */
function prepareReachTip(
  chain: readonly IAutoMovieMotionChain.ILink[],
  side: IAutoMovieVector3,
): (
  parent: IAutoMovieRigidTransform,
  guides: readonly IAutoMovieQuaternion[],
  tip: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  guide?: leggedArticulation.IClosureGuide,
) => IAutoMovieQuaternion[] {
  const bending: ReturnType<typeof prepareBend> = prepareBend(
    [chain[0]!, chain[1]!],
    side,
    chain[2]!.rest.position,
  );
  const advanceFirst: ReturnType<typeof prepareAdvance> = prepareAdvance(
    chain[0]!.rest,
  );
  const advanceSecond: ReturnType<typeof prepareAdvance> = prepareAdvance(
    chain[1]!.rest,
  );
  return (
    parent: IAutoMovieRigidTransform,
    guides: readonly IAutoMovieQuaternion[],
    tip: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
    guide?: leggedArticulation.IClosureGuide,
  ): IAutoMovieQuaternion[] => {
    const first: IAutoMovieRigidTransform = advanceFirst(parent, guides[0]!);
    const rotations: IAutoMovieQuaternion[] = [...guides];
    const pair: readonly IAutoMovieQuaternion[] | null = bending(
      [guides[0]!, guides[1]!],
      parent,
      first.position,
      tip,
      guide?.bend,
    );
    if (pair !== null) {
      rotations[0] = pair[0]!;
      rotations[1] = pair[1]!;
    }
    const carried: IAutoMovieRigidTransform = advanceSecond(
      advanceFirst(parent, rotations[0]!),
      rotations[1]!,
    );
    rotations[2] = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.inverse(
          AutoMovieEngineQuaternion.multiply(
            carried.rotation,
            chain[2]!.rest.rotation,
          ),
        ),
        rotation,
      ),
    );
    return rotations;
  };
}

/*
 * The inverse right Jacobian of the rotation exponential applied to a vector:
 * the tangent rate at `phi` whose exponential turns with body angular velocity
 * `rate` (J. Sola, J. Deray and D. Atchuthan, "A micro Lie theory for state
 * estimation in robotics", 2018, eq. 145).
 */
function inverseRightJacobian(
  phi: IAutoMovieVector3,
  rate: IAutoMovieVector3,
): IAutoMovieVector3 {
  const angle: number = Math.hypot(phi.x, phi.y, phi.z);
  const once: IAutoMovieVector3 = AutoMovieEngineVector3.cross(phi, rate);
  const twice: IAutoMovieVector3 = AutoMovieEngineVector3.cross(phi, once);
  const second: number =
    angle < 1e-4
      ? 1 / 12 + (angle * angle) / 720
      : 1 / (angle * angle) -
        (1 + Math.cos(angle)) / (2 * angle * Math.sin(angle));
  return {
    x: rate.x + once.x / 2 + second * twice.x,
    y: rate.y + once.y / 2 + second * twice.y,
    z: rate.z + once.z / 2 + second * twice.z,
  };
}
