import {
  AutoMovieEngineHingedArmSwivel,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAngleRange,
  IAutoMovieAxisFrame,
  IAutoMovieHingedArmSwivel,
  IAutoMovieHingedChainGeometry,
  IAutoMovieMotionHumanArmClearance,
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { decodeHumanArm } from "./decodeHumanArm";
import { encodeHumanArm } from "./encodeHumanArm";
import { placeHumanArm } from "./placeHumanArm";
import { resolveHumanArmChain } from "./resolveHumanArmChain";
import { solveHumanArmShoulder } from "./solveHumanArmShoulder";
import { prepareHumanArmTrajectoryDistal } from "./HumanArmTrajectoryDistal";
import { HumanArmTrajectoryModel } from "./HumanArmTrajectoryModel";
import { HumanArmTrajectoryPairs } from "./HumanArmTrajectoryPairs";
import { HumanArmTrajectorySweep } from "./HumanArmTrajectorySweep";
import { HUMAN_ARM_TRAJECTORY_SKIN } from "./HUMAN_ARM_TRAJECTORY_SKIN";
import { HUMAN_ARM_TRAJECTORY_SPEED } from "./HUMAN_ARM_TRAJECTORY_SPEED";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "./HUMAN_ARM_TRAJECTORY_TOLERANCE";
import { HUMAN_ARM_TRAJECTORY_TOUCH } from "./HUMAN_ARM_TRAJECTORY_TOUCH";
import { readHumanArmTravelStep } from "./readHumanArmTravelStep";
import { placeHumanArmGeometry } from "./placeHumanArmGeometry";
import { HumanArmTrajectoryOverlap } from "./HumanArmTrajectoryOverlap";
import { humanContactFreedomHeld } from "./humanContactFreedomHeld";
import { humanContactFreedomPoint } from "./humanContactFreedomPoint";

/*
 * Step a hand contact along a world-space site. Keeping the distal angles fixed
 * turns its offset into part of the elbow-to-contact link. The hinge equation
 * gives both flexion roots and each root's shoulder swivel circle. Search
 * outwards from the preceding shoulder orientation on both arcs and read the
 * actual rig and clearance at each candidate. Two additional circles retain the
 * incoming or authored hand attitude through native distal twist. A candidate's
 * contact is on its site within the region's disc and the model's tolerance,
 * the trajectory admission's own test.
 * Parameter c: Original action geometry and physical bounds.
 * Parameter a: Arm index in trajectory order.
 * Parameter k: The contact frame on the original action clock.
 * Parameter from: The adjacent frame on a continuation, omitted for terminal
 * components.
 * Returns: The reader, at source coordinates in the native arm chart, of the
 * nearest admitted continuation or representatives of the disconnected sampled
 * components.
 */
export function prepareHumanArmTrajectoryContactCircle(
  c: HumanArmTrajectoryModel.IContext,
  a: number,
  k: number,
  from?: number,
): (reference: readonly number[]) => number[][] {
  const authored: HumanArmTrajectoryModel.ISite | undefined = c.sites[a]![k];
  if (authored === undefined || authored.on !== undefined)
    return (): number[][] => [];
  // Bound after narrowing: the reader's helpers below read it.
  const site: HumanArmTrajectoryModel.ISite = authored;
  const setup: IAutoMovieMotionHumanArmGeometry.ISetup = c.setups[a]!;
  const frame: IAutoMovieMotionHumanArmGeometry.IFrame = c.frames[a]![k]!;
  const interval: number = from === undefined ? k : Math.min(from, k);
  const forward: boolean = from !== undefined && from < k;
  // The frames an interval's step is read between.
  const before: IAutoMovieMotionHumanArmGeometry.IFrame =
    c.frames[a]![interval]!;
  const after: IAutoMovieMotionHumanArmGeometry.IFrame | undefined =
    c.frames[a]![interval + 1];
  const distal: ReturnType<typeof prepareHumanArmTrajectoryDistal> =
    prepareHumanArmTrajectoryDistal(setup);
  const ranged: ReturnType<typeof HumanArmTrajectoryModel.prepareRanged> =
    HumanArmTrajectoryModel.prepareRanged(c, a);
  const hinge: IAutoMovieVector3 = setup.basis(
    setup.bones.lower,
    "contact swivel",
  ).flexion;
  const flexion: IAutoMovieAxisFrame | undefined =
    AutoMovieEngineHumanoidRestFrame[setup.bones.lower]?.flexion;
  const sign: number = flexion?.sign ?? 1;
  const neutral: number = flexion?.neutral ?? 0;
  const upperRotation: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.multiply(
      frame.parent.rotation,
      setup.rest.upper.rotation,
    );
  const bound: IAutoMovieAngleRange | null | undefined =
    setup.constraint.lower?.flexion;
  const low: number | null = AutoMovieEngineKinematics.toRigAngle(
    bound?.min ?? null,
    flexion,
  );
  const high: number | null = AutoMovieEngineKinematics.toRigAngle(
    bound?.max ?? null,
    flexion,
  );
  const rad: number = Math.PI / 180;
  const range: IAutoMovieHingedChainGeometry["range"] =
    low === null || high === null
      ? undefined
      : { min: Math.min(low, high) * rad, max: Math.max(low, high) * rad };
  // The contact is on its site within the region's disc and the model's own
  // tolerance, metres: what the trajectory's admission accepts (a site
  // missed only past `HumanArmTrajectoryModel.TOLERANCE` beyond its disc), so a zero disc is not
  // asked to hold to the rounding of the fit.
  // A touch is met exactly (`HUMAN_ARM_TRAJECTORY_TOUCH`).
  const reach: number =
    site.touch === true
      ? HUMAN_ARM_TRAJECTORY_TOUCH / 1000
      : site.disc + HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000;
  // The pairs' cut (`HumanArmTrajectoryPairs.deepest`) that leaves unread
  // only pairs whose bounding spheres show them shallower than a refusal,
  // the skin and the tolerance: the candidate's verdict reads no other.
  const refuses: number = -(
    HUMAN_ARM_TRAJECTORY_SKIN + HUMAN_ARM_TRAJECTORY_TOLERANCE
  );
  // A probe's step past this refuses the candidate, millimetres.
  const limit: number =
    from === undefined
      ? Infinity
      : HumanArmTrajectoryModel.prepareStepLimit(c)(interval) +
        HUMAN_ARM_TRAJECTORY_TOLERANCE;
  // A swivel about the shoulder-to-contact axis carries the elbow on a
  // circle (Tolani, Goswami and Badler 2000, section 3.2), so a candidate's
  // elbow lies at least the chord 2 r sin(offset / 2) from the branch's
  // centre, up to the chart's draw-back near the antipode, which moves the
  // elbow at most the upper arm's length times `AutoMovieEngineRomTolerance` (`slack`).
  // The step is a rigid reading of the elbow's place in this frame
  // (`readHumanArmTravelStep`), so the candidate's step is at least
  // that chord, less the centre's own step and the slack: past the offset
  // where that exceeds the step limit, a candidate whose shoulder its ranges
  // leave as the circle places it is refused by its elbow's step before its
  // forward kinematics, probes and pairs are read.
  const slack: number =
    AutoMovieEngineVector3.length(setup.rest.lower.translation) *
    AutoMovieEngineRomTolerance *
    rad;
  function beyond(branch: IBranch, swivel: number): boolean {
    if (branch.circle === undefined) return false;
    const offset: number =
      Math.abs(((((swivel - branch.center) % 360) + 540) % 360) - 180) * rad;
    return (
      1000 *
        (2 * (branch.circle.radius - slack) * Math.sin(offset / 2) -
          2 * slack -
          branch.circle.step) >
      limit
    );
  }
  return (reference: readonly number[]): number[][] => {
    const prior: IAutoMovieMotionHumanArmGeometry.IPlaced | undefined =
      from === undefined
        ? undefined
        : placeHumanArm(setup, c.frames[a]![from]!, reference);
    const chainBefore: ReturnType<typeof resolveHumanArmChain> =
      resolveHumanArmChain(setup, frame, reference);
    const contact: IAutoMovieVector3 = HumanArmTrajectoryPairs.pad(
      chainBefore,
      site.contact,
    );
    const above: IAutoMovieQuaternion = AutoMovieEngineQuaternion.multiply(
      chainBefore.upper,
      setup.rest.lower.rotation,
    );
    const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(above),
      AutoMovieEngineVector3.subtract(contact, chainBefore.elbow),
    );
    const link: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.fromAxisAngle(
        hinge,
        -AutoMovieEngineKinematics.toRigAngle(reference[3]!, flexion)!,
      ),
      local,
    );
    const geometry: Omit<
      Parameters<typeof AutoMovieEngineHingedArmSwivel.prepare>[0],
      "endOffset"
    > = {
      upper: {
        worldPosition: chainBefore.shoulder,
        worldRotation: upperRotation,
      },
      midOffset: setup.rest.lower.translation,
      midRest: setup.rest.lower.rotation,
      hinge,
    };
    const wanted: IAutoMovieQuaternion = solveHumanArmShoulder(
      setup,
      reference,
    );
    // The branches that put the elbow-to-contact link's end at a point.
    function branchesOf(
      offset: IAutoMovieVector3,
      point: IAutoMovieVector3,
      hand?: IAutoMovieQuaternion,
    ): IBranch[] {
      const target: IAutoMovieHingedArmSwivel.IPreparedTarget =
        AutoMovieEngineHingedArmSwivel.prepare({
          ...geometry,
          endOffset: offset,
        }).target(point, range);
      const out: IBranch[] = [];
      for (const stop of target.branches() ?? []) {
        if (stop.shortfall > reach) continue;
        const turn: IAutoMovieHingedArmSwivel.IHarmonic | undefined =
          target.harmonic?.(stop.theta);
        if (turn === undefined) continue;
        out.push({
          angle: (stop.theta / rad) * sign + neutral,
          center:
            (2 * Math.atan2(dot(wanted, turn.sine), dot(wanted, turn.cosine))) /
            rad,
          pose: turn.pose(),
          hand,
        });
      }
      return out;
    }
    // The hand as it stood, and as the site asks it, turned to the twist it
    // stood at by the site's free turns (`humanContactFreedomHeld`).
    const hands: IAutoMovieQuaternion[] =
      site.rotation === undefined
        ? [chainBefore.hand]
        : [
            chainBefore.hand,
            humanContactFreedomHeld(
              site.rotation,
              site.freedom,
              chainBefore.hand,
            ),
          ];
    const branches: IBranch[] = [
      ...branchesOf(link, site.point),
      ...hands.flatMap((hand: IAutoMovieQuaternion): IBranch[] =>
        branchesOf(
          setup.rest.hand.translation,
          AutoMovieEngineVector3.subtract(
            // The site's point as that hand moves it round a ball; a slide along
            // a bar starts at the site itself.
            humanContactFreedomPoint(
              site.point,
              site.rotation,
              site.freedom,
              site.point,
              hand,
            ),
            AutoMovieEngineQuaternion.rotateVector(hand, site.contact),
          ),
          hand,
        ),
      ),
    ];
    // The arm's coordinates at a swivel of a branch, before its ranges.
    function raw(branch: IBranch, swivel: number): number[] {
      const arm: IAutoMovieMotionHumanArmClearance.IArm = decodeHumanArm(
        setup,
        reference,
        branch.pose(swivel).upper,
      );
      return encodeHumanArm(setup, {
        ...arm,
        lower: [branch.angle, arm.lower[1], arm.lower[2]],
      });
    }
    // The elbow's step from the frame before to a point of this frame.
    function stepped(elbow: IAutoMovieVector3): number {
      return AutoMovieEngineVector3.length(
        forward
          ? readHumanArmTravelStep(before, after!, prior!.elbow, elbow)
          : readHumanArmTravelStep(before, after!, elbow, prior!.elbow),
      );
    }
    const candidates: IBranch[] =
      prior === undefined
        ? branches
        : branches.map((branch: IBranch): IBranch => {
            const centre: IAutoMovieVector3 = resolveHumanArmChain(
              setup,
              frame,
              raw(branch, branch.center),
            ).elbow;
            const opposite: IAutoMovieVector3 = resolveHumanArmChain(
              setup,
              frame,
              raw(branch, branch.center + 180),
            ).elbow;
            return {
              ...branch,
              circle: {
                radius: AutoMovieEngineVector3.distance(centre, opposite) / 2,
                step: stepped(centre),
              },
            };
          });
    function check(branch: IBranch, swivel: number): number[] | undefined {
      const unranged: number[] = raw(branch, swivel);
      const inRange: number[] = ranged(unranged);
      if (
        inRange[0] === unranged[0] &&
        inRange[1] === unranged[1] &&
        inRange[2] === unranged[2] &&
        beyond(branch, swivel)
      )
        return undefined;
      const q: number[] =
        branch.hand === undefined
          ? inRange
          : distal(
              resolveHumanArmChain(setup, frame, inRange).upper,
              branch.hand,
              inRange,
            );
      const chain: ReturnType<typeof resolveHumanArmChain> =
        resolveHumanArmChain(setup, frame, q);
      const palm: IAutoMovieVector3 = HumanArmTrajectoryPairs.pad(
        chain,
        site.contact,
      );
      if (
        AutoMovieEngineVector3.distance(
          palm,
          humanContactFreedomPoint(
            site.point,
            site.rotation,
            site.freedom,
            palm,
            chain.hand,
          ),
        ) > reach
      )
        return undefined;
      // A site that declares its contact's freedom holds the hand's frame in
      // every other turn (`HumanArmTrajectoryTerms.TURN`), and the swivel is the
      // arm's one freedom: a candidate whose wrist its range turns off the asked
      // attitude keeps the contact's point but not the hand's frame, and is
      // refused. A site with no declared freedom leaves the turn to the
      // objective.
      if (
        site.freedom !== undefined &&
        site.rotation !== undefined &&
        HumanArmTrajectoryPairs.angle(
          chain.hand,
          humanContactFreedomHeld(site.rotation, site.freedom, chain.hand),
        ) > AutoMovieEngineRomTolerance
      )
        return undefined;
      const placed: IAutoMovieMotionHumanArmGeometry.IPlaced =
        placeHumanArmGeometry(setup, frame, chain, true);

      // Every test below can only refuse the candidate, so the cheapest go
      // first: the probes' steps, three distances, before the pairs and the
      // sweep, which read the body's shapes.
      const start: IAutoMovieMotionHumanArmGeometry.IPlaced | undefined =
        prior === undefined ? undefined : forward ? prior : placed;
      const end: IAutoMovieMotionHumanArmGeometry.IPlaced | undefined =
        prior === undefined ? undefined : forward ? placed : prior;
      if (start !== undefined && end !== undefined) {
        for (const probe of HUMAN_ARM_TRAJECTORY_SPEED) {
          const delta: IAutoMovieVector3 = readHumanArmTravelStep(
            before,
            after!,
            start.probes[probe]![0],
            end.probes[probe]![0],
          );
          if (1000 * AutoMovieEngineVector3.length(delta) > limit)
            return undefined;
        }
      }

      // A pair refuses only past the skin and the tolerance, so a pair whose
      // bounding sphere shows it short of that is left unread (`refuses`).
      for (const pair of HumanArmTrajectoryPairs.deepest(
        c,
        a,
        k,
        placed,
        refuses,
        rejectsPair,
      ))
        if (rejectsPair(pair.short)) return undefined;
      for (const pair of HumanArmTrajectoryOverlap.embedded(
        c,
        a,
        k,
        placed,
        refuses,
      ))
        if (rejectsPair(pair.short)) return undefined;
      // One frame step, its colliders' cast, as the frame grid reads it.
      if (start !== undefined && end !== undefined) {
        const step: IAutoMovieMotionHumanArmGeometry.IPlaced[] = [];
        step[interval] = start;
        step[interval + 1] = end;
        for (const sweep of HumanArmTrajectorySweep.links(c, a, interval, step, {
          at: interval + 1,
          placed: end,
          path: [{ at: interval + 1, placed: end }],
        }))
          if (
            1000 * (sweep.lower - sweep.clear) >
            HUMAN_ARM_TRAJECTORY_TOLERANCE
          )
            return undefined;
      }
      return q;
    }
    if (from === undefined) {
      // A terminal site's circular runs can be disconnected. A midpoint of
      // each sampled run leaves the largest angular interval to its ends,
      // and each retained center still undergoes actual FK and sweep checks.
      const out: number[][] = [];
      for (const branch of candidates) {
        const samples: (number[] | undefined)[] = [];
        for (
          let turn: number = 0;
          turn < 360;
          turn += AutoMovieEngineHingedArmSwivel.STEP
        )
          samples.push(check(branch, branch.center + turn));
        let gap: number = 0;
        while (gap < samples.length && samples[gap] !== undefined) ++gap;
        if (gap === samples.length) {
          out.push(samples[0]!);
          continue;
        }
        let run: number = 0;
        for (let j: number = 1; j <= samples.length; ++j) {
          const i: number = (gap + j) % samples.length;
          if (samples[i] !== undefined) {
            ++run;
            continue;
          }
          if (run > 0)
            out.push(
              samples[
                (i - 1 - Math.floor((run - 1) / 2) + samples.length) %
                  samples.length
              ]!,
            );
          run = 0;
        }
      }
      return out;
    }
    for (
      let offset: number = 0;
      offset <= 180;
      offset += AutoMovieEngineHingedArmSwivel.STEP
    ) {
      for (const branch of candidates) {
        const positive: number[] | undefined = check(
          branch,
          branch.center + offset,
        );
        if (positive !== undefined) return [positive];
        if (offset === 0 || offset === 180) continue;
        const negative: number[] | undefined = check(
          branch,
          branch.center - offset,
        );
        if (negative !== undefined) return [negative];
      }
    }
    return [];
  };
}

