import { clinch as clinchLaw } from "../grappling/internal/clinch";
import { grapple as grappleLaw } from "../grappling/internal/grapple";
import { kuzushi as kuzushiLaw } from "../grappling/internal/kuzushi";
import { HUMAN_GRAPPLE_JUDO_GRIP } from "../lexicon/presets/HUMAN_GRAPPLE_JUDO_GRIP";
import { armWrestle as armWrestleLaw } from "../touch/internal/armWrestle";
import { lungeGrab as lungeGrabLaw } from "../touch/internal/lungeGrab";
import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanArmWrestle,
  IAutoMovieMotionHumanClinch,
  IAutoMovieMotionHumanGrapple,
  IAutoMovieMotionHumanKuzushi,
  IAutoMovieMotionHumanLungeGrab,
} from "@automovie/interface";

/**
 * Holds, throws, clinches and arm wrestling between two bodies. The grappling
 * law reads no skill: its scene lengths are authored.
 *
 * Laws and helpers, each the shipped function under the family name:
 *
 * - `clinch`: Taking a clinch grip on a partner standing within reach and holding
 *   it: the two-handed neck tie of Muay Thai (`plum`), or judo's collar and
 *   sleeve grip (`collarSleeve`, kumikata).
 * - `grapple`: One role of a scripted judo, wrestling or mat grappling scene.
 * - `kuzushi`: A broken base (kuzushi): the receiver of a judo throw drawn off
 *   balance forward, the whole body tipped about the ankles over the toes while
 *   the feet stay on the floor, the stage before a throw carries the body
 *   over.
 * - `lungeGrab`: A lunge that closes both hands on a victim
 *   (`IAutoMovieMotionHumanLungeGrab`), as a shambler breaks from its walk.
 * - `armWrestle`: Arm wrestling, one role of it: the elbow planted on a table's
 *   top, the hand clasped with the partner's above it, the struggle and the
 *   pin.
 *
 * Presets, named parameter values spread into a law's parameters beside the
 * hold; a preset adds no method:
 *
 * - `JUDO_GRIP`: The judo grip preset: judo's grip (kumikata) for a throw, the
 *   right hand on the partner's left collar and the left on the right sleeve,
 *   held two seconds (provisional).
 *
 * A member here is the shipped law, preset or row itself, typed by its public
 * contract and never wrapped, so its parameters, units, frames and refusals are
 * those its own comment states. The family's shared model and each law's
 * parameters are declared by {@link IAutoMovieMotionHumanGrapple} in
 * `@automovie/interface`.
 */
export namespace AutoMovieMotionHumanGrapple {
  /**
   * Taking a clinch grip on a partner standing within reach and holding it: the
   * two-handed neck tie of Muay Thai (`plum`), or judo's collar and sleeve grip
   * (`collarSleeve`, kumikata).
   *
   * The goals are the partner's regions, read on the partner's displayed body
   * at every second, so the grip follows the partner. In the plum both palms
   * lie on the back of the partner's neck (the `nape`), one each side of it
   * (`SPREAD` of the half shoulder width, provisional); in the collar and
   * sleeve grip the right hand closes on the partner's left collar (`neckLeft`)
   * and the left hand on the partner's right sleeve at the elbow
   * (`elbowRight`), mirrored for a left-handed grip. Each hand reaches its
   * region in the aimed movement time to a 5 cm grip (McIntosh et al. 2018),
   * holds `hold` seconds and lets go. The feet stay planted. Events: the
   * phrase's `ready` (`grip`, both hands closed), `strokeStart`, `stroke`,
   * `strokeEnd`, `relax` (`release`).
   *
   * With `under` the clinch is a throw's entry (tsukuri): the body lowers and
   * moves across the floor through the reach until its fulcrum region stands at
   * the partner's region that lies on it, the contact the throw turns over, and
   * at the height of the partner's centre of mass, so the fulcrum is under the
   * body it turns; the throw itself is the partner's `perturb` under the pull.
   *
   * Not yet: pummelling, underhooks and overhooks, and the turn-in's own
   * footwork (Koshida et al. 2016).
   */
  export const clinch: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanClinch.IParams> =
    clinchLaw;

  /**
   * One role of a scripted judo, wrestling or mat grappling scene. The actors
   * share an authored clock and outcome. The floor solver moves each actor
   * through changing supports and the initiator's hand goals follow the
   * displayed receiver during the declared grip window. The receiver's pose is
   * authored independently, which keeps the two performers' reads acyclic.
   * Scene events identify staging beats for cuts, camera and referee cues.
   */
  export const grapple: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanGrapple.IParams> =
    grappleLaw;

