import type {
  IAutoMovieMotionHumanActionLaw,
  IAutoMovieMotionHumanFirefight,
  IAutoMovieMotionHumanFirefighting,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieMotionHumanChain } from "../chain/AutoMovieMotionHumanChain";
import { stopDropRoll as stopDropRollLaw } from "../reaction/internal/stopDropRoll";
import { beatFlames as beatFlamesLaw } from "../tasks/internal/beatFlames";
import { extinguish as extinguishLaw } from "../tasks/internal/extinguish";
import { hoseLine as hoseLineLaw } from "../tasks/internal/hoseLine";
import { hoseTeam as hoseTeamLaw } from "../tasks/internal/hoseTeam";

/**
 * Fighting a fire. A nozzle and a backup role extinguish, run a hose line and
 * beat flames; a victim whose clothes burn stops, drops and rolls. The
 * durations are provisional.
 *
 * Laws and helpers, each the shipped function under the family name:
 *
 * - `extinguish`: Aim, squeeze and sweep an extinguisher whose pin is already
 *   pulled: the A, S and S of OSHA's PASS (pull, aim, squeeze, sweep; Portable
 *   fire extinguishers,
 *   https://osha.gov/etools/evacuation-plans-procedures/emergency-standards/portable-extinguishers/use).
 * - `hoseLine`: One member of a two-member hose team holding a charged line
 *   against its nozzle reaction.
 * - `beatFlames`: Beat flames on a lying partner with a held cloth: a wet sack or
 *   a flapper brought down flat on the burning region again and again,
 *   smothering it.
 * - `stopDropRoll`: Stop, drop and roll
 *   (`IAutoMovieMotionHumanFirefight.IStopDropRoll`): the NFPA's steps to
 *   safety for burning clothes (NFPA, Steps to Safety,
 *   https://www.saskatoon.ca/sites/default/files/STEPSTOSAFETY__1-pager_FIRES.pdf):
 *   stop, drop gently, cover the face with the hands, and roll back and forth.
 * - `hoseTeam`: Advance a two-member hose team and work the line: the operator
 *   carries the line by its nozzle grip, the backup grips without carrying it,
 *   each walks the advance, then works the line in their role (`hoseLine`).
 *
 * A member here is the shipped law, preset or row itself, typed by its public
 * contract and never wrapped, so its parameters, units, frames and refusals are
 * those its own comment states. The family's shared model and each law's
 * parameters are declared by {@link IAutoMovieMotionHumanFirefighting} in
 * `@automovie/interface`.
 */
export namespace AutoMovieMotionHumanFirefighting {
  /**
   * Aims and sweeps a held extinguisher while the holding index works its
   * lever. Register as `extinguish` after pulling the pin. Use the chain's
   * `pass` when the same sequence should pull it first. The actions follow
   * OSHA's PASS sequence for a portable extinguisher.
   *
   * Name a held `prop` with `pin`, `lever`, `leverTip` and `nozzle` sites.
   * Stage the index on `leverTip`, which rides the lever. The nozzle's +Y aims
   * at `target` as read at entry. Each cycle starts at that heading, turns to
   * both sides about world up through the wrist and returns to the centre.
   * `sweeps` rounds to a positive whole count and defaults to 3. `span` is the
   * full yaw in (0, 180) degrees. An explicit span takes equal full cycles.
   * When omitted, skill and seed vary the periods and can shorten the yaw
   * within the nominal 40-degree span.
   *
   * At unit tempo the lever reaches full travel at `strokeStart` (0.5 s), holds
   * that travel over `sweeps` cycles of 1.2 s and begins to return at
   * `strokeEnd`. The release takes 0.15 s. The arm returns by the end of a 0.5
   * s withdrawal. These times are staging values. The hand keeps the
   * extinguisher through the cut.
   *
   * `parameter` on `sweeps` asks for a positive count or legal span.
   * `parameter` on `prop` for a locked lever asks to pull the pin first. An
   * `affordance` refusal identifies a missing hold or site. Supply the named
   * sites and take the extinguisher before the act.
   */
  export const extinguish: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanFirefight.IExtinguish> =
    extinguishLaw;

