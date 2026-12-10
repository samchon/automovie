import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanAthletics,
  IAutoMovieMotionHumanBallSport,
  IAutoMovieMotionHumanForehand,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanKickBall,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanRacket,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuthoring } from "../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanCut } from "../authoring/AutoMovieMotionHumanCut";
import { AutoMovieMotionHumanDominance } from "../authoring/AutoMovieMotionHumanDominance";
import { AutoMovieMotionHumanPhases } from "../authoring/AutoMovieMotionHumanPhases";
import { planHumanAction } from "../internal/action-preparation/planHumanAction";
import { prepareHumanPlan } from "../internal/action-preparation/prepareHumanPlan";
import { planBallSport } from "../internal/ball-sport/planBallSport";
import { planForehand } from "../internal/ball-sport/forehand/planForehand";
import { planKickBall } from "../internal/ball-sport/kick-ball/planKickBall";
import { courtStroke } from "../internal/racket-stroke/courtStroke";
import { prepareSprintStart } from "../internal/sprint-start/prepareSprintStart";
import { AutoMovieMotionHumanRefusal } from "../law/AutoMovieMotionHumanRefusal";

/**
 * The sport vocabulary's base actions: the acts the sport families' scenes
 * build on.
 */
export namespace AutoMovieMotionHumanSport {
  /**
   * A sprint start from the blocks (`IAutoMovieMotionHumanAthletics.IParams`):
   * the crouched set, held, and the drive away from the blocks.
   *
   * The front foot (`front`) and the rear foot plant on the blocks (`on`, a
   * named pair of blocks, or the floor), the hands set behind the line and the
   * hips rise to the set; the set is held `hold` seconds, and the drive pushes
   * off for `drive` seconds. Skill and seed vary the set's crouch and the
   * drive's timing within the measured ranges.
   *
   * Events: `sprintStart` at the start.
   *
   * @param context The occurrence, with the feet, blocks, hold and drive
   *   bound.
   * @returns The prepared sprint start.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on a negative hold, a
   *   drive that is not positive, or a `front` foot the blocks cannot take;
   *   `affordance` on `on` when the named blocks cannot support the feet;
   *   `reach` on `set` when the body cannot reach the set over the blocks;
   *   `participant` on `sex` for a body that carries no sex, whose centre of
   *   mass behind the line has no measured stratum.
   * @mechanics local the set and drive keys (`planSprintStart`)
   */
  export function athletics(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanAthletics.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return prepareSprintStart(context);
  }

  /**
   * A team ball skill (`IAutoMovieMotionHumanBallSport.IParams`): a dribble,
   * dig, set, ready stance or throw-in with an implied ball, a court release
   * (`dribbleRelease`, `chestPass`, `bouncePass`, `setShot`,
   * `handballThrow`) that publishes the real held ball's flight, a high-hand
   * contest, or a volleyball serve, spike, block, receive or set.
   *
   * Each is a phrase: into the skill's ready posture, its stroke, the held
   * end and the return. The feet stay planted, except that a chest or bounce
   * pass may ride a ground-level `walk` or `run` and be released in stride.
   * Skill and seed vary the stroke's timing and path within the cited ranges
   * on the kind's own type.
   *
   * Events: `ready`, `strokeStart`, `stroke`, `strokeEnd` and `relax`; a
   * court release adds its release instant.
   *
   * @param context The occurrence, with the kind, ball and target bound.
   * @returns The prepared skill.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `prop` for a court
   *   release without a held spherical ball, on `at` for a pass with no
   *   target, on `count` or `hold` out of range; `base` for a kind other than
   *   a ground-level pass over a carrier.
   * @mechanics local the skill's keyed hand places and its court release
   *   (`planBallSport`, `ballCourt`, `courtStroke`)
   */
  export function ballSport(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBallSport.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const planned: IAutoMovieMotionHumanActionPlan | IAutoMovieMotionHumanPrepared =
      planBallSport(context);
    return "interrupts" in planned
      ? planned
      : preparePlanned(context, planned, ["stand", "walk", "ballSport"]);
  }

  /**
   * A standing instep kick of a lying ball
   * (`IAutoMovieMotionHumanKickBall.IParams`): the kicking leg draws back over
   * the authored backswing, swings through the back of the ball along the
   * level line toward the target in 0.1 s (Wesson 2002), runs on over the
   * follow-through and returns to the stance.
   *
   * The instep meets the ball's sphere at its centre's height and drives
   * along the line at the foot's peak speed, read at the performer's skill
   * from 13.60 m/s (youth, Kapidžić et al. 2014) to 20.3 m/s (skilled,
   * Levanon and Dapena 1998). With `speed` the ball leaves its displayed
   * place at the contact with the authored velocity; without, the foot only
   * meets it. The support foot stays planted and the arms keep their entry
   * pose. The manner's tempo scales every phase.
   *
   * Events: `ready`, `strokeStart`, `stroke` (contact), `strokeEnd` and
   * `relax`.
   *
   * @param context The occurrence, with the ball, foot, target, phase lengths
   *   and launch bound.
   * @returns The prepared kick with `stroke` decisive.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `backswing`,
   *   `followThrough` or `recovery` that is not positive, on `speed` that is
   *   not positive, on `lift` that is negative or given without `speed`, and
   *   on `target` over the ball; `affordance` on `ball` for a prop without a
   *   spherical collider; and whatever the strike refuses for a ball beyond
   *   the kicking leg's reach.
   * @mechanics local the contact point behind the ball on the kick's level
   *   line (`planKickBall`)
   */
  export function kickBall(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanKickBall.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanAuthoring.prepare(context, planKickBall(context));
  }

