import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieMotionHumanActionName,
  IAutoMovieHumanLimbReference,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanResolveHumanPosture,
  IAutoMovieMotionHumanStagger,
  IAutoMovieMotionHumanTiming,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanCut } from "../../authoring/AutoMovieMotionHumanCut";
import { HUMAN_ARM_TRAJECTORY_STEP } from "../../compose/internal/HUMAN_ARM_TRAJECTORY_STEP";
import { composeMotionHumanAction } from "../../compose/internal/composeMotionHumanAction";
import { humanBaseStill } from "../../compose/internal/humanBaseStill";
import { humanTimingSeconds } from "../../compose/internal/humanTimingSeconds";
import { motionClock } from "../../internal/phase-clock/motionClock";
import { HUMAN_ARM_TRAJECTORY_TOLERANCE } from "../../posture/internal/HUMAN_ARM_TRAJECTORY_TOLERANCE";
import type { IPrepareHumanKnotTrajectoryTrajectory } from "../../internal/posture-curves/IPrepareHumanKnotTrajectoryTrajectory";
import { prepareHumanAdaptiveKnots } from "../../internal/posture-curves/prepareHumanAdaptiveKnots";
import { prepareHumanLimbReference } from "../../posture/internal/prepareHumanLimbReference";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { StaggerFeet } from "./StaggerFeet";
import { prepareStaggerArms } from "../../internal/human-reaction/balance/prepareStaggerArms";
import { prepareStaggerResolved } from "../../internal/human-reaction/balance/prepareStaggerResolved";
import { prepareStaggerRocking } from "../../internal/human-reaction/balance/prepareStaggerRocking";
import { staggerBounds } from "./staggerBounds";
import { staggerContacts } from "../../internal/human-reaction/balance/staggerContacts";
import { staggerRecover } from "./staggerRecover";
import { staggerRecovery } from "./staggerRecovery";
import { staggerResolved } from "./staggerResolved";
import { staggerShift } from "../../internal/human-reaction/balance/staggerShift";

