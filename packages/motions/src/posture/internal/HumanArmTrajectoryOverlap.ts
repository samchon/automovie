import {
  AutoMovieEnginePhysics,
  type AutoMovieEnginePhysicsGjkTypes,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMoviePhysicalShapePairContact,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanArmShapeBox } from "./HumanArmShapeBox";
import { HumanArmShapes } from "./HumanArmShapes";
import { HumanArmTrajectoryClusters } from "./HumanArmTrajectoryClusters";
import { HumanArmTrajectoryExcess } from "./HumanArmTrajectoryExcess";
import { HumanArmTrajectoryLinks } from "./HumanArmTrajectoryLinks";
import type { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import { HumanArmTrajectoryShapeOwners } from "./HumanArmTrajectoryShapeOwners";
import { HumanArmTrajectoryTerms } from "./HumanArmTrajectoryTerms";
import { HumanLinkCertificate } from "./HumanLinkCertificate";
import { humanShapeFramingSphere } from "./HumanShapeFraming";
import type { HumanArmTrajectoryShapeOwnersOwner } from "./HumanArmTrajectoryShapeOwnersOwner";
import { reachesHumanArmCluster } from "./HumanArmTrajectoryClusters";
import type { IHumanArmTrajectoryClustersCluster } from "./IHumanArmTrajectoryClustersCluster";

/*
 * Collision pairs against moving arm colliders: the two solved arms against
 * each other, the body's corners inside an arm, and the external solids read
 * exactly against it.
 * HumanArmTrajectoryPairs exposes these readings alongside the forward pairs.
 */
export namespace HumanArmTrajectoryOverlap {
  /*
   * An arm's deepest probe in a collider shape of the other arm, read the same
   * way.
   */
  export interface ICrossing {
    /*
     * The arm whose probe it is.
     */
    a: number;
    /*
     * The arm's deepest probe.
     */
    probe: number;
    /*
     * The other arm's shape, placed.
     */
    shape: IAutoMovieMotionHumanArmGeometry.IShape;
    /*
     * The other arm's segment the shape rides on.
     */
    owner: CrossingOwner;
    /*
     * The shape's bone.
     */
    bone: string;
    /*
     * How far the probe lies below what it may, millimetres.
     */
    short: number;
    /*
     * Whether the pair is a declared rest.
     */
    rested: boolean;
  }

  /*
   * A corner of the body (`HumanArmGeometry.IFrame.body`), or an external
   * solid (`exact`), inside a collider shape of the arm, read the same way.
   */
  export interface IEmbedded {
    /*
     * The corner's index in the frame's body corners; for an external solid,
     * the frame's corner count plus the solid's index in the frame's shapes.
     */
    corner: number;
    /*
     * The point the arm's shape keeps clear of, world metres: the corner, or
     * the external solid's witness of the two solids' convex distance, its
     * point deepest in the arm's shape or nearest it.
     */
    point: IAutoMovieVector3;
    /*
     * The arm's shape, placed.
     */
    shape: IAutoMovieMotionHumanArmGeometry.IShape;
    /*
     * The shape's index among the arm's colliders
     * (`HumanArmGeometry.colliders`).
     */
    index: number;
    /*
     * The arm's segment the shape rides on.
     */
    owner: EmbeddedOwner;
    /*
     * The corner's bone.
     */
    bone: string;
    /*
     * How far the corner lies below what it may, millimetres.
     */
    short: number;
    /*
     * Whether the pair is a declared rest.
     */
    rested: boolean;
  }

  /*
   * Each arm's deepest collider probe against each of the other arm's collider
   * shapes at a waypoint, by the probe's segment and the shape.
   *
   * Each audit part of an arm is read against a shape of the other first as one
   * link pair (`HumanAuditModel.certify`); a pair certified clear past the cut
   * is left unread with that bound, and the pairs left are read probe by probe,
   * each bounded first as `HumanArmTrajectoryPairs.deepest` bounds its probes.
   * Parameter c: The context.
   * Parameter k: The waypoint.
   * Parameter first: The first arm placed there.
   * Parameter second: The second arm placed there.
   * Parameter cut: How far short of its bound a pair may be left unread,
   * millimetres (`HumanArmTrajectoryPairs.CUT` where the reading's users need
   * no more); every pair in reach is read when absent.
   * Parameter excess: Receives every bound the reading settles a probe by
   * (`HumanArmTrajectoryExcess`).
   * Returns: The pairs by arm, segment and shape.
   */
  export function crossing(
    c: HumanArmTrajectoryModel.IContext,
    k: number,
    first: IAutoMovieMotionHumanArmGeometry.IPlaced,
    second: IAutoMovieMotionHumanArmGeometry.IPlaced,
    cut: number = Infinity,
    excess?: HumanArmTrajectoryExcess.IExcess,
  ): Map<string, ICrossing> {
    const out: Map<string, ICrossing> = new Map();
    const placed: IAutoMovieMotionHumanArmGeometry.IPlaced[] = [first, second];
    const floor: number = cut / 1000;
    const certifies: boolean = floor < Infinity;
    for (let a: number = 0; a < 2; ++a) {
      const other: HumanArmShapes.IPlacedColliders = HumanArmShapes.placedColliders(
        c.frames[1 - a]![k]!,
        placed[1 - a]!,
      );
      const theirs: readonly IAutoMovieMotionHumanArmGeometry.IShape[] =
        other.shapes;
      const owners: readonly HumanArmTrajectoryShapeOwnersOwner[] =
        HumanArmTrajectoryShapeOwners(c.frames[1 - a]![k]!.colliders);

      // Each segment's sphere is screened against each shape before its probes.
      const frame: IAutoMovieMotionHumanArmGeometry.IFrame = c.frames[a]![k]!;
      const own: IAutoMovieMotionHumanArmGeometry.IPlaced = placed[a]!;
      const centres: Record<
        HumanArmTrajectoryShapeOwnersOwner,
        IAutoMovieVector3
      > = {
        upper: AutoMovieEngineVector3.add(
          own.shoulder,
          AutoMovieEngineQuaternion.rotateVector(
            own.upper,
            frame.bounds.upper.centre,
          ),
        ),
        lower: AutoMovieEngineVector3.add(
          own.elbow,
          AutoMovieEngineQuaternion.rotateVector(
            own.lower,
            frame.bounds.lower.centre,
          ),
        ),
        hand: AutoMovieEngineVector3.add(
          own.wrist,
          AutoMovieEngineQuaternion.rotateVector(
            own.hand,
            frame.bounds.hand.centre,
          ),
        ),
      };
      // How far each segment's sphere stands from each shape's.
      function gaps(owner: HumanArmTrajectoryShapeOwnersOwner): number[] {
        return theirs.map(
          (shape: IAutoMovieMotionHumanArmGeometry.IShape): number =>
            AutoMovieEngineVector3.length(
              AutoMovieEngineVector3.subtract(centres[owner], shape.centre),
            ) -
            shape.radius -
            frame.bounds[owner].radius,
        );
      }
      const spaced: Record<HumanArmTrajectoryShapeOwnersOwner, number[]> = {
        upper: gaps("upper"),
        lower: gaps("lower"),
        hand: gaps("hand"),
      };
      function near(owner: HumanArmTrajectoryShapeOwnersOwner): boolean[] {
        return spaced[owner].map((gap: number): boolean => gap < HumanArmTrajectoryTerms.REACH);
      }
      const screened: Record<HumanArmTrajectoryShapeOwnersOwner, boolean[]> = {
        upper: near("upper"),
        lower: near("lower"),
        hand: near("hand"),
      };
      const solids: (AutoMovieEnginePhysicsGjkTypes.ISolid | undefined)[] =
        theirs.map((_shape, i) =>
          certifies &&
          (screened.upper[i] || screened.lower[i] || screened.hand[i])
            ? other.solid(i)
            : undefined,
        );
      for (const link of HumanArmTrajectoryLinks(c, a, k, own)) {
        const mine: boolean[] = screened[link.owner];
        const segment: HumanArmTrajectoryModel.Segment = HumanArmShapes.segment(frame, link.probes[0]!);
        theirs.forEach(
          (shape: IAutoMovieMotionHumanArmGeometry.IShape, i: number): void => {
            if (!mine[i]) {
              HumanArmTrajectoryExcess.note(
                excess,
                HumanArmTrajectoryExcess.CROSSING,
                -1000 * spaced[link.owner][i]!,
              );
              return;
            }
            // The two arms' segments on one grasped object meet by design
            // on the hold, and keep that depth only by the reach's share as
            // the hands close on it and part from it.
            const grip: number | undefined = c.grasped(
              a,
              k,
              segment,
              owners[i] === "upper"
                ? "upperArm"
                : owners[i] === "lower"
                  ? "lowerArm"
                  : "hand",
              i,
            );
            if (grip === Infinity) return;
            const key: string = `${a}|${segment}|${i}`;
            const rested: boolean = c.rested(a, k, link.probes[0]!, shape.bone);

            // The link pair's certificate: every allowance is no more than
            // zero, so a bound past the cut leaves every probe beyond it.
            if (certifies && !rested && link.solids.length !== 0) {
              const least: number = HumanLinkCertificate.certify(
                link.solids,
                link.offset,
                solids[i]!,
                floor,
              );
              if (least > floor) {
                if (!out.has(key))
                  out.set(key, {
                    a,
                    probe: link.probes[0]!,
                    shape,
                    owner: owners[i]!,
                    bone: shape.bone,
                    short: -1000 * least,
                    rested: false,
                  });
                HumanArmTrajectoryExcess.note(
                  excess,
                  HumanArmTrajectoryExcess.CROSSING,
                  -1000 * Math.max(least, spaced[link.owner][i]!),
                );
                return;
              }
            }
            for (const probe of link.probes) {
              const [p, r]: readonly [IAutoMovieVector3, number] =
                own.probes[probe]!;
              const apart: number =
                AutoMovieEngineVector3.length(
                  AutoMovieEngineVector3.subtract(p, shape.centre),
                ) -
                shape.radius -
                r;
              if (apart >= HumanArmTrajectoryTerms.REACH) {
                HumanArmTrajectoryExcess.note(
                  excess,
                  HumanArmTrajectoryExcess.CROSSING,
                  -1000 * apart,
                );
                continue;
              }
              const known: ICrossing | undefined = out.get(key);
              const allowance: number = c.between(a, k, probe, i) - (grip ?? 0);

              // Bounded as `deepest`: the bounding sphere and the hull's box
              // bound the distance from below, and a probe they show no
              // deeper than the pair's deepest so far is not read exactly.
              const bound: number =
                1000 *
                (allowance - Math.max(apart, HumanArmShapeBox(shape, p) - r));
              if (known !== undefined && bound <= known.short) continue;
              if (bound < -cut && !rested) {
                HumanArmTrajectoryExcess.note(
                  excess,
                  HumanArmTrajectoryExcess.CROSSING,
                  bound,
                );
                if (known === undefined)
                  out.set(key, {
                    a,
                    probe,
                    shape,
                    owner: owners[i]!,
                    bone: shape.bone,
                    short: bound,
                    rested: false,
                  });
                continue;
              }
              const distance: number =
                AutoMovieEnginePhysics.physicalShapeSegmentDistance(
                  shape.pose,
                  shape.shape,
                  p,
                  p,
                );
              const short: number = 1000 * (allowance - (distance - r));
              HumanArmTrajectoryExcess.exact(
                excess,
                HumanArmTrajectoryExcess.CROSSING,
                short,
                distance - r,
              );
              if (known === undefined || short > known.short)
                out.set(key, {
                  a,
                  probe,
                  shape,
                  owner: owners[i]!,
                  bone: shape.bone,
                  short,
                  rested,
                });
            }
          },
        );
      }
    }
    return out;
  }

  /*
   * Each body or external part's deepest corner inside each of the arm's own
   * collider shapes at a waypoint, the reverse of the forward pair reading. The
   * tangle audit reads every pair both ways and takes the deeper; only own-body
   * parts sharing a joint are excluded.
   *
   * An own-body part is read against an arm shape first as one link pair
   * (`HumanAuditModel.certify`); a pair certified clear past the cut is left
   * unread with that bound, and only the pairs left read their corners, each
   * bounded first as `HumanArmTrajectoryPairs.deepest` bounds its probes.
   * Parameter c: The context.
   * Parameter a: The arm.
   * Parameter k: The waypoint.
   * Parameter placed: The arm placed there.
   * Parameter cut: How far short of its bound a pair may be left unread,
   * millimetres (`HumanArmTrajectoryPairs.CUT` where the reading's users need
   * no more; negative, how little past it, for a reader that refuses only
   * past a slack); every pair in reach is read when absent.
   * Parameter excess: Receives every bound the reading settles a corner or an
   * external solid by (`HumanArmTrajectoryExcess`).
   * Returns: The pairs by body part and arm shape.
   */
  export function embedded(
    c: HumanArmTrajectoryModel.IContext,
    a: number,
    k: number,
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
    cut: number = Infinity,
    excess?: HumanArmTrajectoryExcess.IExcess,
  ): Map<number, IEmbedded> {
    const frame: IAutoMovieMotionHumanArmGeometry.IFrame = c.frames[a]![k]!;
    const out: Map<number, IEmbedded> = new Map();
    const own: HumanArmShapes.IPlacedColliders = HumanArmShapes.placedColliders(frame, placed);
    const mine: readonly IAutoMovieMotionHumanArmGeometry.IShape[] = own.shapes;
    const owners: readonly HumanArmTrajectoryShapeOwnersOwner[] =
      HumanArmTrajectoryShapeOwners(frame.colliders);
    const model: IAutoMovieMotionHumanAuditTangleModel.IModel =
      c.setups[a]!.body.tangle;
    const floor: number = cut / 1000;
    const certifies: boolean = floor < Infinity;
    const solids: AutoMovieEnginePhysicsGjkTypes.ISolid[] = certifies
      ? mine.map((_shape, i) => own.solid(i))
      : [];
    // Each shape's bucket of the margin (`excess`): its segment's.
    const held: number[] = owners.map(
      (owner: HumanArmTrajectoryShapeOwnersOwner): number =>
        HumanArmTrajectoryExcess.bucket(a, owner),
    );
    // Each segment's sphere screens the corners before its shapes.
    const centres: Record<
      HumanArmTrajectoryShapeOwnersOwner,
      IAutoMovieVector3
    > = {
      upper: AutoMovieEngineVector3.add(
        placed.shoulder,
        AutoMovieEngineQuaternion.rotateVector(
          placed.upper,
          frame.bounds.upper.centre,
        ),
      ),
      lower: AutoMovieEngineVector3.add(
        placed.elbow,
        AutoMovieEngineQuaternion.rotateVector(
          placed.lower,
          frame.bounds.lower.centre,
        ),
      ),
      hand: AutoMovieEngineVector3.add(
        placed.wrist,
        AutoMovieEngineQuaternion.rotateVector(
          placed.hand,
          frame.bounds.hand.centre,
        ),
      ),
    };
    function visit(
      corner: IAutoMovieMotionHumanArmGeometry.IFrame["body"][number],
      i: number,
      certified: readonly (number | undefined)[],
    ): void {
      const gap: Record<HumanArmTrajectoryShapeOwnersOwner, number> = {
        upper:
          AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(corner.point, centres.upper),
          ) - frame.bounds.upper.radius,
        lower:
          AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(corner.point, centres.lower),
          ) - frame.bounds.lower.radius,
        hand:
          AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(corner.point, centres.hand),
          ) - frame.bounds.hand.radius,
      };
      const close: Record<HumanArmTrajectoryShapeOwnersOwner, boolean> = {
        upper: gap.upper < HumanArmTrajectoryTerms.REACH,
        lower: gap.lower < HumanArmTrajectoryTerms.REACH,
        hand: gap.hand < HumanArmTrajectoryTerms.REACH,
      };
      // A segment's sphere screens its probes, not its shapes: a shape
      // stands off the corner by the sphere's gap less how far the segment's
      // shapes reach past its sphere.
      if (excess !== undefined)
        for (const owner of OWNERS)
          if (!close[owner])
            HumanArmTrajectoryExcess.note(
              excess,
              HumanArmTrajectoryExcess.bucket(a, owner),
              -1000 * (gap[owner] - fixed.overhang[owner]),
            );
      if (!close.upper && !close.lower && !close.hand) return;
      mine.forEach(
        (shape: IAutoMovieMotionHumanArmGeometry.IShape, j: number): void => {
          if (!close[owners[j]!]) return;
          const apart: number =
            AutoMovieEngineVector3.length(
              AutoMovieEngineVector3.subtract(corner.point, shape.centre),
            ) - shape.radius;
          if (apart >= HumanArmTrajectoryTerms.REACH) {
            HumanArmTrajectoryExcess.note(excess, held[j]!, -1000 * apart);
            return;
          }
          if (frame.related[corner.part]?.[shape.part] === true) return;
          const key: number = corner.part * mine.length + j;
          const own: EmbeddedVisitOwn =
            owners[j] === "upper"
              ? "upperArm"
              : owners[j] === "lower"
                ? "lowerArm"
                : "hand";
          const rested: boolean = c.lying(a, k, own, corner.bone);

          const least: number | undefined = rested ? undefined : certified[j];
          if (least !== undefined && least > floor) {
            if (!out.has(key))
              out.set(key, {
                corner: i,
                point: corner.point,
                shape,
                index: j,
                owner: owners[j]!,
                bone: corner.bone,
                short: -1000 * least,
                rested: false,
              });
            HumanArmTrajectoryExcess.note(
              excess,
              held[j]!,
              -1000 * Math.max(least, apart),
            );
            return;
          }
          const known: IEmbedded | undefined = out.get(key);
          const allowance: number = c.inside(a, k, i, j);

          // Bounded as `deepest`: the bounding sphere and the hull's box
          // bound the distance from below, and a corner they show no deeper
          // than the pair's deepest so far is not read exactly.
          const bound: number =
            1000 *
            (allowance -
              Math.max(apart, HumanArmShapeBox(shape, corner.point)));
          if (known !== undefined && bound <= known.short) return;
          if (bound < -cut && !rested) {
            HumanArmTrajectoryExcess.note(excess, held[j]!, bound);
            if (known === undefined)
              out.set(key, {
                corner: i,
                point: corner.point,
                shape,
                index: j,
                owner: owners[j]!,
                bone: corner.bone,
                short: bound,
                rested: false,
              });
            return;
          }
          const distance: number =
            AutoMovieEnginePhysics.physicalShapeSegmentDistance(
              shape.pose,
              shape.shape,
              corner.point,
              corner.point,
            );
          const short: number = 1000 * (allowance - distance);
          HumanArmTrajectoryExcess.exact(excess, held[j]!, short, distance);
          if (known === undefined || short > known.short) {
            out.set(key, {
              corner: i,
              point: corner.point,
              shape,
              index: j,
              owner: owners[j]!,
              bone: corner.bone,
              short,
              rested,
            });
          }
        },
      );
    }

    // Each external solid the arm does not rest on, read exactly against each
    // of the arm's shapes by the two solids' convex distance
    // (`AutoMovieEnginePhysics.shapePairContact`, GJK and its penetration
    // depth), with no corner to pass between: the pair keeps its deepest
    // solid of the part. A rigid solid keeps its exact surface; another may
    // take a skin's depth, none where the segment is declared to lie on it;
    // a part the segment declares pressed on it (a pinch's pads on the
    // support under a small item) may sink to its declared depth either way.
    frame.shapes.forEach(
      (s: IAutoMovieMotionHumanArmGeometry.IShape, index: number): void => {
        if (!exact(c, a, k, s)) return;
        mine.forEach(
          (shape: IAutoMovieMotionHumanArmGeometry.IShape, j: number): void => {
            const apart: number =
              AutoMovieEngineVector3.distance(s.centre, shape.centre) -
              s.radius -
              shape.radius;
            if (apart >= HumanArmTrajectoryTerms.REACH) {
              HumanArmTrajectoryExcess.note(excess, held[j]!, -1000 * apart);
              return;
            }
            const key: number = s.part * mine.length + j;
            const own: EmbeddedVisitOwn =
              owners[j] === "upper"
                ? "upperArm"
                : owners[j] === "lower"
                  ? "lowerArm"
                  : "hand";
            const rested: boolean = c.lying(a, k, own, s.bone);
            const allowance: number = Math.min(
              s.rigid === true || rested ? 0 : -HumanArmTrajectoryTerms.DEPTH,
              s.pressed !== undefined &&
                s.pressed.bones.includes(shape.bone as AutoMovieHumanoidBone)
                ? -s.pressed.depth
                : 0,
            );
            const known: IEmbedded | undefined = out.get(key);
            const corner: number = frame.body.length + index;

            // The bounding spheres bound the distance from below, as the
            // corners' screen does.
            const bound: number = 1000 * (allowance - apart);
            if (known !== undefined && bound <= known.short) return;
            if (bound < -cut && !rested) {
              HumanArmTrajectoryExcess.note(excess, held[j]!, bound);
              if (known === undefined)
                out.set(key, {
                  corner,
                  point: s.centre,
                  shape,
                  index: j,
                  owner: owners[j]!,
                  bone: s.bone,
                  short: bound,
                  rested: false,
                });
              return;
            }
            const contact: IAutoMoviePhysicalShapePairContact =
              AutoMovieEnginePhysics.shapePairContact(
                s.pose,
                s.shape,
                shape.pose,
                shape.shape,
              );
            const short: number = 1000 * (allowance - contact.distance);
            HumanArmTrajectoryExcess.exact(
              excess,
              held[j]!,
              short,
              contact.distance,
            );
            if (known === undefined || short > known.short)
              out.set(key, {
                corner,
                point: contact.pointA,
                shape,
                index: j,
                owner: owners[j]!,
                bone: s.bone,
                short,
                rested,
              });
          },
        );
      },
    );

    // A part's corners all lie within its cluster's sphere, so a cluster
    // whose sphere lies past the reach of every segment's sphere holds no
    // corner any segment's screen keeps (the triangle inequality), and its
    // corners are not read one by one: the bounding-volume hierarchy's
    // first level. The clusters run over the corners in their order, so the
    // corners read and the pairs found are those of a reading of each.
    const fixed: IReverseFrame = reverseFrame(frame);
    for (const cluster of fixed.clusters) {
      if (
        !reachesHumanArmCluster(
          cluster,
          centres.upper,
          frame.bounds.upper.radius,
        ) &&
        !reachesHumanArmCluster(
          cluster,
          centres.lower,
          frame.bounds.lower.radius,
        ) &&
        !reachesHumanArmCluster(
          cluster,
          centres.hand,
          frame.bounds.hand.radius,
        )
      ) {
        // Every corner of the cluster stands at least its sphere's gap from
        // each segment's sphere, less the segment's shapes' overhang.
        if (excess !== undefined)
          for (const owner of OWNERS)
            HumanArmTrajectoryExcess.note(
              excess,
              HumanArmTrajectoryExcess.bucket(a, owner),
              -1000 *
                (AutoMovieEngineVector3.distance(
                  cluster.centre,
                  centres[owner],
                ) -
                  cluster.radius -
                  frame.bounds[owner].radius -
                  fixed.overhang[owner]),
            );
        continue;
      }
      const part: number = frame.body[cluster.start]!.part;
      const certificates: (number | undefined)[] = [];
      if (certifies && part < model.parts.length) {
        const candidates: number[] = mine.flatMap((shape, j) =>
          frame.related[part]?.[shape.part] !== true &&
          reachesHumanArmCluster(
            cluster,
            shape.centre,
            shape.radius,
          )
            ? [j]
            : [],
        );
        if (candidates.length > 0) {
          let body:
            | readonly AutoMovieEnginePhysicsGjkTypes.ISolid[]
            | undefined = fixed.solids.get(part);
          if (body === undefined) {
            const prepared: AutoMovieEnginePhysicsGjkTypes.ISolid[] = [];
            for (const [index, shape] of frame.shapes.entries())
              if (shape.part === part)
                prepared.push(HumanArmShapes.fixedSolid(frame, index));
            fixed.solids.set(part, prepared);
            body = prepared;
          }
          for (const j of candidates)
            if (body.length !== 0)
              certificates[j] = Math.min(
                ...body.map((solid) =>
                  HumanLinkCertificate.certify(
                    [solids[j]!],
                    model.parts[part]!.offset,
                    solid,
                    floor,
                  ),
                ),
              );
        }
      }
      for (let i: number = cluster.start; i < cluster.end; ++i)
        visit(frame.body[i]!, i, certificates);
    }
    return out;
  }

  /*
   * Whether a shape in the arm's way is read exactly as a solid at a
   * waypoint (`IShape.external`, `embedded`): a segment no human body carries
   * that the hand does not rest on there, whose contact the arm's surface
   * probes read (`HumanArmTrajectoryPairs.deepest`); every other shape is read
   * by those probes alone.
   * Parameter c: The context.
   * Parameter a: The arm.
   * Parameter k: The waypoint.
   * Parameter s: The shape.
   * Returns: Whether it is read as a solid.
   */
  export function exact(
    c: HumanArmTrajectoryModel.IContext,
    a: number,
    k: number,
    s: IAutoMovieMotionHumanArmGeometry.IShape,
  ): boolean {
    return s.external === true && !c.frames[a]![k]!.resting.has(s.part);
  }
}