  /**
   * A broken base (kuzushi): the receiver of a judo throw drawn off balance
   * forward, the whole body tipped about the ankles over the toes while the
   * feet stay on the floor, the stage before a throw carries the body over.
   *
   * The body turns as one about the midpoint of its two ankles by `depth`
   * degrees forward over `TIP` seconds, holds there for `hold` seconds and
   * comes back over `TIP` seconds; the feet keep their planted goals, so the
   * ankles bend and the centre of mass passes ahead of the toes. A balanced
   * person leans from the hips and moves them back (`gestureBow.bowed`); a
   * broken base is the lean that does not, which is what the partner's pull and
   * the thrower's entry produce.
   *
   * What follows, the body carried over the thrower's hip and its fall, is set
   * by the forces of the throw and is the force-determined follow-up, not
   * staged here; nor are the receiver's grips and the breakfall.
   *
   * Events: `broken` when the lean is full, `relax` when it starts back.
   */
  export const kuzushi: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanKuzushi.IParams> =
    kuzushiLaw;

  /**
   * A lunge that closes both hands on a victim
   * (`IAutoMovieMotionHumanLungeGrab`), as a shambler breaks from its walk. The
   * grab is the stage-fight grab, both palms squeezing the victim's regions
   * (`touch`), planned from where the lunge leaves the body: the leading foot
   * steps long toward the victim over one step period (`step.period`) while the
   * rear foot stays planted, and the root travels the length the arms lack on
   * one minimum-jerk profile, ending between the feet, so the hands reach as
   * the body arrives. The lunge's length is what the arms lack to reach the
   * regions from where the body stands; a victim further than the longest lunge
   * is refused with the distance named.
   */
  export const lungeGrab: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanLungeGrab.IParams> =
    lungeGrabLaw;

  /**
   * Arm wrestling, one role of it: the elbow planted on a table's top, the hand
   * clasped with the partner's above it, the struggle and the pin.
   *
   * Both roles read one geometry from the table's point and the two bodies, so
   * neither waits on the other. The clasp stands over the table's point at 0.85
   * of the shorter forearm (provisional), the two wrists `GAP` apart across the
   * table; each elbow lies on the table's top where its own forearm reaches its
   * wrist from, toward its own side. The trunk leans from the hips until the
   * shoulder is an upper arm from the elbow, so the elbow, which is no hand
   * surface, is put where it must be by the arm's own lengths: the hand's goal
   * is the wrist and the elbow's hint is its place on the table. A table too
   * low or too far for the lean to close is refused.
   *
   * The forearms turn about the line through the two elbows: upright from
   * `set`, swaying `SWAY` degrees through the struggle from `go`, then down to
   * the pin's angle (`PIN` degrees when none is asked) toward the winner's left
   * by `pin`, and back up to leave from `relax`. An angle past what the arm
   * holds with its elbow in place (the fitted elbow within `HELD` of its place,
   * as far as upright) is refused with the angle it holds. The winner's trunk
   * holds its lean; the loser's bends toward the pin as the pin comes, by the
   * force exchanged (`HumanForceTrunk`): its shoulder resists at its eccentric
   * internal-rotation peak per body mass (Tasiopoulos et al. 2018, provisional
   * beyond men at 60 degrees a second) and its trunk holds that torque at the
   * side-bending share its stiffness gives (Watt, Callaway and Williams 2022),
   * but no further than keeps its elbow on the pad, which the sport's rules
   * hold down throughout (World Armwrestling Federation rules: lifting the
   * elbow off the pad is a foul): the shoulder stays an upper arm, within
   * `HELD`, from the elbow's place. The author declares the winner
   * (outcome-first rule).
   *
   * First pass: the elbow's bearing on the table is not declared as a contact
   * window, the fingers are left as they were and do not clasp, and the free
   * hand hangs.
   */
  export const armWrestle: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanArmWrestle.IParams> =
    armWrestleLaw;

  /**
   * The judo grip preset: judo's grip (kumikata) for a throw, the right hand on
   * the partner's left collar and the left on the right sleeve, held two
   * seconds (provisional). Spread into `clinch`'s parameters beside the
   * partner; each value means what the clinch's member of the same name does.
   * The `judoGrip` row of `HumanPartner` fixes these values.
   */
  export const JUDO_GRIP: IAutoMovieMotionHumanGrapple.IClinchPreset =
    HUMAN_GRAPPLE_JUDO_GRIP;
}