/*
 * Whether an arm at a frame holds the hand's frame its site asks: no site,
 * a site on another arm, one that asks no attitude or one that declares no
 * freedom asks nothing of it; otherwise the hand's world rotation is the
 * site's, turned with the hand by the site's free turns
 * (`humanContactFreedomHeld`), to `HumanArmTrajectoryTerms.TURN`.
 * Parameter c: The trajectory's context.
 * Parameter a: The arm.
 * Parameter k: The frame.
 * Returns: The reader of whether the frame keeps the held contact's frame, at
 * the arm's coordinates there.
 */
export function preparePinnedHumanArmContact(
  c: HumanArmTrajectoryModel.IContext,
  a: number,
  k: number,
): (q: readonly number[]) => boolean {
  const site: HumanArmTrajectoryModel.ISite | undefined = c.sites[a]![k];
  if (
    site === undefined ||
    site.on !== undefined ||
    site.rotation === undefined ||
    site.freedom === undefined
  )
    return (): boolean => true;
  const { rotation, freedom }: HumanArmTrajectoryModel.ISite = site;
  const setup: IAutoMovieMotionHumanArmGeometry.ISetup = c.setups[a]!;
  const frame: IAutoMovieMotionHumanArmGeometry.IFrame = c.frames[a]![k]!;
  return (q: readonly number[]): boolean => {
    const hand: IAutoMovieQuaternion = resolveHumanArmChain(
      setup,
      frame,
      q,
    ).hand;
    return (
      HumanArmTrajectoryPairs.angle(
        hand,
        humanContactFreedomHeld(rotation, freedom, hand),
      ) <= AutoMovieEngineRomTolerance
    );
  };
}

