import {
  AutoMovieEngineMotionChain,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieEffector,
  IAutoMovieMotionChain,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * A swing key's carpus or hock fold: the bent link turned to that key's share of
 * the gait's peak flexion and the two links above it closing the foot's joint
 * onto its goal, the bent link and the tip fused into one segment as ozz-animation's
 * IKTwoBoneJob closes its mid joint (744eb9d,
 * src/animation/runtime/ik_two_bone_job.cc, MIT). Where that segment cannot
 * close the triangle, the flexion eases back from the peak to where it just
 * can, so the fold never moves the foot.
 */
export namespace leggedSwingFold {
  export interface IBound {
    /* The folded link's index in its chain, the next-to-last. */
    index: number;

    /* The unit flexion axis of the folded link's joint. */
    axis: IAutoMovieVector3;

    /* The fold's sign along that axis. */
    direction: 1 | -1;
  }

  /*
   * A fold on a chain of four or five freely turning links at its next-to-last
   * link with a flexion axis; none otherwise.
   */
  export function bind(
    chain: readonly IAutoMovieMotionChain.ILink[],
    fold: IAutoMovieEffector.ISwingFold,
  ): IBound | null {
    const index: number = chain.findIndex(
      (joint: IAutoMovieMotionChain.ILink): boolean => joint.link === fold.link,
    );
    const axis: IAutoMovieVector3 | undefined = chain[index]?.axes?.flexion;
    const length: number =
      axis === undefined ? 0 : AutoMovieEngineVector3.length(axis);
    if (
      (chain.length !== 4 && chain.length !== 5) ||
      index !== chain.length - 2 ||
      axis === undefined ||
      !Number.isFinite(length) ||
      !(length > 0) ||
      (fold.direction !== 1 && fold.direction !== -1) ||
      chain.some(
        (joint: IAutoMovieMotionChain.ILink): boolean =>
          joint.limit.type !== "free",
      )
    )
      return null;
    return {
      index,
      axis: AutoMovieEngineVector3.scale(axis, 1 / length),
      direction: fold.direction,
    };
  }

  /*
   * A swing key's articulation folded by `degrees`: `rotations` is the leg's
   * reach at the key, `tip` and `rotation` the foot joint's goal and the tip
   * link's world attitude there, `side` the pair's rest bend side in the frame
   * that carries it (`leggedArticulation.side`). Unchanged when that side
   * lies along the line to the foot or no flexion toward the peak closes it.
   */
  export function prepareFolded(
    bound: IBound,
    chain: readonly IAutoMovieMotionChain.ILink[],
  ): (
    parent: IAutoMovieRigidTransform,
    rotations: readonly IAutoMovieQuaternion[],
    tip: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
    degrees: number,
    side: IAutoMovieVector3,
  ) => readonly IAutoMovieQuaternion[] {
    const n: number = chain.length;
    const bent: number = bound.index;
    const upper: number = n - 4;
    const lower: number = n - 3;
    const a: number = AutoMovieEngineVector3.length(
      chain[lower]!.rest.position,
    );
    // Each link's world frame from its parent's, by its rest placement.
    const advances: ReturnType<typeof prepareAdvance>[] = chain.map(
      (link: IAutoMovieMotionChain.ILink): ReturnType<typeof prepareAdvance> =>
        prepareAdvance(link.rest),
    );

    // The fused segment from the bent joint's parent joint to the foot's
    // joint, in the lower link's frame: u + R(rest) R(axis, theta) v, whose
    // squared length is p + q cos(theta) + r sin(theta).
    const u: IAutoMovieVector3 = chain[bent]!.rest.position;
    const v: IAutoMovieVector3 = chain[n - 1]!.rest.position;
    const k: IAutoMovieVector3 = bound.axis;
    // The turn of the bent link about its fixed flexion axis, by the angle.
    const flexed: (degrees: number) => IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.prepareAxisAngle(k);
    const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(chain[bent]!.rest.rotation),
      u,
    );
    const along: number = AutoMovieEngineVector3.dot(v, k);
    const perpendicular: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      v,
      AutoMovieEngineVector3.scale(k, along),
    );
    const p: number =
      AutoMovieEngineVector3.dot(u, u) +
      AutoMovieEngineVector3.dot(v, v) +
      2 * AutoMovieEngineVector3.dot(local, k) * along;
    const q: number = 2 * AutoMovieEngineVector3.dot(local, perpendicular);
    const r: number =
      2 * AutoMovieEngineVector3.dot(local, AutoMovieEngineVector3.cross(k, v));
    // The same squared length as one sinusoid, for the closed form below.
    const amplitude: number = Math.hypot(q, r);
    const phase: number = Math.atan2(r, q);
    function squared(theta: number): number {
      return p + q * Math.cos(theta) + r * Math.sin(theta);
    }
    return (
      parent: IAutoMovieRigidTransform,
      rotations: readonly IAutoMovieQuaternion[],
      tip: IAutoMovieVector3,
      rotation: IAutoMovieQuaternion,
      degrees: number,
      side: IAutoMovieVector3,
    ): readonly IAutoMovieQuaternion[] => {
      let base: IAutoMovieRigidTransform = parent;
      for (let j: number = 0; j < upper; ++j)
        base = advances[j]!(base, rotations[j]!);
      const first: IAutoMovieRigidTransform = advances[upper]!(
        base,
        rotations[upper]!,
      );
      const root: IAutoMovieVector3 = first.position;
      const distance: number = AutoMovieEngineVector3.distance(tip, root);
      const low: number = (distance - a) ** 2;
      const high: number = (distance + a) ** 2;
      const peak: number = (bound.direction * degrees * Math.PI) / 180;
      let theta: number = peak;
      const reached: number = squared(peak);
      if (reached < low || reached > high) {
        // Ease the flexion back toward zero to where the segment just closes
        // the triangle: q cos + r sin = bound - p, solved in closed form.
        let best: number | null = null;
        for (const bound2 of [low, high]) {
          const cosine: number = (bound2 - p) / amplitude;
          if (!(amplitude > 0) || Math.abs(cosine) > 1) continue;
          const spread: number = Math.acos(cosine);
          for (const candidate of [phase + spread, phase - spread]) {
            // The same turn within one revolution of zero, on the peak's side.
            const wrapped: number =
              candidate - 2 * Math.PI * Math.round(candidate / (2 * Math.PI));
            if (
              Math.sign(wrapped) !== Math.sign(peak) ||
              Math.abs(wrapped) > Math.abs(peak)
            )
              continue;
            if (best === null || Math.abs(wrapped) > Math.abs(best))
              best = wrapped;
          }
        }
        if (best === null) return rotations;
        theta = best;
      }
      const flexion: IAutoMovieQuaternion = flexed((theta * 180) / Math.PI);
      const point: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        u,
        AutoMovieEngineQuaternion.rotateVector(
          AutoMovieEngineQuaternion.multiply(
            chain[bent]!.rest.rotation,
            flexion,
          ),
          v,
        ),
      );
      // The pair bends to its rest side in the frame that carries it, as ozz's
      // pole_vector holds the bend plane.
      const line: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        tip,
        root,
      );
      const pole: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        base.rotation,
        side,
      );
      const across: number = AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(
          pole,
          AutoMovieEngineVector3.scale(
            line,
            AutoMovieEngineVector3.dot(pole, line) /
              AutoMovieEngineVector3.dot(line, line),
          ),
        ),
      );
      if (!(across > STRAIGHT)) return rotations;
      // The reach's point is the folded foot joint at this read's flexion, so
      // the reader of this one reach is prepared here, on that point.
      const pair: IAutoMovieMotionChain.IReachResult =
        AutoMovieEngineMotionChain.prepareReach({
          chain: [chain[upper]!, chain[lower]!],
          point,
          solver: { type: "twoBone" },
        })({
          base: [rotations[upper]!, rotations[lower]!],
          parent: base,
          target: tip,
          pole: AutoMovieEngineVector3.add(root, pole),
        });
      const folded: IAutoMovieQuaternion[] = [...rotations];
      folded[upper] = pair.rotations[0]!;
      folded[lower] = pair.rotations[1]!;
      folded[bent] = flexion;
      const carried: IAutoMovieRigidTransform = advances[bent]!(
        advances[lower]!(advances[upper]!(base, folded[upper]!), folded[lower]!),
        flexion,
      );
      folded[n - 1] = AutoMovieEngineQuaternion.normalize(
        AutoMovieEngineQuaternion.multiply(
          AutoMovieEngineQuaternion.inverse(
            AutoMovieEngineQuaternion.multiply(
              carried.rotation,
              chain[n - 1]!.rest.rotation,
            ),
          ),
          rotation,
        ),
      );
      return folded;
    };
  }
}

/*
 * The sine below which the pair reads as straight along its target, so its
 * middle joint names no bend plane; a thousand times the two-link closed
 * form's own refusal.
 */
const STRAIGHT: number = 1e-6;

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