  /**
   * A one-handed tennis forehand that returns the live ball
   * (`IAutoMovieMotionHumanForehand.IParams`): the racket arm draws back, the
   * face swings through the ball at the authored contact second and on, and
   * the racket returns to the stance.
   *
   * The held racket's face meets the back of the ball, read live, at its
   * centre's height on the level line toward `target`, and drives along that
   * line at the racquet head's peak speed, read at the performer's skill from
   * 31.1 m/s (high-performance youth) to 33.1 m/s (professionals). The forward
   * swing reaches the contact 0.26 s after it starts and runs on 0.065 s past
   * it (Landlinger et al. 2010); the backswing fills the time before it. With
   * `speed` the ball leaves the face at the contact with the authored velocity;
   * without, the face only meets it. The feet stay planted and the other arm
   * keeps its entry pose.
   *
   * Events: `ready`, `strokeStart`, `stroke` and `contact` (both at the
   * contact), `strokeEnd` and `relax`.
   *
   * @param context The occurrence, with the racket, ball, target, contact
   *   second, return and launch bound.
   * @returns The prepared forehand with `stroke` decisive.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `impact` at or before
   *   the 0.26 s swing, on `recovery` or `speed` that is not positive, on
   *   `lift` that is negative or given without `speed`, and on `target` over
   *   the ball; `affordance` on `tool` when the racket hand does not hold the
   *   racket and on `ball` for a prop without a spherical collider; and
   *   whatever the strike refuses for a ball beyond the racket arm's reach.
   * @mechanics local the contact point behind the live ball on the return's
   *   level line and its racket roll (`planForehand`)
   */
  export function forehand(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanForehand.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    return AutoMovieMotionHumanAuthoring.prepare(context, planForehand(context));
  }

  /**
   * A racket stroke (`IAutoMovieMotionHumanRacket.IParams`): a tennis serve,
   * forehand, backhand or volley, a badminton lunge or clear, a table-tennis
   * topspin, a squash drive or a padel glass return, swung with the named
   * implement in the racket hand (the dominant hand when `hand` is absent).
   *
   * The feet step to the stroke's base, the racket is drawn back to `ready`,
   * swung through `stroke` at the stroke's contact point (`contactAt` when
   * given) and recovered; a flying stroke takes off and lands about the
   * contact. The beats scale with the square root of stature, and the manner
   * paces every span but a flight.
   *
   * Events: `stepStart`, `plant`, `ready`, `strokeStart`, `stroke`,
   * `strokeEnd` and `relax`, with `takeoff` and `landing` for a flying stroke.
   *
   * @param context The occurrence, with the stroke, hand, implement and
   *   contact bound.
   * @returns The prepared stroke.
   * @throws {AutoMovieMotionHumanRefusal} `parameter` on `kind` for the solo
   *   positions `readyPosition`, `splitStep` and `golfAddress`, which have no
   *   law yet (#4862); `affordance` when the named implement is not held in
   *   the racket hand.
   * @mechanics local the stroke's keyed racket path, feet and clock
   *   (`courtStroke`)
   */
  export function racket(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRacket.IParams>,
  ): IAutoMovieMotionHumanPrepared {
    const p: IAutoMovieMotionHumanRacket.IParams = context.params;
    if (
      p.kind === "readyPosition" ||
      p.kind === "splitStep" ||
      p.kind === "golfAddress"
    )
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: "kind",
        value: p.kind,
        reason: `the racket position ${p.kind} has no law yet`,
        fix: "play a racket stroke, or stage the position with the authoring commands",
      });
    const side: AutoMovieHumanSide = AutoMovieMotionHumanDominance.hand(
      context,
      p.hand,
    );
    return preparePlanned(
      context,
      courtStroke(
        {
          ...context,
          params: {
            side,
            ...(p.manner === undefined ? {} : { manner: p.manner }),
          },
        },
        p.kind,
        {
          ...(p.contactAt === undefined ? {} : { contact: p.contactAt }),
          ...(p.implement === undefined ? {} : { implement: p.implement }),
        },
      ),
      ["stand", "walk", "racket"],
    );
  }

  /**
   * Prepare a planner's plan as one carried phrase, cut into each named
   * action from its `relax` on.
   */
  function preparePlanned(
    context: IAutoMovieMotionHumanActionContext,
    plan: IAutoMovieMotionHumanActionPlan,
    cuts: readonly string[],
  ): IAutoMovieMotionHumanPrepared {
    const motion: ReturnType<typeof planHumanAction> = planHumanAction(
      plan,
      context,
    );
    const phases: IAutoMovieMotionHumanPhases<"act" | "start" | "end"> =
      AutoMovieMotionHumanPhases.sequence(context, {
        phases: [{ name: "act", length: motion.end, fixed: true, event: false }],
      });
    return AutoMovieMotionHumanAuthoring.prepare(context, {
      phases: { ...phases, events: () => [] },
      base: prepareHumanPlan(motion),
      parts: [],
      ...(motion.decisive === undefined ? {} : { decisive: motion.decisive }),
      interrupts: Object.fromEntries(
        cuts.map(
          (name: string): [string, IAutoMovieMotionHumanInterruptRow[]] => [
            name,
            [
              {
                window: { start: "relax", end: 1 },
                kind: "inertialize",
                entry: 0,
                blend: AutoMovieMotionHumanCut.blend("deliberate"),
              },
            ],
          ],
        ),
      ),
    });
  }
}
