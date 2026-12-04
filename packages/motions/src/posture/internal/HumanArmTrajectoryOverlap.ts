import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  type AutoMovieEnginePhysicsGjkTypes,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMoviePhysicalShapePairContact,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_EXCESS_CROSSING } from "../../internal/arm-trajectory/solver/HUMAN_ARM_EXCESS_CROSSING";
import { HUMAN_ARM_TRAJECTORY_DEPTH } from "../../internal/body-kinematics/HUMAN_ARM_TRAJECTORY_DEPTH";
import { HUMAN_ARM_TRAJECTORY_REACH } from "../../internal/arm-trajectory/kinematics/HUMAN_ARM_TRAJECTORY_REACH";
import type { HumanArmPart } from "../../internal/arm-trajectory/kinematics/HumanArmPart";
import type { HumanArmSegment } from "../../internal/arm-shape/HumanArmSegment";
import {
  type IPlacedHumanArmColliders,
  prepareFixedArmCollisionSolid,
  preparePlacedHumanArmColliders,
  readHumanArmShapeSegment,
} from "../../internal/arm-shape/HumanArmShapes";
import type { HumanArmTrajectoryBox } from "../../internal/arm-trajectory/clearance/HumanArmTrajectoryBox";
import type { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import { HumanArmTrajectoryShapeOwners } from "../../internal/arm-trajectory/clearance/HumanArmTrajectoryShapeOwners";
import type { HumanArmTrajectoryShapeOwnersOwner } from "../../internal/arm-trajectory/clearance/HumanArmTrajectoryShapeOwnersOwner";
import type { IHumanArmExcess } from "../../internal/arm-trajectory/solver/IHumanArmExcess";
import type { IHumanArmPartContact } from "../../internal/arm-trajectory/clearance/IHumanArmPartContact";
import type { IHumanArmTrajectoryClustersCluster } from "../../internal/arm-trajectory/solver/IHumanArmTrajectoryClustersCluster";
import type { IHumanArmTrajectoryLinksLink } from "../../internal/arm-trajectory/kinematics/IHumanArmTrajectoryLinksLink";
import { emptyHumanArmTrajectoryBox } from "../../internal/arm-trajectory/clearance/emptyHumanArmTrajectoryBox";
import { humanArmTrajectoryBoxGap } from "../../internal/arm-trajectory/clearance/humanArmTrajectoryBoxGap";
import { humanArmTrajectoryProbeBox } from "../../internal/arm-trajectory/clearance/humanArmTrajectoryProbeBox";
import { humanArmTrajectoryShapeBox } from "../../internal/arm-trajectory/clearance/humanArmTrajectoryShapeBox";
import { includeHumanArmTrajectoryBall } from "../../internal/arm-trajectory/clearance/includeHumanArmTrajectoryBall";
import { noteHumanArmExcess } from "../../internal/arm-trajectory/solver/noteHumanArmExcess";
import { noteHumanArmExcessExact } from "../../internal/arm-trajectory/solver/noteHumanArmExcessExact";
import { prepareHumanArmShapeBoxDistance } from "../../internal/arm-shape/prepareHumanArmShapeBoxDistance";
import { prepareHumanArmTrajectoryClusters } from "../../internal/arm-trajectory/solver/prepareHumanArmTrajectoryClusters";
import { prepareHumanArmTrajectoryLinks } from "../../internal/arm-trajectory/kinematics/prepareHumanArmTrajectoryLinks";
import { prepareHumanLinkCertificateCertify } from "../../internal/limb-chain-placement/prepareHumanLinkCertificateCertify";
import { prepareHumanShapeFramingSphere } from "../../internal/pose-clearance/prepareHumanShapeFramingSphere";
import { prepareReachesHumanArmCluster } from "../../internal/arm-trajectory/kinematics/prepareReachesHumanArmCluster";
import { readHumanArmExcessBucket } from "../../internal/arm-trajectory/solver/readHumanArmExcessBucket";

/*
 * What a waypoint fixes of one arm's crossing of the other.
 */
interface ICrossingArm {
  frame: IAutoMovieMotionHumanArmGeometry.IFrame;
  place: (
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
  ) => IPlacedHumanArmColliders;
  owners: readonly HumanArmTrajectoryShapeOwnersOwner[];
  bounds: readonly IAutoMovieMotionHumanArmGeometry.IFrameBoundsEntry[];
  centres: (
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
  ) => readonly IAutoMovieVector3[];
  links: (
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
    colliders?: IPlacedHumanArmColliders,
  ) => IHumanArmTrajectoryLinksLink[];
}

/*
 * What a waypoint fixes of one cluster's part: its audit offset, whether it is
 * left unread against each of the arm's shapes, and its own shapes.
 */
interface IClusterPart {
  part: number;
  offset: number;
  bounds: HumanArmTrajectoryBox;
  certify: ReturnType<typeof prepareHumanLinkCertificateCertify>;
  related: readonly boolean[];
  shapes: readonly ReturnType<typeof prepareFixedArmCollisionSolid>[];
}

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
    owner: HumanArmSegment;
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
   * A corner of the body (`IAutoMovieMotionHumanArmGeometry.IFrame.body`), or an external
   * solid (`exact`), inside a collider shape of the arm, read the same way.
   */
  export interface IEmbedded {
    /*
     * The corner's index in the frame's body corners; for a solid,
     * the frame's corner count plus the solid's index in the frame's shapes.
     */
    corner: number;
    /*
     * The corner the arm is moving clear of, or a solid pair's world witness.
     */
    point: IAutoMovieVector3;
    /** Direction in which moving the arm's witness increases solid separation. */
    direction?: IAutoMovieVector3;
    /*
     * The arm's shape, placed.
     */
    shape: IAutoMovieMotionHumanArmGeometry.IShape;
    /*
     * The shape's index among the arm's colliders
     * (`placeHumanArmGeometry`).
     */
    index: number;
    /*
     * The arm's segment the shape rides on.
     */
    owner: HumanArmSegment;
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
   * link pair (`HumanAuditModel.certify`), with a box check before GJK.
   * A pair certified clear past the cut
   * is left unread with that bound, and the pairs left are read probe by probe,
   * each bounded first as `HumanArmTrajectoryPairs.deepest` bounds its probes.
   * Parameter c: The context.
   * Parameter cut: How far short of its bound a pair may be left unread,
   * millimetres (`HumanArmTrajectoryPairs.CUT` where the reading's users need
   * no more); every pair in reach is read when absent.
   * Returns: The preparation by the waypoint, whose reader gives the pairs by
   * arm, segment and shape at the two arms placed there. Its `excess` receives
   * every bound the reading settles a probe by (`IHumanArmExcess`).
   */
  export function prepareCrossing(
    c: HumanArmTrajectoryModel.IContext,
    cut: number = Infinity,
  ): (
    k: number,
  ) => (
    first: IAutoMovieMotionHumanArmGeometry.IPlaced,
    second: IAutoMovieMotionHumanArmGeometry.IPlaced,
    excess?: IHumanArmExcess,
    colliders?: readonly IPlacedHumanArmColliders[],
  ) => ICrossing[] {
    const floor: number = cut / 1000;
    const certifies: boolean = floor < Infinity;
    return (
      k: number,
    ): ((
      first: IAutoMovieMotionHumanArmGeometry.IPlaced,
      second: IAutoMovieMotionHumanArmGeometry.IPlaced,
      excess?: IHumanArmExcess,
      colliders?: readonly IPlacedHumanArmColliders[],
    ) => ICrossing[]) => {
      const arms: readonly ICrossingArm[] = [0, 1].map(
        (a: number): ICrossingArm => {
          const frame: IAutoMovieMotionHumanArmGeometry.IFrame =
            c.frames[a]![k]!;
          const other: IAutoMovieMotionHumanArmGeometry.IFrame =
            c.frames[1 - a]![k]!;
          return {
            frame,
            place: preparePlacedHumanArmColliders(other),
            owners: HumanArmTrajectoryShapeOwners(other.colliders),
            bounds: boundsOf(frame),
            centres: prepareCentres(frame),
            links: prepareHumanArmTrajectoryLinks(c, a, k),
          };
        },
      );
      return (
        first: IAutoMovieMotionHumanArmGeometry.IPlaced,
        second: IAutoMovieMotionHumanArmGeometry.IPlaced,
        excess?: IHumanArmExcess,
        colliders?: readonly IPlacedHumanArmColliders[],
      ): ICrossing[] => {
        const out: ICrossing[] = [];
        const placed: IAutoMovieMotionHumanArmGeometry.IPlaced[] = [
          first,
          second,
        ];
        for (let a: number = 0; a < 2; ++a) {
          const arm: ICrossingArm = arms[a]!;
          const { frame, owners }: ICrossingArm = arm;
          const other: IPlacedHumanArmColliders =
            colliders?.[1 - a] ?? arm.place(placed[1 - a]!);
          const theirs: readonly IAutoMovieMotionHumanArmGeometry.IShape[] =
            other.shapes;
          const own: IAutoMovieMotionHumanArmGeometry.IPlaced = placed[a]!;

          // Each segment's sphere is screened against each shape before its
          // probes: how far it stands from each shape's.
          const spaced: readonly (readonly number[])[] = arm
            .centres(own)
            .map((centre: IAutoMovieVector3, o: number): readonly number[] =>
              theirs.map(
                (shape: IAutoMovieMotionHumanArmGeometry.IShape): number =>
                  AutoMovieEngineVector3.length(
                    AutoMovieEngineVector3.subtract(centre, shape.centre),
                  ) -
                  shape.radius -
                  arm.bounds[o]!.radius,
              ),
            );
          const screened: readonly (readonly boolean[])[] = spaced.map(
            (gaps: readonly number[]): readonly boolean[] =>
              gaps.map(
                (gap: number): boolean => gap < HUMAN_ARM_TRAJECTORY_REACH,
              ),
          );
          const bounds: (HumanArmTrajectoryBox | undefined)[] = [];
          const boxes: ((point: IAutoMovieVector3) => number)[] = theirs.map(
            (shape) => prepareHumanArmShapeBoxDistance(shape),
          );
          // Where each segment's pair with each shape lies in `out`, -1 for
          // none yet.
          const places: readonly number[][] = OWNERS.map((): number[] =>
            theirs.map((): number => -1),
          );
          for (const link of arm.links(own, colliders?.[a])) {
            let probeBox: HumanArmTrajectoryBox | undefined;
            const l: number = indexOf(link.owner);
            const mine: readonly boolean[] = screened[l]!;
            const gaps: readonly number[] = spaced[l]!;
            const segment: HumanArmTrajectoryModel.Segment =
              readHumanArmShapeSegment(frame, link.probes[0]!);
            const row: number[] =
              places[
                segment === "upperArm" ? 0 : segment === "lowerArm" ? 1 : 2
              ]!;
            theirs.forEach(
              (
                shape: IAutoMovieMotionHumanArmGeometry.IShape,
                i: number,
              ): void => {
                if (!mine[i]) {
                  note(
                    excess,
                    HUMAN_ARM_EXCESS_CROSSING,
                    -1000 * gaps[i]!,
                  );
                  return;
                }
                // The two arms' segments on one grasped object meet by design
                // on the hold, and keep that depth only by the reach's share
                // as the hands close on it and part from it.
                const grip: number | undefined = c.grasped(
                  a,
                  k,
                  segment,
                  partOf(owners[i]!),
                  i,
                );
                if (grip === Infinity) return;
                const rested: boolean = c.rested(
                  a,
                  k,
                  link.probes[0]!,
                  shape.bone,
                );

                // The link pair's certificate: every allowance is no more than
                // zero, so a bound past the cut leaves every probe beyond it.
                if (certifies && !rested) {
                  const gap: number = humanArmTrajectoryBoxGap(
                    (probeBox ??= humanArmTrajectoryProbeBox(own, link.probes)),
                    (bounds[i] ??= humanArmTrajectoryShapeBox(shape)),
                  );
                  const least: number =
                    gap > Math.max(0, floor)
                      ? gap
                      : link.solids.length === 0
                        ? -Infinity
                        : prepareHumanLinkCertificateCertify(link.offset)(
                            link.solids,
                            other.solid(i),
                            floor,
                          );
                  if (least > floor) {
                    if (row[i]! < 0)
                      keep(out, row, i, {
                        a,
                        probe: link.probes[0]!,
                        shape,
                        owner: owners[i]!,
                        bone: shape.bone,
                        short: -1000 * least,
                        rested: false,
                      });
                    note(
                      excess,
                      HUMAN_ARM_EXCESS_CROSSING,
                      -1000 * Math.max(least, gaps[i]!),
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
                  if (apart >= HUMAN_ARM_TRAJECTORY_REACH) {
                    note(
                      excess,
                      HUMAN_ARM_EXCESS_CROSSING,
                      -1000 * apart,
                    );
                    continue;
                  }
                  const known: ICrossing | undefined = out[row[i]!];
                  const allowance: number =
                    c.between(a, k, probe, i) - (grip ?? 0);

                  // Bounded as `deepest`: the bounding sphere and the hull's
                  // box bound the distance from below, and a probe they show
                  // no deeper than the pair's deepest so far is not read
                  // exactly.
                  const bound: number =
                    1000 * (allowance - Math.max(apart, boxes[i]!(p) - r));
                  if (known !== undefined && bound <= known.short) continue;
                  if (bound < -cut && !rested) {
                    note(
                      excess,
                      HUMAN_ARM_EXCESS_CROSSING,
                      bound,
                    );
                    if (known === undefined)
                      keep(out, row, i, {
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
                    other.distance(i)(p, p);
                  const short: number = 1000 * (allowance - (distance - r));
                  noteExact(
                    excess,
                    HUMAN_ARM_EXCESS_CROSSING,
                    short,
                    distance - r,
                  );
                  if (known === undefined || short > known.short)
                    keep(out, row, i, {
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
      };
    };
  }

  /*
   * Each body or external part's deepest corner inside the arm's colliders at
   * a waypoint, and the signed solid contact where the audit reads it. An
   * own-body face can pass through an arm between its probes, so both probe
   * directions and the signed solid excess retain the same audit reference.
   *
   * An own-body part is read against an arm shape first as one link pair
   * (`HumanAuditModel.certify`), with boxes separating disjoint pairs before
   * GJK. A pair certified clear past the cut is left
   * unread with that bound, and only the pairs left read their corners, each
   * bounded first as `HumanArmTrajectoryPairs.deepest` bounds its probes.
   * Parameter c: The context.
   * Parameter a: The arm.
   * Parameter cut: How far short of its bound a pair may be left unread,
   * millimetres (`HumanArmTrajectoryPairs.CUT` where the reading's users need
   * no more; negative, how little past it, for a reader that refuses only
   * past a slack); every pair in reach is read when absent.
   * Returns: The preparation by the waypoint, whose reader gives the pairs by
   * body part and arm shape at the arm placed there. Its `excess` receives
   * every bound the reading settles a corner or a solid by
   * (`IHumanArmExcess`).
   */
  export function prepareEmbedded(
    c: HumanArmTrajectoryModel.IContext,
    a: number,
    cut: number = Infinity,
  ): (
    k: number,
  ) => (
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
    excess?: IHumanArmExcess,
    existing?: IPlacedHumanArmColliders,
  ) => IEmbedded[] {
    const model: IAutoMovieMotionHumanAuditTangleModel.IModel =
      c.setups[a]!.body.tangle;
    const bodyContactAt: ReturnType<typeof prepareBodyContacts> =
      prepareBodyContacts(c, a);
    const floor: number = cut / 1000;
    const certifies: boolean = floor < Infinity;
    const solidAt: (k: number) => (index: number) => boolean = prepareExact(
      c,
      a,
    );
    // Each segment's bucket of the margin (`excess`).
    const buckets: readonly number[] = OWNERS.map(
      (owner: HumanArmSegment): number => readHumanArmExcessBucket(a, owner),
    );
    return (
      k: number,
    ): ((
      placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
      excess?: IHumanArmExcess,
      existing?: IPlacedHumanArmColliders,
    ) => IEmbedded[]) => {
      const frame: IAutoMovieMotionHumanArmGeometry.IFrame = c.frames[a]![k]!;
      const place: (
        placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
      ) => IPlacedHumanArmColliders =
        preparePlacedHumanArmColliders(frame);
      const owners: readonly HumanArmTrajectoryShapeOwnersOwner[] =
        HumanArmTrajectoryShapeOwners(frame.colliders);
      const segments: readonly number[] = owners.map(indexOf);
      const own: readonly HumanArmPart[] = owners.map(partOf);
      // Each shape's bucket of the margin (`excess`): its segment's.
      const held: readonly number[] = segments.map(
        (segment: number): number => buckets[segment]!,
      );
      const bounds: readonly IAutoMovieMotionHumanArmGeometry.IFrameBoundsEntry[] =
        boundsOf(frame);
      const centresAt: (
        placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
      ) => readonly IAutoMovieVector3[] = prepareCentres(frame);
      const exact: (index: number) => boolean = solidAt(k);
      // Each arm shape's collider.
      const colliders: readonly IAutoMovieMotionHumanArmGeometry.IFrameCollider[] =
        frame.colliders.flatMap((collider) =>
          collider.shapes.map(() => collider),
        );
      // Each external solid's convex distance to each of the arm's shapes.
      const contacts: readonly (
        | readonly ReturnType<
            typeof AutoMovieEnginePhysics.prepareShapePairContact
          >[]
        | undefined
      )[] = frame.shapes.map(
        (
          s: IAutoMovieMotionHumanArmGeometry.IShape,
          index: number,
        ):
          | readonly ReturnType<
              typeof AutoMovieEnginePhysics.prepareShapePairContact
            >[]
          | undefined =>
          exact(index)
            ? frame.colliders.flatMap((collider) =>
                collider.shapes.map((armShape) =>
                  AutoMovieEnginePhysics.prepareShapePairContact(
                    s.shape,
                    armShape,
                  ),
                ),
              )
            : undefined,
      );
      // How deep each arm shape may sink into each solid pressed under it.
      const pressed: readonly (readonly number[])[] = frame.shapes.map((s) =>
        colliders.map((collider) =>
          s.pressed !== undefined &&
          s.pressed.bones.some((bone) => bone === collider.bone)
            ? -s.pressed.depth
            : 0,
        ),
      );
      // One row of pairs for each of the frame's obstacle parts.
      const rows: readonly number[] = Array.from(
        {
          length: [...frame.body, ...frame.shapes].reduce(
            (count: number, { part }: { part: number }): number =>
              Math.max(count, part + 1),
            0,
          ),
        },
        (_: unknown, row: number): number => row,
      );
      const fixed: IReverseFrame = prepareReverseFrame(frame);
      const bodyContacts: BodyContacts = bodyContactAt(k);
      const exterior: readonly (HumanArmTrajectoryBox | undefined)[] =
        frame.shapes.map((s, i) =>
          certifies && exact(i) ? humanArmTrajectoryShapeBox(s) : undefined,
        );
      const parts: readonly IClusterPart[] = fixed.clusters.map(
        (cluster): IClusterPart => {
          const part: number = frame.body[cluster.start]!.part;
          const modelled: boolean = certifies && part < model.parts.length;
          const offset: number = modelled ? model.parts[part]!.offset : 0;
          const bounds: HumanArmTrajectoryBox = emptyHumanArmTrajectoryBox();
          if (certifies)
            for (let i: number = cluster.start; i < cluster.end; ++i)
              includeHumanArmTrajectoryBall(bounds, frame.body[i]!.point, 0);
          return {
            part,
            offset,
            bounds,
            certify: prepareHumanLinkCertificateCertify(offset),
            related: colliders.map(
              (collider) => frame.related[part]?.[collider.part] === true,
            ),
            shapes: modelled
              ? frame.shapes.flatMap((shape, index) =>
                  shape.part === part
                    ? [prepareFixedArmCollisionSolid(frame, index)]
                    : [],
                )
              : [],
          };
        },
      );
      return (
        placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
        excess?: IHumanArmExcess,
        existing?: IPlacedHumanArmColliders,
      ): IEmbedded[] => {
        const out: IEmbedded[] = [];
        const colliding: IPlacedHumanArmColliders = existing ?? place(placed);
        const mine: readonly IAutoMovieMotionHumanArmGeometry.IShape[] =
          colliding.shapes;
        // Where each obstacle part's pair with each of the arm's shapes lies
        // in `out`, -1 for none yet.
        const places: readonly number[][] = rows.map((): number[] =>
          mine.map((): number => -1),
        );
        const boundsAt: (HumanArmTrajectoryBox | undefined)[] = [];
        function shapeBounds(j: number): HumanArmTrajectoryBox {
          return (boundsAt[j] ??= humanArmTrajectoryShapeBox(mine[j]!));
        }
        bodyContacts(mine, shapeBounds, out, excess);
        const boxes: ((point: IAutoMovieVector3) => number)[] = mine.map(
          (shape) => prepareHumanArmShapeBoxDistance(shape),
        );
        // Each segment's sphere screens the corners before its shapes.
        const centres: readonly IAutoMovieVector3[] = centresAt(placed);
        function visit(
      corner: IAutoMovieMotionHumanArmGeometry.IFrame["body"][number],
      i: number,
      part: IClusterPart,
      certificate: (index: number) => number,
    ): void {
          const gap: readonly number[] = centres.map(
        (centre: IAutoMovieVector3, o: number): number =>
          AutoMovieEngineVector3.length(
            AutoMovieEngineVector3.subtract(corner.point, centre),
          ) - bounds[o]!.radius,
      );
          const close: readonly boolean[] = gap.map(
            (apart: number): boolean => apart < HUMAN_ARM_TRAJECTORY_REACH,
          );
      // A segment's sphere screens its probes, not its shapes: a shape
      // stands off the corner by the sphere's gap less how far the segment's
      // shapes reach past its sphere.
          if (excess !== undefined)
        for (let o: number = 0; o < OWNERS.length; ++o)
          if (!close[o])
            note(
              excess,
              buckets[o]!,
              -1000 * (gap[o]! - fixed.overhang[o]!),
            );
          if (!close[0] && !close[1] && !close[2]) return;
          const row: number[] = places[part.part]!;
          mine.forEach(
        (shape: IAutoMovieMotionHumanArmGeometry.IShape, j: number): void => {
          if (!close[segments[j]!]) return;
          const apart: number =
            AutoMovieEngineVector3.length(
              AutoMovieEngineVector3.subtract(corner.point, shape.centre),
            ) - shape.radius;
          if (apart >= HUMAN_ARM_TRAJECTORY_REACH) {
            note(excess, held[j]!, -1000 * apart);
            return;
          }
          if (part.related[j]) return;
          const rested: boolean = c.lying(a, k, own[j]!, corner.bone);

          const least: number = rested ? -Infinity : certificate(j);
          if (least > floor) {
            if (row[j]! < 0)
              keep(out, row, j, {
                corner: i,
                point: corner.point,
                shape,
                index: j,
                owner: owners[j]!,
                bone: corner.bone,
                short: -1000 * least,
                rested: false,
              });
            note(
              excess,
              held[j]!,
              -1000 * Math.max(least, apart),
            );
            return;
          }
          const known: IEmbedded | undefined = out[row[j]!];
          const allowance: number = c.inside(a, k, i, j);

          // Bounded as `deepest`: the bounding sphere and the hull's box
          // bound the distance from below, and a corner they show no deeper
          // than the pair's deepest so far is not read exactly.
          const bound: number =
            1000 * (allowance - Math.max(apart, boxes[j]!(corner.point)));
          if (known !== undefined && bound <= known.short) return;
          if (bound < -cut && !rested) {
            note(excess, held[j]!, bound);
            if (known === undefined)
              keep(out, row, j, {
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
            colliding.distance(j)(corner.point, corner.point);
          const short: number = 1000 * (allowance - distance);
          noteExact(excess, held[j]!, short, distance);
          if (known === undefined || short > known.short) {
            keep(out, row, j, {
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
        if (!exact(index)) return;
        const row: number[] = places[s.part]!;
        mine.forEach(
          (shape: IAutoMovieMotionHumanArmGeometry.IShape, j: number): void => {
            const apart: number =
              AutoMovieEngineVector3.distance(s.centre, shape.centre) -
              s.radius -
              shape.radius;
            if (apart >= HUMAN_ARM_TRAJECTORY_REACH) {
              note(excess, held[j]!, -1000 * apart);
              return;
            }
            const rested: boolean = c.lying(a, k, own[j]!, s.bone);
            const allowance: number = Math.min(
              s.rigid === true || rested ? 0 : -HUMAN_ARM_TRAJECTORY_DEPTH,
              pressed[index]![j]!,
            );
            const known: IEmbedded | undefined = out[row[j]!];
            const corner: number = frame.body.length + index;

            // The bounding spheres bound the distance from below, as the
            // corners' screen does.
            const fixedBox: HumanArmTrajectoryBox | undefined = exterior[index];
            const boxed: number = fixedBox === undefined
              ? -Infinity
              : humanArmTrajectoryBoxGap(fixedBox, shapeBounds(j));
            const distance: number = boxed > 0 ? Math.max(boxed, apart) : apart;
            const bound: number = 1000 * (allowance - distance);
            if (known !== undefined && bound <= known.short) return;
            if (bound < -cut && !rested) {
              note(excess, held[j]!, bound);
              if (known === undefined)
                keep(out, row, j, {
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
            const contact: IAutoMoviePhysicalShapePairContact = contacts[
              index
            ]![j]!(s.pose, shape.pose);
            const short: number = 1000 * (allowance - contact.distance);
            noteExact(excess, held[j]!, short, contact.distance);
            if (known === undefined || short > known.short)
              keep(out, row, j, {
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
        fixed.clusters.forEach(
          (
            cluster: IHumanArmTrajectoryClustersCluster,
            index: number,
          ): void => {
            const reaches: ReturnType<typeof prepareReachesHumanArmCluster> =
              fixed.reaches[index]!;
            if (
              centres.every(
                (centre: IAutoMovieVector3, o: number): boolean =>
                  !reaches(centre, bounds[o]!.radius),
              )
            ) {
              // Every corner of the cluster stands at least its sphere's gap
              // from each segment's sphere, less the segment's shapes'
              // overhang.
              if (excess !== undefined)
                for (let o: number = 0; o < OWNERS.length; ++o)
                  note(
                    excess,
                    buckets[o]!,
                    -1000 *
                      (AutoMovieEngineVector3.distance(
                        cluster.centre,
                        centres[o]!,
                      ) -
                        cluster.radius -
                        bounds[o]!.radius -
                        fixed.overhang[o]!),
                  );
              return;
            }
            const part: IClusterPart = parts[index]!;
            // A solid certificate is shared by the cluster's corners, but
            // only corners admitted by the screens and outside a declared
            // rest can consume it.
            let body: readonly AutoMovieEnginePhysicsGjkTypes.ISolid[] | undefined;
            const certificates: number[] = [];
            function certificate(j: number): number {
              if (part.shapes.length === 0) return -Infinity;
              const cached: number | undefined = certificates[j];
              if (cached !== undefined) return cached;
              const shape: IAutoMovieMotionHumanArmGeometry.IShape = mine[j]!;
              if (!reaches(shape.centre, shape.radius))
                return (certificates[j] = -Infinity);
              const gap: number = humanArmTrajectoryBoxGap(
                part.bounds,
                shapeBounds(j),
              );
              if (gap > Math.max(0, floor)) return (certificates[j] = gap);
              body ??= part.shapes.map((solid) => solid());
              const arm: AutoMovieEnginePhysicsGjkTypes.ISolid = colliding.solid(j);
              return (certificates[j] = Math.min(
                ...body.map((solid) => part.certify([arm], solid, floor)),
              ));
            }
            for (let i: number = cluster.start; i < cluster.end; ++i)
              visit(frame.body[i]!, i, part, certificate);
          },
        );
        return out;
      };
    };
  }

  /*
   * Whether a shape in the arm's way is read exactly as a solid at a
   * waypoint (`IShape.external`, `embedded`): a segment no human body carries
   * that the hand does not rest on there, whose contact the arm's surface
   * probes read (`HumanArmTrajectoryPairs.deepest`). Own-body pairs also keep
   * the probes, along with the part-level reference in `prepareBodyContacts`.
   * Parameter c: The context.
   * Parameter a: The arm.
   * Returns: The preparation by the waypoint, whose reader tells, by a shape's
   * index in the waypoint's frame, whether it is read as a solid.
   */
  export function prepareExact(
    c: HumanArmTrajectoryModel.IContext,
    a: number,
  ): (k: number) => (index: number) => boolean {
    const frames: readonly IAutoMovieMotionHumanArmGeometry.IFrame[] =
      c.frames[a]!;
    return (k: number): ((index: number) => boolean) => {
      const frame: IAutoMovieMotionHumanArmGeometry.IFrame = frames[k]!;
      const solid: boolean[] = frame.shapes.map(
        (s: IAutoMovieMotionHumanArmGeometry.IShape): boolean =>
          s.external === true &&
          frame.resting.every((part: number): boolean => part !== s.part),
      );
      return (index: number): boolean => solid[index]!;
    };
  }
}

/** Prepare the audit's solid constraint in addition to both probe directions. */
function prepareBodyContacts(
  context: HumanArmTrajectoryModel.IContext,
  arm: number,
): (waypoint: number) => BodyContacts {
  type Shape = IAutoMovieMotionHumanArmGeometry.IShape;
  const frames: readonly IAutoMovieMotionHumanArmGeometry.IFrame[] =
    context.frames[arm]!;
  const parts: readonly (readonly IHumanArmPartContact[])[] =
    context.partContacts?.[arm] ?? [];
  if (parts.length === 0) return () => () => {};
  return (k: number): BodyContacts => {
    const frame: IAutoMovieMotionHumanArmGeometry.IFrame = frames[k]!;
    const fixedParts: (IFixedBodyPart | undefined)[] = [];
    frame.shapes.forEach((shape: Shape, index: number): void => {
      if ((parts[shape.part]?.length ?? 0) === 0) return;
      const part: IFixedBodyPart = (fixedParts[shape.part] ??= {
        shape,
        index,
        box: emptyHumanArmTrajectoryBox(),
        shapeBoxes: [],
      });
      const box: HumanArmTrajectoryBox = humanArmTrajectoryShapeBox(shape);
      part.shapeBoxes.push(box);
      includeBodyBox(part.box, box);
    });
    const movingParts: (number[] | undefined)[] = [];
    let next: number = 0;
    for (const { part, shapes } of frame.colliders) {
      const indices: number[] = (movingParts[part] ??= []);
      for (const _ of shapes) indices.push(next++);
    }
    const pairs: readonly IBodyContactAt[] = fixedParts.flatMap((fixed, part) => {
      if (fixed === undefined) return [];
      return parts[part]!.flatMap((pair) => {
        const moving: readonly number[] | undefined = movingParts[pair.part];
        if (moving === undefined || moving.length === 0) return [];
        const resting: boolean =
          context.lying(arm, k, partOf(pair.owner), fixed.shape.bone) ||
          (pair.owner === "lower" && frame.resting.includes(part));
        return [{
          fixed,
          moving,
          pair,
          bucket: readHumanArmExcessBucket(arm, pair.owner),
          allowance: pair.reference + (resting ? 0 : HUMAN_ARM_TRAJECTORY_DEPTH),
        }];
      });
    });
    return (mine, shapeBounds, out, excess): void => {
      const boxes: (IMovingBodyPart | undefined)[] = [];
      for (const { fixed, moving, pair, bucket, allowance } of pairs) {
        const index: number = moving[0]!;
        const shape: Shape = mine[index]!;
        let placed: IMovingBodyPart | undefined = boxes[index];
        if (placed === undefined) {
          const shapeBoxes: readonly HumanArmTrajectoryBox[] = moving.map(
            shapeBounds,
          );
          const box: HumanArmTrajectoryBox = emptyHumanArmTrajectoryBox();
          for (const bound of shapeBoxes) includeBodyBox(box, bound);
          placed = { box, shapeBoxes };
          boxes[index] = placed;
        }
        const gap: number = humanArmTrajectoryBoxGap(fixed.box, placed.box);
        // Disjoint part boxes already bound the signed clearance. For the
        // pairs left, the solver uses the same least contact as the audit.
        if (gap > 0) {
          note(excess, bucket, -1000 * (gap + allowance));
          continue;
        }
        const contact: IAutoMoviePhysicalShapePairContact | undefined =
          pair.fixedFirst
            ? pair.read(
                fixed.shape.pose,
                shape.pose,
                fixed.shapeBoxes,
                placed.shapeBoxes,
                0,
              )
            : pair.read(
                shape.pose,
                fixed.shape.pose,
                placed.shapeBoxes,
                fixed.shapeBoxes,
                0,
              );
        if (contact === undefined) {
          note(excess, bucket, -1000 * allowance);
          continue;
        }
        const short: number = -1000 * (contact.distance + allowance);
        noteExact(excess, bucket, short, contact.distance);
        out.push({
          corner: frame.body.length + fixed.index,
          point: pair.fixedFirst ? contact.pointB : contact.pointA,
          direction: pair.fixedFirst
            ? contact.normal
            : AutoMovieEngineVector3.scale(contact.normal, -1),
          shape,
          index,
          owner: pair.owner,
          bone: fixed.shape.bone,
          short,
          rested: false,
        });
      }
    };
  };
}

function includeBodyBox(
  into: HumanArmTrajectoryBox,
  box: HumanArmTrajectoryBox,
): void {
  includeHumanArmTrajectoryBall(into, box.min, 0);
  includeHumanArmTrajectoryBall(into, box.max, 0);
}

type BodyContacts = (
  mine: readonly IAutoMovieMotionHumanArmGeometry.IShape[],
  shapeBounds: (index: number) => HumanArmTrajectoryBox,
  out: HumanArmTrajectoryOverlap.IEmbedded[],
  excess: IHumanArmExcess | undefined,
) => void;

interface IFixedBodyPart {
  shape: IAutoMovieMotionHumanArmGeometry.IShape;
  index: number;
  box: HumanArmTrajectoryBox;
  shapeBoxes: HumanArmTrajectoryBox[];
}

interface IMovingBodyPart {
  box: HumanArmTrajectoryBox;
  shapeBoxes: readonly HumanArmTrajectoryBox[];
}

interface IBodyContactAt {
  fixed: IFixedBodyPart;
  moving: readonly number[];
  pair: IHumanArmPartContact;
  bucket: number;
  allowance: number;
}

/*
 * Fixed body corners belong to the prepared waypoint. The moving arm's solids and every candidate certificate are still read live.
 */
interface IReverseFrame {
  clusters: readonly IHumanArmTrajectoryClustersCluster[];
  /*
   * Whether a segment's sphere reaches each cluster, by the cluster.
   */
  reaches: readonly ReturnType<typeof prepareReachesHumanArmCluster>[];
  /*
   * How far each segment's shapes reach past its screening sphere
   * (`IFrame.bounds`, a sphere about its probes), metres, in the order of
   * `OWNERS`; zero where every shape lies inside. A reading's margin
   * (`excess`) reads a corner its sphere screens out that much nearer.
   */
  overhang: readonly number[];
}

function prepareReverseFrame(
  frame: IAutoMovieMotionHumanArmGeometry.IFrame,
): IReverseFrame {
  const bounds: readonly IAutoMovieMotionHumanArmGeometry.IFrameBoundsEntry[] =
    boundsOf(frame);
  const clusters: readonly IHumanArmTrajectoryClustersCluster[] =
    prepareHumanArmTrajectoryClusters(frame.body);
  return {
    clusters,
    reaches: clusters.map(
      (
        cluster: IHumanArmTrajectoryClustersCluster,
      ): ReturnType<typeof prepareReachesHumanArmCluster> =>
        prepareReachesHumanArmCluster(cluster),
    ),
    overhang: OWNERS.map((owner: HumanArmSegment, o: number): number => {
      const screen: IAutoMovieMotionHumanArmGeometry.IFrameBoundsEntry =
        bounds[o]!;
      let out: number = 0;
      for (const collider of frame.colliders) {
        if (collider.owner !== owner) continue;
        for (const shape of collider.shapes) {
          const ball: { centre: IAutoMovieVector3; radius: number } =
            prepareHumanShapeFramingSphere(shape)(collider.pose);
          out = Math.max(
            out,
            AutoMovieEngineVector3.distance(ball.centre, screen.centre) +
              ball.radius -
              screen.radius,
          );
        }
      }
      return out;
    }),
  };
}

/*
 * Each segment's screening sphere, in the order of `OWNERS`.
 */
function boundsOf(
  frame: IAutoMovieMotionHumanArmGeometry.IFrame,
): readonly IAutoMovieMotionHumanArmGeometry.IFrameBoundsEntry[] {
  return [frame.bounds.upper, frame.bounds.lower, frame.bounds.hand];
}

/*
 * The reader of where each segment's screening sphere lies, in the order of
 * `OWNERS`, at the arm placed.
 */
function prepareCentres(
  frame: IAutoMovieMotionHumanArmGeometry.IFrame,
): (
  placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
) => readonly IAutoMovieVector3[] {
  const { upper, lower, hand }: IAutoMovieMotionHumanArmGeometry.IFrame["bounds"] =
    frame.bounds;
  return (
    placed: IAutoMovieMotionHumanArmGeometry.IPlaced,
  ): readonly IAutoMovieVector3[] => [
    AutoMovieEngineVector3.add(
      placed.shoulder,
      AutoMovieEngineQuaternion.rotateVector(placed.upper, upper.centre),
    ),
    AutoMovieEngineVector3.add(
      placed.elbow,
      AutoMovieEngineQuaternion.rotateVector(placed.lower, lower.centre),
    ),
    AutoMovieEngineVector3.add(
      placed.wrist,
      AutoMovieEngineQuaternion.rotateVector(placed.hand, hand.centre),
    ),
  ];
}

/*
 * Note a bound a probe or a corner is settled by in a receiver's bucket, the
 * receiver absent when no one asks.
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
 * Keep a pair at its place in a reading, the end of it when it has none yet:
 * the place its row holds for the shape. Both its indices are small integers
 * the readings know, so the places are a table by them, not a search.
 */
function keep<T>(out: T[], row: number[], shape: number, pair: T): void {
  const at: number = row[shape]! < 0 ? out.length : row[shape]!;
  row[shape] = at;
  out[at] = pair;
}

/*
 * The index of a segment of the arm, in the order of `OWNERS`.
 */
function indexOf(owner: HumanArmSegment): number {
  return owner === "upper" ? 0 : owner === "lower" ? 1 : 2;
}

/*
 * The audited part a segment of the arm is.
 */
function partOf(owner: HumanArmSegment): HumanArmPart {
  return owner === "upper"
    ? "upperArm"
    : owner === "lower"
      ? "lowerArm"
      : "hand";
}

/*
 * The arm's segments.
 */
const OWNERS: readonly HumanArmSegment[] = ["upper", "lower", "hand"];