/*
 * Fixed body corners and obstacle supports belong to the prepared waypoint.
 * The moving arm's solids and every candidate certificate are still read live.
 */
interface IReverseFrame {
  clusters: readonly IHumanArmTrajectoryClustersCluster[];
  solids: Map<number, readonly AutoMovieEnginePhysicsGjkTypes.ISolid[]>;
  /*
   * How far each segment's shapes reach past its screening sphere
   * (`IFrame.bounds`, a sphere about its probes), metres; zero where every
   * shape lies inside. A reading's margin (`excess`) reads a corner its
   * sphere screens out that much nearer.
   */
  overhang: Record<HumanArmTrajectoryShapeOwnersOwner, number>;
}

const REVERSE_FRAMES: WeakMap<
  IAutoMovieMotionHumanArmGeometry.IFrame,
  IReverseFrame
> = new WeakMap();

function reverseFrame(
  frame: IAutoMovieMotionHumanArmGeometry.IFrame,
): IReverseFrame {
  const known: IReverseFrame | undefined = REVERSE_FRAMES.get(frame);
  if (known !== undefined) return known;
  const overhang: Record<HumanArmTrajectoryShapeOwnersOwner, number> = {
    upper: 0,
    lower: 0,
    hand: 0,
  };
  for (const collider of frame.colliders)
    for (const shape of collider.shapes) {
      const ball: { centre: IAutoMovieVector3; radius: number } =
        humanShapeFramingSphere(collider.pose, shape);
      const screen: IAutoMovieMotionHumanArmGeometry.IFrameBoundsEntry =
        frame.bounds[collider.owner];
      overhang[collider.owner] = Math.max(
        overhang[collider.owner],
        AutoMovieEngineVector3.distance(ball.centre, screen.centre) +
          ball.radius -
          screen.radius,
      );
    }
  const fixed: IReverseFrame = {
    clusters: HumanArmTrajectoryClusters(frame.body),
    solids: new Map(),
    overhang,
  };
  REVERSE_FRAMES.set(frame, fixed);
  return fixed;
}

/*
 * The arm's segments.
 */
const OWNERS: readonly HumanArmTrajectoryShapeOwnersOwner[] = [
  "upper",
  "lower",
  "hand",
];
/*
 * The alternatives of `EmbeddedVisitOwn`'s site.
 */
type EmbeddedVisitOwn = "upperArm" | "lowerArm" | "hand";

/*
 * The alternatives of `EmbeddedOwner`'s site.
 */
type EmbeddedOwner = "upper" | "lower" | "hand";

/*
 * The alternatives of `CrossingOwner`'s site.
 */
type CrossingOwner = "upper" | "lower" | "hand";