/*
 * A stagger: a blow pushes the centre of mass past the base of support and
 * recovery steps catch it.
 *
 * The centre of mass moves over the floor as an inverted pendulum of Hof's leg
 * length, 1.34 hip heights (Hof, Gazendam and Sinke 2005, J Biomech 38:1), from
 * the blow's speed along the push, its centre of pressure always as near the
 * extrapolated centre of mass `x + v / omega0`, `omega0 = sqrt(g / l)`, as the
 * bearing feet reach: on it, which holds it, or at the nearest point of their
 * outline, from which it runs on (Hof 2008, Hum Mov Sci 27:112). After the push
 * it moves without a jump: a weight shift carries it onto the stance foot
 * before each step, ending where the swing holds it, and onto a landed foot
 * only by the next shift, never at a touch-down. Each recovery step chooses its
 * time and its place within measured bounds, as capture-point stepping does
 * (Koolen et al. 2012, Int J Robot Res 31:1094; Griffin et al. 2017): the
 * weight shifts onto the stance foot over both feet, the foot swings in its
 * direction's step time and lands the sole point it lands on as near the
 * extrapolated centre of mass as its reachable footstep region allows, and the
 * body is caught once the extrapolated centre of mass lies inside the base the
 * two feet make. The region is the stance foot's: within its direction's
 * longest recovery step of where the foot stood beside the stance foot; a step
 * past it shortens toward the stance foot. The legs then admit each step at its
 * mid-swing and its landing, under the pelvis the centre of mass carries there:
 * each planted leg's reach, knee flexion and thigh extension as a two-bone
 * chain, and crossed legs clear of each other as the tangle audit reads them
 * (`staggerAdmission`, `walkLegClearance`); a step they do not hold refuses its
 * order of the feet. The legs may cross, a sole's length in front of or behind
 * the stance foot: a footstep planner's region on the stepping foot's own side
 * of the stance foot (Deits and Tedrake 2014) keeps a walking robot's legs
 * apart, but it forbids the crossover step people take in most lateral
 * recoveries, so it is not this region. Every order of the feet over up to four
 * steps is tried, the fewest steps first, so capture is monotone in the push's
 * speed; the order preferred alternates its feet forward and backward (Maki and
 * McIlroy 1997), beginning with the foot further along the push, the rear foot
 * for a push backward, and pushed sideways begins with the leg the push
 * unloads, which crosses in front of or behind the loaded one (Maki, McIlroy
 * and Perry 1996: 96% of lateral stepping responses), the loaded leg's
 * side-step being the other order. The bounds are those of younger adults at
 * the threshold of balance recovery: an 82 ms reaction and a 138 ms weight
 * shift before the first step (Cyr, Moglo and Smeesters 2005), steps of 238,
 * 176 and 193 ms and up to 0.59, 0.38 and 0.42 statures forward, sideways and
 * backward (Telonio, Cyr, Moglo and Smeesters 2005), read between those
 * directions on an ellipse; the leg a sideways push unloads leaves the floor
 * 20% sooner and swings 70% longer than a forward or backward step (Maki,
 * McIlroy and Perry 1996, `LATERAL`). A foot stepping forward strikes with its
 * heel and one stepping backward lands on its forefoot (Grasso, Bianchi and
 * Lacquaniti 1998). A push four steps do not catch is a fall, as people take up
 * to four recovery steps (Debelle, Maganaris and O'Brien 2021): it is refused,
 * naming the fastest push the body catches that way.
 *
 * Once caught, the other foot closes at least at the entry's stance width, as
 * far ahead or behind as stands the middle of the two ankles, as the entry
 * stood over its own, under where the extrapolated centre of mass will be when
 * it lands, and the close holds only with the extrapolated centre of mass then
 * inside the two feet's base (Hof 2008). The extrapolated centre of mass then
 * tracks a minimum-jerk trajectory to where the body stood over its feet, its
 * centre of pressure placed by the divergent component's tracking law inside
 * the base (Englsberger, Ott and Albu-Schaffer 2015), and the centre of mass
 * follows it, `x' = omega0 (xi - x)`, until both rest within a millimetre.
 *
 * The body over its feet is read at each second from prepared trajectories
 * (`StaggerFeet`): the trunk bends about the hips against the fall, the hip
 * strategy (Horak and Nashner 1986, J Neurophysiol 55:1369), by the inclination
 * of the extrapolated centre of mass's lead over the pendulum's length, bounded
 * by the hip's extension and eased in from the measured reaction
 * (`staggerLean`, the relation provisional); the pelvis carries the centre of
 * mass's trajectory less the shift that tilt makes of it, and is lowered to the
 * height its planted legs allow, as the walk settles its pelvis
 * (`walkReach.ground`), each heel rising about its ball where the ankle runs
 * out of room. A stepping foot first rises clear of the floor by the minimum
 * toe clearance of walking (`walkFoot.CLEARANCE`, Killeen et al. 2017), over
 * the share of its swing a walking foot takes to set down from that height,
 * then swings as a walking foot swings (`walkFoot.prepareSwing`) to the stance
 * it lands in, bowed clear of the standing foot by the soles' own clearance in
 * closed form (`staggerSwingBow`) and held inside its leg's ranges and as high
 * over the floor as its swing carries it (`walkReach.swing`), so it leaves and
 * joins its stances where they stand.
 *
 * Both arms abduct as balance reactions, 9.4 degrees from 154 ms after the push
 * (the mean of the two arms' abduction within 200 ms of a backward release,
 * 10.7 and 8.0 degrees, at its measured onset; Weerdesteyn, Laing and
 * Robinovitch 2008, Exp Brain Res 186:571), held through the steps and let down
 * as the body settles, each let out further where it would pass into the body,
 * read once for the plan as a gait reads its carriage
 * (`HumanArmSwing.carriage`), at knots AutoKnots places (Vitenti et al. 2024,
 * arXiv:2412.13423), and interpolated between. The steps, the catch and the
 * settling are the body's dynamics, which no manner changes; the manner's tempo
 * scales the righting.
 *
 * The push is read where its source is as the plan begins, the causal read a
 * reaction makes (`ReactionSource`).
 *
 * A performer standing on one foot, a kicker mid-kick, catches no push: the
 * stagger is refused, naming the speed it can catch.
 */