/*
 * A reachable flexion root and its nearest shoulder swivel in degrees.
 */
interface IBranch {
  /*
   * Clinical elbow flexion, degrees.
   */
  angle: number;
  /*
   * Swivel nearest the incoming shoulder, degrees.
   */
  center: number;
  /*
   * Native shoulder pose at a swivel, degrees.
   */
  pose: IAutoMovieHingedArmSwivel.IPoseResult;
  /*
   * World hand attitude for a wrist-targeted circle.
   */
  hand?: IAutoMovieQuaternion;
  /*
   * The elbow's circle about the swivel axis, prepared for continuation.
   */
  circle?: ICircle;
}

/*
 * A branch's elbow circle as a continuation reads it.
 */
interface ICircle {
  /*
   * The circle's radius, metres.
   */
  radius: number;
  /*
   * The elbow's step at the branch's centre from the frame before, metres.
   */
  step: number;
}

/*
 * Whether an established pair's depth exceeds the same admission slack.
 */
function rejectsPair(short: number): boolean {
  return short - HUMAN_ARM_TRAJECTORY_SKIN > HUMAN_ARM_TRAJECTORY_TOLERANCE;
}

/*
 * Inner product of quaternion coefficients in the native swivel harmonic.
 */
function dot(a: IAutoMovieQuaternion, b: IAutoMovieQuaternion): number {
  return a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w;
}
