import {
  AutoMovieEngineVector3,
  type AutoMovieEngineMotionBound,
  type AutoMovieEnginePhysicsGjkTypes,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMoviePhysicalShapeNearest,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_ARM_TRAJECTORY_REACH } from "../../internal/arm-trajectory/kinematics/HUMAN_ARM_TRAJECTORY_REACH";
import { type IPlacedHumanArmColliders, prepareFixedArmCollisionSolid } from "../../internal/arm-shape/HumanArmShapes";
import type { HumanArmTrajectoryBox } from "../../internal/arm-trajectory/clearance/HumanArmTrajectoryBox";
import type {
  IHumanArmSweepStepNear,
} from "../../internal/arm-trajectory/clearance/IHumanArmSweepStepNear";
import {
  prepareHumanArmSweepHalfStepPoint,
} from "../../internal/arm-trajectory/clearance/prepareHumanArmSweepHalfStepPoint";
import {
  prepareHumanArmSweepHalfStepTravel,
} from "../../internal/arm-trajectory/clearance/prepareHumanArmSweepHalfStepTravel";
import {
  prepareHumanArmSweepHalfStepCarry,
} from "../../internal/arm-trajectory/clearance/prepareHumanArmSweepHalfStepCarry";
import type {
  IHumanArmSweepStepTravel,
} from "../../internal/arm-trajectory/clearance/IHumanArmSweepStepTravel";
import type { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import type { IHumanArmTrajectoryLinksLink } from "../../internal/arm-trajectory/kinematics/IHumanArmTrajectoryLinksLink";
import type { IHumanArmTrajectoryLinksStep } from "../../internal/arm-trajectory/kinematics/IHumanArmTrajectoryLinksStep";
import { castHumanArmLink } from "../../internal/arm-trajectory/solver/castHumanArmLink";
import { emptyHumanArmTrajectoryBox } from "../../internal/arm-trajectory/clearance/emptyHumanArmTrajectoryBox";
import { humanArmTrajectoryBoxGap } from "../../internal/arm-trajectory/clearance/humanArmTrajectoryBoxGap";
import { humanArmTrajectoryShapeBox } from "../../internal/arm-trajectory/clearance/humanArmTrajectoryShapeBox";
import { includeHumanArmTrajectoryBall } from "../../internal/arm-trajectory/clearance/includeHumanArmTrajectoryBall";
import { prepareHumanArmLinkShapes } from "../../internal/arm-trajectory/clearance/prepareHumanArmLinkShapes";
import { prepareHumanArmSweepBound } from "../../internal/arm-trajectory/clearance/prepareHumanArmSweepBound";
import {
  prepareHumanArmTrajectoryBoxCandidates,
} from "../../internal/arm-trajectory/clearance/prepareHumanArmTrajectoryBoxCandidates";
import { prepareHumanArmTrajectoryDeepestStep } from "../../internal/arm-trajectory/solver/prepareHumanArmTrajectoryDeepestStep";
import { prepareHumanArmTrajectoryLinks } from "../../internal/arm-trajectory/kinematics/prepareHumanArmTrajectoryLinks";
import { prepareHumanLinkCertificateCertify } from "../../internal/limb-chain-placement/prepareHumanLinkCertificateCertify";

/*
 * The arm's collider probes swept between two read waypoints of its trajectory
 * (`HumanArmTrajectoryModel`): each part's trajectory from one to the next is read
 * through its place at every frame between, each frame step its chord, against
 * every shape near it (TrajOpt's continuous-time check, Schulman et al. 2013,
 * section V, its long steps subdivided into several casts as trajopt's
 * `longest_valid_segment_length` does), certified first by the parts' cast
 * hulls (`links`). The trajectory is read with the waypoints' own collision model,
 * the arm's colliders, as TrajOpt's continuous term casts the same active
 * links' geometry its discrete term reads (`CastCollisionEvaluator`,
 * tesseract-robotics/trajopt trajopt/src/collision_terms.cpp lines 976-1000
 * and 1050-1136 at commit 23335de0a6828163cebdd165dd440403a96d2dd7,
 * Apache-2.0). Every frame step is its own reading, one contact as each of
 * trajopt's subdivided casts is, and one reading serves the merit and the
 * convex model of the same iterate.
 */
export namespace HumanArmTrajectorySweep {
  /*
   * One probe's sweep against one shape over one frame step.
   */
  export interface ISwept {
    /*
     * The probe, by index among the placed arm's probes: one of its collider
     * probes (from `HUMAN_ARM_SURFACE_PROBE`).
     */
    probe: number;

    /*
     * The shape, by index in the frame of the interval's first waypoint.
     */
    shape: number;

    /*
     * The step's first waypoint.
     */
    from: number;

    /*
     * The probe's place there, carried into the shape's frame at the interval's
     * first waypoint (`prepareHumanArmSweepHalfStepCarry`), world metres.
     */
    start: IAutoMovieVector3;

    /*
     * The turn that carries a direction from that waypoint's frame of the shape
     * to the interval's first.
     */
    first: IAutoMovieQuaternion;

    /*
     * The step's last waypoint.
     */
    other: number;

    /*
     * The probe's place there, carried the same way, world metres.
     */
    to: IAutoMovieVector3;

    /*
     * The turn that carries a direction from that waypoint's frame the same
     * way.
     */
    turn: IAutoMovieQuaternion;

    /*
     * The step's signed distance to the shape less the probe's radius, metres
     * (negative inside): the chord's, as TrajOpt reads the step between two
     * poses (Schulman et al. 2014, section IV-B).
     */
    clear: number;

    /*
     * The least distance the probe may keep to the shape over the step,
     * metres: the lesser of its allowances at the step's two waypoints.
     */
    lower: number;

    /*
     * The shape's reading against the step's chord (`physicalShapeNearest`), in
     * the shape's frame at the interval's first waypoint: the convex model
     * takes the step's gradient from it, reading the shape no more.
     */
    near: IAutoMoviePhysicalShapeNearest.IResult;
  }

  /*
   * An arm's audit collider probes swept over one interval between read
   * waypoints: the trajectory between the waypoints the pairs read
   * (`HumanArmTrajectoryPairs.deepest`). Each audit part is read against each
   * shape near it first by its swept probe box. A candidate is read as one
   * link pair over the whole interval, the cast hull
   * of its solids through every frame of the interval, TrajOpt's hull of the
   * consecutive poses (Schulman et al. 2014, section IV-B;
   * `HumanArmTrajectoryLinks.cast`, `HumanAuditModel.certify`); where that cast
   * does not keep the shape clear, as one cast per frame step, a step an
   * earlier step's certified clearance still covers by conservative advancement
   * (Mirtich 1996: the part's solids' points have moved less than it since,
   * `prepareHumanArmSweepBound`) left uncast; and only on a step
   * whose cast fails, probe by probe. A probe's step is its chord, carried into
   * the shape's frame at the interval's first waypoint, with no correction for
   * the trajectory between the two poses, as TrajOpt's cast has none. Each step a
   * part passes its allowance on is one sweep, its deepest probe's, as each of
   * trajopt's subdivided casts is one contact (Schulman et al. 2014, section
   * IV-C): the merit counts each and the convex model linearises each at both
   * its frames, so a miss that spans several steps is moved at every one of
   * them.
   *
   * Every allowance is no more than zero, so a cast certified clear of the
   * shape lets no probe of it pass its allowance anywhere it covers.
   * Parameter c: The context.
   * Parameter a: The arm.
   * Returns: The preparation by the interval's first waypoint and the waypoints
   * on the way to its last, whose reader gives the sweeps of the physical parts,
   * at the arm placed at every waypoint, with its collider probes, and the arm
   * on the way to the interval's last waypoint.
   */
  export function prepareLinks(
    c: HumanArmTrajectoryModel.IContext,
    a: number,
  ): (
    k: number,
    path: readonly number[],
  ) => (
    placed: readonly IAutoMovieMotionHumanArmGeometry.IPlaced[],
    near: IHumanArmSweepStepNear,
    colliders?: (at: number) => IPlacedHumanArmColliders,
  ) => ISwept[] {
    return (
      k: number,
      path: readonly number[],
    ): ((
      placed: readonly IAutoMovieMotionHumanArmGeometry.IPlaced[],
      near: IHumanArmSweepStepNear,
      colliders?: (at: number) => IPlacedHumanArmColliders,
    ) => ISwept[]) => {
      const frame: IAutoMovieMotionHumanArmGeometry.IFrame = c.frames[a]![k]!;
      const frames: readonly number[] = [k, ...path];
      const points: readonly ReturnType<typeof prepareHumanArmSweepHalfStepPoint>[] =
      frames.map((at: number) =>
        prepareHumanArmSweepHalfStepPoint(c.frames[a]![at]!),
      );
      const travel: ReturnType<typeof prepareHumanArmSweepHalfStepTravel> =
      prepareHumanArmSweepHalfStepTravel(c, a, k, path);
      const linked: ReturnType<typeof prepareHumanArmTrajectoryLinks> =
      prepareHumanArmTrajectoryLinks(c, a, k);
      const shaped: readonly ReturnType<typeof prepareHumanArmLinkShapes>[] =
      path.map((g: number) => prepareHumanArmLinkShapes(c.frames[a]![g]!));
    // The audit parts, in the order the links are read.
      const audited: readonly number[] = frame.surface
      .map(
        ({ segment }: IAutoMovieMotionHumanArmGeometry.IFrameProbe): number =>
          segment,
      )
      .filter(
        (part: number, i: number, parts: readonly number[]): boolean =>
          i === 0 || parts[i - 1] !== part,
      );
      const clock: readonly number[] = frames.map((at: number): number =>
        Math.abs(c.times[at]! - c.times[k]!),
      );
      const certify = audited.map((part: number) =>
        prepareHumanLinkCertificateCertify(
          c.setups[a]!.body.tangle.parts[part]!.offset,
        ),
      );
    // Where each part of the model lies among the audited ones, -1 for none.
      const places: number[] = c.setups[a]!.body.tangle.parts.map(
        (): number => -1,
      );
      audited.forEach((part: number, p: number): void => {
        places[part] = p;
      });
      const stationary: HumanArmTrajectoryBox[] = [];
      const reachable: readonly IReachable[] = c.reachable[a]![k]!.map(
      (shape: number): IReachable => {
        const s: IAutoMovieMotionHumanArmGeometry.IShape = frame.shapes[shape]!;
        const carries = frames.map((at: number) =>
          prepareHumanArmSweepHalfStepCarry(c, a, k, at, shape),
        );
        const readStep = prepareHumanArmTrajectoryDeepestStep(c, a, k, shape);
        const box: HumanArmTrajectoryBox = humanArmTrajectoryShapeBox(s);
        const fixed: boolean = path.every((at: number): boolean => {
          const then: IAutoMovieMotionHumanArmGeometry.IShape | undefined =
            c.frames[a]![at]!.shapes[shape];
          return (
            then === undefined ||
            then.part !== s.part ||
            then.bone !== s.bone ||
            samePose(s.pose, then.pose)
          );
        });
        const slot: number = fixed ? stationary.length : -1;
        if (fixed) stationary.push(box);
        return {
          box,
          slot,
          carries,
          bound: prepareHumanArmSweepBound(clock, carries),
          steps: path.map((end, i) =>
            readStep(frames[i]!, end, carries[i]!, carries[i + 1]!),
          ),
          index: shape,
          shape: s,
          fixedSolid: prepareFixedArmCollisionSolid(frame, shape),
          related: audited.map(
            (part: number): boolean => frame.related[part]?.[s.part] === true,
          ),
        };
      },
    );
      const candidates: ReturnType<typeof prepareHumanArmTrajectoryBoxCandidates> =
      prepareHumanArmTrajectoryBoxCandidates(stationary);
      return (
      placed: readonly IAutoMovieMotionHumanArmGeometry.IPlaced[],
      near: IHumanArmSweepStepNear,
      colliders?: (at: number) => IPlacedHumanArmColliders,
    ): ISwept[] => {
        const from: IAutoMovieMotionHumanArmGeometry.IPlaced = placed[k]!;
        const out: ISwept[] = [];
        const moving: IHumanArmSweepStepTravel = travel(from, near);
        const parts: IHumanArmTrajectoryLinksLink[] = linked(
          from,
          colliders?.(k),
        );

    // The part's sphere screens the shape's over what either travels on the
    // way. Prepare the solids once only when there is a cast to certify.
        const close: IReachable[][] = parts.map((link, p): IReachable[] => {
      let travelled: number = 0;
      for (const probe of link.probes)
        travelled = Math.max(travelled, moving.probes[probe]!);
      let fixed: ReadonlySet<number> | undefined;
      return reachable.filter((shape: IReachable): boolean => {
        const { index, shape: s, related, slot, box, carries }: IReachable =
          shape;
        if (
          related[p] ||
          AutoMovieEngineVector3.distance(link.centre, s.centre) -
            link.radius -
            s.radius >=
            HUMAN_ARM_TRAJECTORY_REACH + travelled + moving.shapes[index]!
        )
          return false;
        if (slot >= 0) return (fixed ??= candidates(swept(), 0)).has(slot);
        return humanArmTrajectoryBoxGap(swept(carries, box), box) <= 0;
      });

      // Each TrajOpt step is a chord in this shape's frame. Its two endpoints
      // are its Bernstein controls, so their radius-inflated box encloses the
      // swept probe (Drake a09e193, AddPositionBounds' convex-hull bound).
      function swept(
        carry?: IReachable["carries"],
        target?: HumanArmTrajectoryBox,
      ): HumanArmTrajectoryBox {
        const box: HumanArmTrajectoryBox = emptyHumanArmTrajectoryBox();
        for (let i: number = 0; i < frames.length; ++i) {
          const arm: IAutoMovieMotionHumanArmGeometry.IPlaced =
            placed[frames[i]!]!;
          for (const probe of link.probes) {
            const point: IAutoMovieVector3 = points[i]!(arm, probe);
            includeHumanArmTrajectoryBall(
              box,
              carry === undefined ? point : carry[i]!(point).point,
              from.probes[probe]![1],
            );
          }
          if (target !== undefined && humanArmTrajectoryBoxGap(box, target) <= 0)
            break;
        }
        return box;
      }
    });
        const casts: boolean = parts.some(
      (link, i) =>
        link.solids.length !== 0 &&
        close[i]!.some(
          ({ shape }) => !c.rested(a, k, link.probes[0]!, shape.bone),
        ),
    );

    // The first cast frame uses the same part solids that screened the cast.
        const steps: IHumanArmTrajectoryLinksStep[] = casts
      ? frames.map(
          (at: number, i: number): IHumanArmTrajectoryLinksStep => ({
            at,
            solids:
              i === 0
                ? places.map((p: number) => parts[p]?.solids)
                : shaped[i - 1]!(placed[at]!, colliders?.(at)),
          }),
        )
      : [];
        for (let p: number = 0; p < parts.length; ++p) {
          const link: IHumanArmTrajectoryLinksLink = parts[p]!;
          for (const shape of close[p]!) {
        // A declared rest touches its shape by design: no cast certifies it,
        // and its probes are read on every step.
            const rested: boolean = c.rested(
              a,
              k,
              link.probes[0]!,
              shape.shape.bone,
            );
            const solid: AutoMovieEnginePhysicsGjkTypes.ISolid | undefined =
          rested || link.solids.length === 0 ? undefined : shape.fixedSolid();

        // The cast's certified clearance, metres; negative infinity where
        // no cast is read.
            function certified(from: number, through: number): number {
              return solid === undefined
                ? -Infinity
                : certify[p]!(
                    castHumanArmLink(
                      shape.carries,
                      steps,
                      link.part,
                      from,
                      through,
                    ),
                    solid,
                    0,
                  );
            }
            if (frames.length > 2 && certified(0, frames.length - 1) > 0) continue;

        // Conservative advancement over the steps (Mirtich 1996, ch. 3): a
        // step's cast is the hull of the part's solids' points at its two
        // frames, each within the points' travel since the last certified
        // step of that step's, and a hull's distance to a convex shape
        // changes no more than its points move, so a step that clearance
        // still covers is clear and its cast is not read.
            const bound: AutoMovieEngineMotionBound.IWindow | undefined =
          solid === undefined || frames.length <= 2
            ? undefined
            : shape.bound(steps, link.part);
            let anchor: number = -1;
            let margin: number = 0;
            for (let i: number = 0; i + 1 < frames.length; ++i) {
              const travelled: number | undefined =
            anchor >= 0
              ? bound?.travel(clock[anchor]!, clock[i + 1]!)
              : undefined;
              if (travelled !== undefined && margin > travelled) continue;
              const clearance: number =
            solid === undefined ? -Infinity : certified(i, i + 1);
              if (clearance > 0) {
                anchor = i;
                margin = clearance;
                continue;
              }
              const sweep: ISwept | undefined =
            shape.steps[i]!(placed, link);
              if (sweep !== undefined) out.push(sweep);
            }
          }
        }
        return out;
      };
    };
  }
}

/*
 * A shape in reach over an interval, and whether the audit leaves it unread
 * against each audit part.
 */
interface IReachable {
  index: number;
  box: HumanArmTrajectoryBox;
  slot: number;
  shape: IAutoMovieMotionHumanArmGeometry.IShape;
  fixedSolid: ReturnType<typeof prepareFixedArmCollisionSolid>;
  carries: readonly ReturnType<typeof prepareHumanArmSweepHalfStepCarry>[];
  bound: ReturnType<typeof prepareHumanArmSweepBound>;
  steps: readonly ReturnType<ReturnType<typeof prepareHumanArmTrajectoryDeepestStep>>[];
  related: readonly boolean[];
}

/** Whether a shape can share the window's world-frame box sweep. */
function samePose(a: IAutoMovieRigidTransform, b: IAutoMovieRigidTransform): boolean {
  return (
    a.position.x === b.position.x &&
    a.position.y === b.position.y &&
    a.position.z === b.position.z &&
    a.rotation.x === b.rotation.x &&
    a.rotation.y === b.rotation.y &&
    a.rotation.z === b.rotation.z &&
    a.rotation.w === b.rotation.w
  );
}
