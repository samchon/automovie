import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_REACH } from "../../internal/arm-trajectory/kinematics/HUMAN_ARM_TRAJECTORY_REACH";
import type { HumanArmSegment } from "../../internal/arm-shape/HumanArmSegment";
import {
  type IPlacedHumanArmColliders,
  prepareFixedArmCollisionSolid,
  prepareHumanArmShapeGap,
  prepareHumanArmColliderReaders,
} from "../../internal/arm-shape/HumanArmShapes";
import type { HumanArmTrajectoryBox } from "../../internal/arm-trajectory/clearance/HumanArmTrajectoryBox";
import type { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import { HumanArmTrajectoryOverlap } from "./HumanArmTrajectoryOverlap";
import type { IHumanArmExcess } from "../../internal/arm-trajectory/solver/IHumanArmExcess";
import type { IHumanArmTrajectoryLinksLink } from "../../internal/arm-trajectory/kinematics/IHumanArmTrajectoryLinksLink";
import { humanArmTrajectoryBoxGap } from "../../internal/arm-trajectory/clearance/humanArmTrajectoryBoxGap";
import { humanArmTrajectoryProbeBox } from "../../internal/arm-trajectory/clearance/humanArmTrajectoryProbeBox";
import { humanArmTrajectoryShapeBox } from "../../internal/arm-trajectory/clearance/humanArmTrajectoryShapeBox";
import { noteHumanArmExcess } from "../../internal/arm-trajectory/solver/noteHumanArmExcess";
import { noteHumanArmExcessExact } from "../../internal/arm-trajectory/solver/noteHumanArmExcessExact";
import { prepareHumanArmShapeBoxDistance } from "../../internal/arm-shape/prepareHumanArmShapeBoxDistance";
import { prepareHumanArmTrajectoryLinks } from "../../internal/arm-trajectory/kinematics/prepareHumanArmTrajectoryLinks";
import { prepareHumanContactFreedomHeld } from "../../internal/contact-freedom/prepareHumanContactFreedomHeld";
import { prepareHumanContactFreedomPoint } from "../../internal/contact-freedom/prepareHumanContactFreedomPoint";
import { prepareHumanLinkCertificateCertify } from "../../internal/limb-chain-placement/prepareHumanLinkCertificateCertify";
import { readHumanArmExcessBucket } from "../../internal/arm-trajectory/solver/readHumanArmExcessBucket";

/*
 * What the arm trajectory reads at one waypoint (`HumanArmTrajectoryModel`):
 * each segment's deepest collider probe against the body and another body, the
 * body's corners against the arm's own colliders (the audit reads every pair
 * both ways), each arm's against the other arm, each site's current placement,
 * and the small rotation readings the objective and its model share. The trajectory
 * between read waypoints is the sweeps' (`HumanArmTrajectorySweep`).
 */
export namespace HumanArmTrajectoryPairs {
  /*
   * A segment's deepest probe in one shape: `short` is how far, millimetres, it
   * lies below what it may (negative when clear).
   */
  export interface IPair {
    /*
     * The segment's deepest probe.
     */
    probe: number;

    /*
     * The shape, by index in the frame.
     */
    shape: number;

    /*
     * How far the probe lies below what it may, millimetres.
     */
    short: number;

    /*
     * Whether the pair is a declared rest (`HumanArmTrajectoryModel.IRest`).
     */
    rested: boolean;
  }

  /*
   * A site where an iterate puts it: its point, normal and rotation, its
   * touched collider's distance, and the segment it rides on.
   */
  export interface ILocated {
    /*
     * The site's world point.
     */
    point: IAutoMovieVector3;

    /*
     * The touched collider's outward normal at the point; none for a site on
     * nothing.
     */
    normal?: IAutoMovieVector3;

    /*
     * The hand's world rotation on the site; free when absent.
     */
    rotation?: IAutoMovieQuaternion;

    /*
     * The touched collider.
     */
    shape?: IAutoMovieMotionHumanArmGeometry.IShape;

    /*
     * The fixed site's prepared signed height in metres, when available.
     */
    height?: number;

    /*
     * A world point's signed distance to the touched collider, metres; zero
     * without a surface.
     */
    gap: (p: IAutoMovieVector3) => number;

    /*
     * The touched collider's world normal, the site's fallback without one, or
     * zero for a surface-free grip.
     */
    normalAt: (p: IAutoMovieVector3) => IAutoMovieVector3;

    /*
     * The other arm's segment the site rides on, and that segment's origin.
     */
    on?: ILocatedOn;
  }

  /*
   * The three world axes.
   */
  export const AXES: readonly IAutoMovieVector3[] = [
    { x: 1, y: 0, z: 0 },
    { x: 0, y: 1, z: 0 },
    { x: 0, y: 0, z: 1 },
  ];

  /*
   * Two unit directions across a normal.
   * Parameter n: The unit normal.
   * Returns: Two unit directions perpendicular to it and to each other.
   */
  export function tangents(
    n: IAutoMovieVector3,
  ): [IAutoMovieVector3, IAutoMovieVector3] {
    const helper: IAutoMovieVector3 =
      Math.abs(n.x) < 0.9 ? { x: 1, y: 0, z: 0 } : { x: 0, y: 1, z: 0 };
    const t1: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.cross(n, helper),
    );
    return [t1, AutoMovieEngineVector3.cross(n, t1)];
  }

  /*
   * Each segment's deepest collider probe against each shape near it at a
   * waypoint, the tangle audit's pairs: by the audit part the probe belongs to
   * and the shape, a pair the audit does not read (one part, or two that share
   * a joint) left out.
   *
   * Each part is read against a shape first as one link pair
   * (`HumanArmTrajectoryLinks`, `HumanAuditModel.certify`). Separated boxes
   * certify clearance before GJK reads the part's solids. A pair clear by more than the cut is
   * left unread with that bound, its probes never read. The pairs left are read
   * probe by probe, each probe's distance bounded first by the shape's bounding
   * sphere and the hull's box, and read exactly only where those bounds could
   * not settle it (branch and bound). This is the discrete reading at the
   * waypoint, trajopt's per-timestep contact; the trajectory between waypoints is
   * read by the sweeps (`HumanArmTrajectorySweep.links`), each frame step its
   * own reading, so every reading has its own row.
   * Parameter c: The context.
   * Parameter a: The arm.
   * Parameter cut: How far short of its bound a pair may be left unread,
   * millimetres (`CUT` where the reading's users need no more; negative, how
   * little past it, for a reader that refuses only past a slack); every pair
   * in reach is read when absent.
   * Returns: The preparation by the waypoint, whose reader gives the pairs by
   * part and shape at the arm placed there. Its `stop` is a predicate on an
   * established depth that can only stay true as the pair grows deeper, for a
   * reader that needs one rejecting witness, and the pairs run through the
   * first such witness if any; its `excess` receives every bound the reading
   * settles a probe by (`IHumanArmExcess`), complete where `stop` never fires.
   * ://doi.org/10.1177/0278364914528132
   * @see https://doi.org/10.1177/0278364914528132
   */
  export function prepareDeepest(
    c: HumanArmTrajectoryModel.IContext,
    a: number,
    cut: number = Infinity,
  ): (
    k: number,
  ) => (
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
    stop?: (short: number) => boolean,
    excess?: IHumanArmExcess,
    colliders?: IPlacedHumanArmColliders,
  ) => IPair[] {
    const floor: number = cut / 1000;
    const certifies: boolean = floor < Infinity;
    const upper: number = readHumanArmExcessBucket(a, "upper");
    const lower: number = readHumanArmExcessBucket(a, "lower");
    const hand: number = readHumanArmExcessBucket(a, "hand");
    const exactAt: (k: number) => (index: number) => boolean =
      HumanArmTrajectoryOverlap.prepareExact(c, a);
    return (
      k: number,
    ): ((
      placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
      stop?: (short: number) => boolean,
      excess?: IHumanArmExcess,
      colliders?: IPlacedHumanArmColliders,
    ) => IPair[]) => {
      const frame: IAutoMovieMotionHumanArmGeometry.IFrame = c.frames[a]![k]!;
      const links: (
        placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
        colliders?: IPlacedHumanArmColliders,
      ) => IHumanArmTrajectoryLinksLink[] = prepareHumanArmTrajectoryLinks(
        c,
        a,
        k,
      );
      const exact: (index: number) => boolean = exactAt(k);
      // A segment no human body carries is read exactly as a solid
      // (`HumanArmTrajectoryOverlap.prepareEmbedded`), unless the hand rests on
      // it, whose contact its probes read.
      const near: readonly INear[] = c.reachable[a]![k]!.flatMap(
        (shape: number): INear[] => {
          if (exact(shape)) return [];
          const s: IAutoMovieMotionHumanArmGeometry.IShape =
            frame.shapes[shape]!;
          return [
            {
              index: shape,
              shape: s,
              box: prepareHumanArmShapeBoxDistance(s),
              bounds: certifies ? humanArmTrajectoryShapeBox(s) : undefined,
              solid: certifies ? prepareFixedArmCollisionSolid(frame, shape) : undefined,
              query: prepareHumanArmShapeGap(frame, shape),
            },
          ];
        },
      );
      return (
        placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
        stop?: (short: number) => boolean,
        excess?: IHumanArmExcess,
        colliders?: IPlacedHumanArmColliders,
      ): IPair[] => {
        const out: IPair[] = [];
        for (const link of links(placed, colliders)) {
          const bucket: number =
        link.owner === "upper" ? upper : link.owner === "lower" ? lower : hand;
          let probeBox: HumanArmTrajectoryBox | undefined;
          for (const { index: shape, shape: s, box, bounds, solid, query } of near) {
            if (frame.related[link.part]?.[s.part] === true) continue;

        // The part's screen: its probes' sphere against the shape's.
            const apart: number =
          AutoMovieEngineVector3.distance(link.centre, s.centre) -
          link.radius -
          s.radius;
            if (apart >= HUMAN_ARM_TRAJECTORY_REACH) {
              note(excess, bucket, -1000 * apart);
              continue;
            }

            const rested: boolean = c.rested(a, k, link.probes[0]!, s.bone);

        // The link pair's certificate: every allowance is no more than zero,
        // so a bound past the cut leaves every probe of the pair beyond it.
            if (bounds !== undefined && !rested) {
              const gap: number = humanArmTrajectoryBoxGap(
                (probeBox ??= humanArmTrajectoryProbeBox(placed, link.probes)),
                bounds,
              );
              const least: number =
            gap > Math.max(0, floor)
              ? gap
              : solid === undefined || link.solids.length === 0
                ? -Infinity
                : prepareHumanLinkCertificateCertify(link.offset)(
                    link.solids,
                    solid(),
                    floor,
                  );
              if (least > floor) {
                const short: number = -1000 * least;
                out.push({
                  probe: link.probes[0]!,
                  shape,
                  short,
                  rested: false,
                });
                note(excess, bucket, -1000 * Math.max(least, apart));
                if (stop?.(short)) return out;
                continue;
              }
            }
        // The pair's deepest probe so far, the last of `out` once there is one.
            let known: IPair | undefined;
            for (const probe of link.probes) {
              const [p, r]: readonly [IAutoMovieVector3, number] =
            placed.probes[probe]!;
              const allowance: number = c.allowed(a, k, probe, shape);

          // Two closed-form lower bounds on the probe's distance to the
          // shape, the tighter kept: the shape's bounding sphere and the
          // hull's box. A probe they show no deeper than the pair's deepest
          // so far is not read exactly: it could not replace it (branch and
          // bound).
              const bound: number =
            1000 *
            (allowance -
              (Math.max(
                AutoMovieEngineVector3.distance(p, s.centre) - s.radius,
                box(p),
              ) -
                r));
              if (known !== undefined && bound <= known.short) continue;
              if (bound < -cut && !rested) {
                note(excess, bucket, bound);
                if (known === undefined) {
                  known = { probe, shape, short: bound, rested: false };
                  out.push(known);
                  if (stop?.(bound)) return out;
                }
                continue;
              }
              const gap: number = query(p, p) - r;
              const short: number = 1000 * (allowance - gap);
              noteExact(excess, bucket, short, gap);
              if (known === undefined || short > known.short) {
                if (known !== undefined) out.pop();
                known = { probe, shape, short, rested };
                out.push(known);
                if (stop?.(short)) return out;
              }
            }
          }
        }
        return out;
      };
    };
  }

  /*
   * A site where an iterate puts it: the base's own for a site that rides
   * nothing; the riding segment's frame carried by its arm's iterate
   * otherwise.
   * Parameter c: The context.
   * Parameter a: The arm whose site it is.
   * Returns: The preparation by the waypoint and its site, whose reader gives
   * the site as placed by a reader of the arms placed at that one waypoint.
   */
  export function prepareLocated(
    c: HumanArmTrajectoryModel.IContext,
    a: number,
  ): (
    k: number,
    site: HumanArmTrajectoryModel.ISite,
  ) => (placed: LocatedPlaced) => ILocated {
    return (
      k: number,
      site: HumanArmTrajectoryModel.ISite,
    ): ((placed: LocatedPlaced) => ILocated) => {
      const where: number = c.touched[a]![k]!;
      if (site.on === undefined) {
        const frame: IAutoMovieMotionHumanArmGeometry.IFrame = c.frames[a]![k]!;
        const shape: IAutoMovieMotionHumanArmGeometry.IShape | undefined =
        where < 0 ? undefined : frame.shapes[where];
        const height: number | undefined = c.siteHeights[a]![k];
      // A contact free to slide (`humanContactFreedomPoint`) is read against
      // its site moved with the hand: every reader of the site's place reads
      // it here, the miss's finite differences included.
        const slides: boolean =
        (site.freedom?.type === "sphere" && site.freedom.round !== undefined) ||
        (site.freedom?.type === "cylinder" && site.freedom.slide !== undefined);
        const normal: IAutoMovieVector3 | undefined = c.normals[a]![k];
        const point: (
        pad: IAutoMovieVector3,
        hand: IAutoMovieQuaternion,
      ) => IAutoMovieVector3 = prepareHumanContactFreedomPoint(
        site.point,
        site.rotation,
        site.freedom,
      );
        const padOf: ReturnType<typeof preparePad> = preparePad(site.contact);
        const distance: AutoMovieEnginePhysics.ISegmentDistance | undefined =
        shape === undefined
          ? undefined
          : AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(shape.shape)(
              shape.pose,
            );
        const normalOf =
        shape === undefined
          ? undefined
          : AutoMovieEnginePhysics.preparePhysicalShapeNormal(shape.shape)(
              shape.pose,
            );
        const fixed: ILocated = {
          point: site.point,
          ...(normal === undefined ? {} : { normal }),
          ...(site.rotation === undefined ? {} : { rotation: site.rotation }),
          ...(shape === undefined ? {} : { shape }),
          ...(height === undefined ? {} : { height }),
          gap: (p: IAutoMovieVector3): number =>
            distance === undefined ? 0 : distance(p, p),
          normalAt: (p: IAutoMovieVector3): IAutoMovieVector3 =>
            normalOf === undefined ? normal! : normalOf(p, normal!),
        };
        return (placed: LocatedPlaced): ILocated => {
          if (!slides) return fixed;
          const own: IAutoMovieMotionHumanArmGeometry.IPlaced = placed(a);
          return { ...fixed, point: point(padOf(own), own.hand) };
        };
      }
      const on: NonNullable<HumanArmTrajectoryModel.ISite["on"]> = site.on;
      const collidersAt: (
      placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
    ) => IAutoMovieMotionHumanArmGeometry.IShape[] =
      prepareHumanArmColliderReaders(c.frames[on.arm]![k]!);
      return (placed: LocatedPlaced): ILocated => {
        const theirs: IAutoMovieMotionHumanArmGeometry.IPlaced = placed(on.arm);
        const [origin, turn]: [IAutoMovieVector3, IAutoMovieQuaternion] =
      on.owner === "upper"
        ? [theirs.shoulder, theirs.upper]
        : on.owner === "lower"
          ? [theirs.elbow, theirs.lower]
          : [theirs.wrist, theirs.hand];
        const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          origin,
          AutoMovieEngineQuaternion.rotateVector(turn, on.point),
        );
        const rotation: ILocatedRotation =
      on.rotation === undefined
        ? {}
        : { rotation: AutoMovieEngineQuaternion.multiply(turn, on.rotation) };
    // A grip on an object both hands hold touches no surface of the other
    // arm: the contact is held to the point on every axis, a closed chain.
        if (on.normal === undefined)
      return {
        point,
        ...rotation,
        gap: (): number => 0,
        normalAt: (): IAutoMovieVector3 => ({ x: 0, y: 0, z: 0 }),
        on: { arm: on.arm, owner: on.owner, origin },
      };
        const shape: IAutoMovieMotionHumanArmGeometry.IShape | undefined =
      where < 0 ? undefined : collidersAt(theirs)[where];
        const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
          turn,
          on.normal,
        );
        const distance: AutoMovieEnginePhysics.ISegmentDistance | undefined =
      shape === undefined
        ? undefined
        : AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(shape.shape)(
            shape.pose,
          );
        const normalOf =
      shape === undefined
        ? undefined
        : AutoMovieEnginePhysics.preparePhysicalShapeNormal(shape.shape)(
            shape.pose,
          );
        return {
          point,
          normal,
          ...rotation,
          ...(shape === undefined ? {} : { shape }),
          gap: (p: IAutoMovieVector3): number =>
            distance === undefined ? 0 : distance(p, p),
          normalAt: (p: IAutoMovieVector3): IAutoMovieVector3 =>
            normalOf === undefined ? normal : normalOf(p, normal),
          on: { arm: on.arm, owner: on.owner, origin },
        };
      };
    };
  }

  /*
   * A hand's contact point in the world.
   * Parameter contact: The contact in the hand's frame from the wrist.
   * Returns: The reader of the point at the arm placed.
   */
  export function preparePad(
    contact: IAutoMovieVector3,
  ): (placed: Pick<IAutoMovieMotionHumanArmGeometry.IPlaced, "wrist" | "hand">) => IAutoMovieVector3 {
    return (
      placed: Pick<IAutoMovieMotionHumanArmGeometry.IPlaced, "wrist" | "hand">,
    ): IAutoMovieVector3 =>
      AutoMovieEngineVector3.add(
        placed.wrist,
        AutoMovieEngineQuaternion.rotateVector(placed.hand, contact),
      );
  }

  /*
   * The angle between two rotations.
   * Parameter a: One rotation.
   * Parameter b: The other.
   * Returns: Degrees, in [0, 180].
   */
  export function angle(
    a: IAutoMovieQuaternion,
    b: IAutoMovieQuaternion,
  ): number {
    const dot: number = Math.abs(a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w);
    return (2 * Math.acos(Math.min(1, dot)) * 180) / Math.PI;
  }

  /*
   * The rotation a site holds the hand to at a waypoint: the site's asked
   * rotation where it stands (`ILocated.rotation`, else the site's own),
   * turned by the hand's free turns (`HumanArmTrajectoryModel.ISite.freedom`,
   * `humanContactFreedomHeld`). None for a site that asks no rotation.
   * Parameter site: The site.
   * Returns: The reader of the rotation at the site as placed and the hand's
   * world rotation.
   */
  export function prepareHeld(
    site: HumanArmTrajectoryModel.ISite,
  ): (
    located: ILocated,
    hand: IAutoMovieQuaternion,
  ) => IAutoMovieQuaternion | undefined {
    const turned: ReturnType<typeof prepareHumanContactFreedomHeld> =
      prepareHumanContactFreedomHeld(site.freedom);
    return (
      located: ILocated,
      hand: IAutoMovieQuaternion,
    ): IAutoMovieQuaternion | undefined => {
      const asked: IAutoMovieQuaternion | undefined =
        located.rotation ?? site.rotation;
      return asked === undefined ? undefined : turned(asked, hand);
    };
  }

  /*
   * The rotation vector of `conj(a) b`: the axis scaled by the angle.
   * Parameter a: The rotation measured from.
   * Parameter b: The rotation measured to.
   * Returns: Degrees along the axis.
   */
  export function rotationVector(
    a: IAutoMovieQuaternion,
    b: IAutoMovieQuaternion,
  ): IAutoMovieVector3 {
    let q: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      AutoMovieEngineQuaternion.inverse(a),
      b,
    );
    if (q.w < 0) q = { x: -q.x, y: -q.y, z: -q.z, w: -q.w };
    const s: number = Math.hypot(q.x, q.y, q.z);
    if (s < 1e-12) return { x: 0, y: 0, z: 0 };
    const theta: number = (2 * Math.atan2(s, q.w) * 180) / Math.PI;
    return { x: (q.x / s) * theta, y: (q.y / s) * theta, z: (q.z / s) * theta };
  }
}