export namespace stagger {
  /*
   * The action's name.
   */
  export const name: AutoMovieMotionHumanActionName = "stagger";

  /*
   * A stagger's content is a staged loss of balance, so its balance is judged
   * (`IAutoMovieMotionHumanActionLaw.physical`).
   */
  export const physical: boolean = true;

  /*
   * Cancel table: a stagger flows into a guard or a knockdown.
   */
  export const interrupts: IAutoMovieMotionHumanActionLaw["interrupts"] =
    AutoMovieMotionHumanCut.table({
      rows: [
        { target: "guard", window: "fromStroke", blend: "smooth" },
        { target: "knockdown", window: "anytime", blend: "quick" },
      ],
    });

  /*
   * A reaction interrupts whatever the body was doing, at any instant, as a
   * reflex.
   */
  export const accepts: IAutoMovieMotionHumanActionLaw["accepts"] =
    AutoMovieMotionHumanCut.table({
      rows: [{ target: "any", window: "anytime", blend: "reflex" }],
    });

  /*
   * A forward recovery step's landing after the push (`staggerBounds.LANDING`),
   * the step's time `perturb` reads.
   */
  export const LANDING: IAutoMovieMotionHumanTiming.Span =
    staggerBounds.LANDING;

  /*
   * Plan a stagger.
   * Parameter context: The action's context.
   * Returns: The plan.
   * When the speed is not positive or the manner is out of
   * range.
   * `parameter` on `speed` when no `STEPS` recovery
   * steps catch the push: a fall, with the fastest push the body catches that
   * way.
   */
  export function plan(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStagger.IParams>,
  ): IAutoMovieMotionHumanActionPlan {
    // The push and the recovery it asks for (`staggerRecovery`); a push no
    // `STEPS` steps catch is a fall, refused with the fastest push this body
    // catches that way.
    const admitted: staggerRecovery.IAdmitted = staggerRecovery(context);
    if (admitted.recovery === null)
      throw staggerRecovery.refusal(context, admitted);
    return recovered(context, admitted.recovery, admitted.fixed);
  }