  /**
   * Works one role of a two-member hose team. Register as `hoseLine`.
   * Use `hoseTeam` to stage the advance before the roles work the line.
   * Both members keep their entry supports and lean toward the work against
   * an equal share of the nozzle reaction. The force follows the IFSTA
   * fog-nozzle formula for a 150 gpm stream at 100 psi.
   *
   * In the `nozzle` role, take the line first and free the other hand to
   * work `bailTip`. Give a `target`, a `tip` site that discharges along its
   * +Y, and a `bail` with its travel. The free hand opens the bail by
   * `strokeStart`. The holding arm sweeps across the target and keeps
   * custody. The nominal span is 30 degrees about world up through the
   * performer. Skill and seed can shorten it or repartition sweep time.
   * Close the bail in a following action.
   *
   * In the `backup` role, name a `grip` handle long enough for both hands.
   * They share its length and make one occupancy claim from `strokeStart`
   * to `strokeEnd`, when both release. The line stays with its operator.
   * `sweeps` is a positive whole count, 3 by default. The staging times at
   * unit tempo are 0.6 s to set, 1.2 s per sweep and 0.6 s to finish.
   * `advance`, in metres, is used by `hoseTeam` only.
   *
   * For `parameter` on `target` or `sweeps`, supply the target or a legal
   * count. For an `affordance` refusal, check the hold and the named sites.
   * For a `reach` refusal, stage the line where both hands can reach their
   * contacts from the entry posture.
   */
  export const hoseLine: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanFirefight.IHoseLine> =
    hoseLineLaw;

  /**
   * Beats a held cloth over a lying partner. Register as `beatFlames` for a
   * cloth that stays in the same hand through the action. Use `extinguish` or
   * `hoseLine` when using a discharge nozzle instead.
   *
   * Name the held `prop` with a `face` site and the `partner` and `region` it
   * works over. The region's frame is read at entry. The face comes down flat
   * to 0.02 m along the region's outward normal. It starts and ends the strokes
   * 0.30 m above that point in world up. `count` rounds to a whole stroke and
   * defaults to 4. The nominal period is 0.6 s per stroke at unit tempo. These
   * are staging dimensions and times. The arm can recruit a lean while the base
   * keeps its supports.
   *
   * `strokeStart` is the decisive event. `strokeEnd` opens the return to the
   * entry arm pose. Skill times the approach and return. In multi-stroke
   * actions skill and seed can shorten free raises and redistribute time
   * between interior strokes within their overall window. They keep each
   * stroke's lower goal and the final grip.
   *
   * Refuses `parameter` on `count` when it rounds below 1. Give at least one
   * stroke. For an `affordance` refusal, take the cloth before this action and
   * give it a `face` site. For a `reach` refusal, bring the performer closer or
   * stage their entry closer to the region's height.
   */
  export const beatFlames: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanFirefight.IBeatFlames> =
    beatFlamesLaw;

  /**
   * Stop, drop and roll (`IAutoMovieMotionHumanFirefight.IStopDropRoll`): the
   * NFPA's steps to safety for burning clothes (NFPA, Steps to Safety,
   * https://www.saskatoon.ca/sites/default/files/STEPSTOSAFETY__1-pager_FIRES.pdf):
   * stop, drop gently, cover the face with the hands, and roll back and forth.
   *
   * The drop is the protective forward collapse (`collapse`) into the prone
   * lie, the hands brought over the face as the body goes down. The rolls then
   * turn the lying body about its long axis, a half turn onto one side and
   * back, alternating sides, each on a half sine. The body is a lying
   * cross-section half as deep as the chest and as wide as the shoulders: its
   * long axis rides at the height that cross-section rests at when turned, and
   * travels sideways by the arc it rolls, so the body rolls on the floor rather
   * than about a fixed line. The hands stay on the face, carried by the head,
   * throughout.
   */
  export const stopDropRoll: IAutoMovieMotionHumanActionLaw<IAutoMovieMotionHumanFirefight.IStopDropRoll> =
    stopDropRollLaw;

  /**
   * Advance a two-member hose team and work the line: the operator carries the
   * line by its nozzle grip, the backup grips without carrying it, each walks
   * the advance, then works the line in their role (`hoseLine`).
   *
   * @param nozzle The operator's chain and standing place.
   * @param backup The backup member's chain and standing place.
   * @param params The line, the advance, the target and the sweeps.
   * @returns Both chains after the drill, the operator's first.
   */
  export const hoseTeam: (
    nozzle: AutoMovieMotionHumanFirefighting.ITeamMember,
    backup: AutoMovieMotionHumanFirefighting.ITeamMember,
    params: IAutoMovieMotionHumanFirefighting.IHoseTeam,
  ) => AutoMovieMotionHumanFirefighting.Team = hoseTeamLaw;

  /** A hose team member's chain and standing place. */
  export interface ITeamMember {
    /** The member's chain so far. */
    chain: AutoMovieMotionHumanChain;

    /**
     * Where the member stands, world metres; the advance walks from it along
     * `+Z`.
     */
    at: IAutoMovieVector3;
  }

  /** The operator's and the backup's chains, in that order. */
  export type Team = readonly [
    AutoMovieMotionHumanChain,
    AutoMovieMotionHumanChain,
  ];
}