/*
 * Note a bound a probe is settled by in a receiver's bucket, the receiver
 * absent when no one asks.
 */
function note(
  into: IHumanArmExcess | undefined,
  at: number,
  value: number,
): void {
  if (into !== undefined)
    into.values[at] = noteHumanArmExcess(into.values[at]!, value);
}

/*
 * Note an exact reading's bound the same way.
 */
function noteExact(
  into: IHumanArmExcess | undefined,
  at: number,
  short: number,
  gap: number,
): void {
  if (into !== undefined)
    into.values[at] = noteHumanArmExcessExact(into.values[at]!, short, gap);
}

/*
 * A shape near an arm at a waypoint, with what its readings are prepared by.
 */
interface INear {
  index: number;
  shape: IAutoMovieMotionHumanArmGeometry.IShape;
  box: (p: IAutoMovieVector3) => number;
  bounds: HumanArmTrajectoryBox | undefined;
  solid: ReturnType<typeof prepareFixedArmCollisionSolid> | undefined;
  query: ReturnType<typeof prepareHumanArmShapeGap>;
}

/*
 * The record of `ILocatedRotation`'s site.
 */
type ILocatedRotation = { rotation?: IAutoMovieQuaternion };

/*
 * The alternatives of `LocatedPlaced`'s site.
 */
type LocatedPlaced = (arm: number) => IAutoMovieMotionHumanArmGeometry.IPlaced;

/*
 * The record of `ILocatedOn`'s site.
 */
type ILocatedOn = {
  /*
   * Index of the arm carrying the site at this waypoint.
   */
  arm: number;

  /*
   * Its rigid segment carrying the site.
   */
  owner: HumanArmSegment;

  /*
   * That segment's actual world origin, metres.
   */
  origin: IAutoMovieVector3;
};