  /*
   * Plan an admitted stagger: the steps, the catch and the settling of a
   * recovery `staggerRecovery` laid.
   * Parameter context: The action's context.
   * Parameter recovery: The recovery that catches the push.
   * Parameter fixed: The entry geometry the recovery was laid from.
   * Returns: The plan.
   */
  export function recovered(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStagger.IParams>,
    recovery: staggerRecover.IRecovery,
    fixed: staggerRecovery.Fixed,
  ): IAutoMovieMotionHumanActionPlan {
    const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
    const entry: IAutoMovieMotionHumanPosture = context.entry.posture;

    // The first step's landing, the instant the clock names the catch by.
    const swing: number = recovery.steps[0]!.land;
    const clock: IAutoMovieMotionClock = motionClock(recovery.settled, [
      { name: "tipped", time: 0.5 * swing },
      { name: "caught", time: swing },
      { name: "stroke", time: swing },
      { name: "relax", time: swing },
    ]);
    const duration: number = clock.end;
    const prepareFeet: ReturnType<typeof StaggerFeet.prepare> =
      StaggerFeet.prepare(body, context.entry, recovery, fixed.bend);
    const unshifted: StaggerFeet = prepareFeet();
    const settledEntry: number = unshifted.settle(0, unshifted.standing(0)).root
      .y;
    const reaction: number = humanTimingSeconds(staggerBounds.REACTION);
    const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
      AutoMovieEngineMotionSampling.prepareMinimumJerk();
    const base: IAutoMovieMotionHumanActionPlan = humanBaseStill(duration, {
      root: entry.root,
      yaw: entry.yaw,
      pitch: entry.pitch,
      roll: entry.roll,
      joints: entry.joints,
      limbs: {},
    });
    const rock: ReturnType<typeof prepareStaggerRocking> =
      prepareStaggerRocking(body, context.entry, recovery);
    const armsOf: ReturnType<typeof prepareStaggerArms> =
      prepareStaggerArms(body, context.entry, recovery, duration);

    // The plan under the root's level shift at a second (`residual` below), the
    // feet prepared under the same shift (`StaggerFeet.prepare`), each step's
    // landing reference and the arms' carriage read so far.
    function compose(
      shiftAt: (t: number) => IAutoMovieVector3,
      feet: StaggerFeet,
      rocking: ReturnType<typeof rock>,
      carriage: ((t: number) => readonly number[]) | undefined,
    ): IAutoMovieMotionHumanActionPlan {
      const legs: IAutoMovieMotionHumanPrimitive = {
        channels: ["root", "trunk", "leftLeg", "rightLeg"],
        start: 0,
        end: duration,
        write: (
          posture: IAutoMovieMotionHumanPosture,
          t: number,
          _before?: IAutoMovieMotionHumanPrimitive.Reader,
          _projection?: IAutoMovieMotionHumanPosture.Projection,
        ): IAutoMovieMotionHumanPosture => {
          if (t <= 0) return entry;
          // The root carries the plan-time residual of the displayed centre of
          // mass from the pendulum's trajectory (`shiftAt`), and the
          // pelvis is settled where that puts it, under the trunk's tilt: the
          // legs are fitted to the hips the pose shows.
          const reacting: number = share(t / reaction);
          const shift: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
            shiftAt(t),
            reacting,
          );
          const solved: ReturnType<StaggerFeet["solve"]> = feet.solve(
            t,
            shift,
          );
          const settled: ReturnType<StaggerFeet["solve"]>["settled"] =
            solved.settled;
          const root: IAutoMovieVector3 =
            reacting === 1
              ? settled.root
              : {
                  ...settled.root,
                  y:
                    settled.root.y +
                    (entry.root.y - settledEntry) * (1 - reacting),
                };
          return rocking({ posture, solved, root, t, reacting });
        },
      };
      // Both arms abduct from the entry's angles as balance reactions and come
      // down as the body settles, each let out further where it would pass
      // into the body by its plan-time carriage (`carriage`, `staggerArms`).
      const arms: IAutoMovieMotionHumanPrimitive = armsOf(carriage);
      return composeMotionHumanAction({
        base,
        clock,
        primitives: [legs, arms],
      });
    }
    const none = (): IAutoMovieVector3 => ({ x: 0, y: 0, z: 0 });
    const withoutLandings: ReturnType<typeof rock> = rock([]);
    const early: IAutoMovieMotionHumanActionPlan = compose(
      none,
      unshifted,
      withoutLandings,
      undefined,
    );

    // Each arm's let-out from the body (`HumanArmSwing.carriage`, the gait's
    // own clearance), read at plan time against the plan's own posture (its
    // dropped pelvis and swinging thighs) at knots AutoKnots places (Vitenti et
    // al. 2024, arXiv:2412.13423; `prepareHumanAdaptiveKnots`) to the
    // solver's own angular resolution (`AutoMovieEngineRomTolerance`); no pose query fits an
    // arm.
    const resolved: staggerResolved.IReader = prepareStaggerResolved(body);
    const frames: number = Math.ceil(duration / HUMAN_ARM_TRAJECTORY_STEP) + 1;
    // The sampler reads its samples in order, and each one starts its fits from
    // the seeds of the one before.
    let before: ReturnType<typeof resolved.carriage>["seeds"] | undefined;
    const knots: IPrepareHumanKnotTrajectoryTrajectory =
      prepareHumanAdaptiveKnots({
        start: 0,
        end: duration,
        evaluate: (t: number): readonly number[] => {
          const read: ReturnType<typeof resolved.carriage> =
            resolved.carriage(early.posture(t), before);
          before = read.seeds;
          return [read.need.left, read.need.right];
        },
        tolerance: { kind: "absolute", absolute: AutoMovieEngineRomTolerance },
        maxKnots: frames,
      }).trajectory;
    const carriage = (t: number): readonly number[] =>
      knots.position(Math.min(duration, Math.max(0, t)));

    // The displayed centre of mass kept on the pendulum's trajectory: the
    // residual of the displayed posture's centre of mass
    // (`HumanBalance.centre`) from the trajectory's horizontal point is added to
    // the root, as the fixed point of the per-frame centre of mass correction
    // (Phillips and Badler 1991): the legs stand planted while the rest of the
    // body follows the root, so each step leaves the planted legs' share of
    // the residual, and the shift is the sum of that series, read from the
    // residual with no shift and the one its shift leaves (`staggerShift`).
    // Each residual is read at knots AutoKnots places to the arm solver's own
    // millimetre (`HUMAN_ARM_TRAJECTORY_TOLERANCE`).
    function residual(
      composed: IAutoMovieMotionHumanActionPlan,
    ): (t: number) => IAutoMovieVector3 {
      const trajectory: IPrepareHumanKnotTrajectoryTrajectory =
        prepareHumanAdaptiveKnots({
          start: 0,
          end: duration,
          evaluate: (t: number): readonly number[] => {
            const shown: IAutoMovieVector3 = resolved.centre(
              composed.posture(t),
            );
            const travel: IAutoMovieVector3 = recovery.trajectory(t);
            return [
              recovery.centre.x + travel.x - shown.x,
              recovery.centre.z + travel.z - shown.z,
            ];
          },
          tolerance: {
            kind: "absolute",
            absolute: HUMAN_ARM_TRAJECTORY_TOLERANCE / 1000,
          },
          maxKnots: frames,
        }).trajectory;
      return (t: number): IAutoMovieVector3 => {
        const [x, z]: number[] = trajectory.position(
          Math.min(duration, Math.max(0, t)),
        );
        return { x: x!, y: 0, z: z! };
      };
    }
    const first: (t: number) => IAutoMovieVector3 = residual(
      compose(none, unshifted, withoutLandings, carriage),
    );
    const second: (t: number) => IAutoMovieVector3 = residual(
      compose(first, prepareFeet(first), withoutLandings, carriage),
    );
    const shiftAt = (t: number): IAutoMovieVector3 =>
      staggerShift(first(t), second(t));
    const feet: StaggerFeet = prepareFeet(shiftAt);
    const solveLanding = {
      left: prepareResolveHumanPosture(body, ["leftLowerLeg", "leftFoot"]),
      right: prepareResolveHumanPosture(body, ["rightLowerLeg", "rightFoot"]),
    };
    const referenceOf = {
      left: prepareHumanLimbReference("leftLeg"),
      right: prepareHumanLimbReference("rightLeg"),
    };

    // A crossing leg may have two almost equal swivels; use the touchdown
    // solution through the approach and the ensuing stance. One scoped fit
    // per landing determines the branch with no previous-frame dependency.
    // Each step's posture is read with the references of the steps before it.
    const landing: IAutoMovieHumanLimbReference[] = recovery.steps.reduce(
      (
        done: IAutoMovieHumanLimbReference[],
        step: staggerRecover.IStep,
      ): IAutoMovieHumanLimbReference[] => {
        const reached: IAutoMovieMotionHumanActionPlan = compose(
          shiftAt,
          feet,
          rock(done),
          carriage,
        );
        const key = step.side === "left" ? "leftLeg" : "rightLeg";
        const read: IAutoMovieMotionHumanActionPlan.Read =
          reached.preparePosture?.(["root", "trunk", key]) ?? reached.posture;
        const posture: IAutoMovieMotionHumanPosture = read(step.land);
        const solved: IAutoMovieMotionHumanResolveHumanPosture.ISeeded =
          solveLanding[step.side](posture);
        return [...done, referenceOf[step.side](solved.pose)];
      },
      [],
    );
    const composed: IAutoMovieMotionHumanActionPlan = compose(
      shiftAt,
      feet,
      rock(landing),
      carriage,
    );
    const contacts: IAutoMovieMotionHumanContactWindow[] = staggerContacts(
      recovery,
      duration,
    );
    return {
      ...composed,
      contacts,
      physicalWindow: { start: 0, end: recovery.settled },
    };
  }
}
