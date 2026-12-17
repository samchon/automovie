import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAssistedTransfer,
  IAutoMovieMotionHumanCarried,
  IAutoMovieMotionHumanEnsemble,
  IAutoMovieMotionHumanFormation,
  IAutoMovieMotionHumanFormationMember,
  IAutoMovieMotionHumanGroup,
  IAutoMovieMotionHumanManoeuvre,
  IAutoMovieMotionHumanMutual,
  IAutoMovieMotionHumanPerformer,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanStationedPerformer,
  IAutoMovieResult,
} from "@automovie/interface";

import { assistedTransferMutual } from "../../../../internal/assisted-transitions/assistedTransferMutual";
import { humanCarriedBearing } from "../../../../internal/assisted-transitions/humanCarriedBearing";
import { humanCarriedBorne } from "../../../../internal/assisted-transitions/humanCarriedBorne";
import { prepareAssistedTransferRole } from "../../../../internal/assisted-transitions/prepareAssistedTransferRole";
import { resolve as humanEnsembleMembersResolve } from "../../../../internal/ensemble/human-ensemble-members/resolve";
import { performers as humanEnsemblePerformers } from "../../../../internal/ensemble/human-ensemble/performers";
import { groupApplause } from "../../../../internal/group/groupApplause";
import { groupCrowd } from "../../../../internal/group/groupCrowd";
import { groupManoeuvre } from "../../../../internal/group/groupManoeuvre";
import { groupQueue } from "../../../../internal/group/groupQueue";
import { groupStation } from "../../../../internal/group/groupStation";
import { groupWave } from "../../../../internal/group/groupWave";
import { prepareGroupReaction } from "../../../../internal/group/prepareGroupReaction";

/**
 * Moves many people together: formations, drill manoeuvres, crowds, queues,
 * stadium waves and applause.
 */
export namespace AutoMovieMotionHumanGroup {
  /**
   * Assign the helper and helped roles to the same supported transfer.
   *
   * @returns A fresh mutual record.
   */
  export function assistedTransfer(): IAutoMovieMotionHumanMutual<
    IAutoMovieMotionHumanAssistedTransfer,
    IAutoMovieMotionHumanAssistedTransfer.Role
  > {
    return assistedTransferMutual();
  }

  /**
   * Help a person from one seat to another, or be helped.
   *
   * Both stand together, step across on a shared clasp and let go once the second
   * seat bears.
   *
   * @param context The performer, role, partner and named support sites.
   * @returns The role's prepared body on the shared transfer clock.
   */
  export function assistedTransferBody(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanAssistedTransfer.IRoleParams>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareAssistedTransferRole(context);
  }

  /**
   * Be carried by another performer through a shared span.
   *
   * @param context The carried performer and its bearer.
   * @returns The prepared body, which goes wherever the bearer goes.
   */
  export function borne(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCarried.IBorne>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return humanCarriedBorne(context);
  }

  /**
   * Carry another performer through a shared span, over whatever the carrier
   * does.
   *
   * @param context The bearer and carried partner.
   * @returns The prepared bearing role on the shared clock.
   */
  export function bearing(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanCarried.IBearing>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return humanCarriedBearing(context);
  }

  /**
   * Watch a group's shared focus and show one brief reaction of one's own.
   *
   * Sync each performer's action to the same cue. Each reacts 0.06 to 0.28 s
   * after it (provisional) and in a size of their own. The limbs return to rest
   * while the gaze stays on the focus.
   *
   * @param context The reacting performer, focus and response.
   * @returns The prepared response with its `reaction` and `reactionSettled` events.
   */
  export function reactToCue(
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanGroup.IReaction>,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanPrepared,
    IAutoMovieMotionError,
    IAutoMovieMotionHumanPrepared | null
  > {
    return prepareGroupReaction(context);
  }

  /**
   * Cast a group's members: their bodies, roles, places and proficiency.
   *
   * Call it first; every other command here reads its result. The same input
   * gives the same members, in index order. The seed draws attributes, roles and
   * bodies, and changes no count.
   *
   * Modeled on gdx-ai `6726e34`, `fma/Formation.java`.
   *
   * @param input The group: its count, bodies, roles and formation.
   * @returns The group, or findings if the count, body pool, placement,
   *   distribution or role allocation cannot supply the requested members.
   */
  export function create(
    input: IAutoMovieMotionHumanEnsemble.IInput,
  ):IAutoMovieResult<
    IAutoMovieMotionHumanEnsemble.IEnsemble,
    IAutoMovieMotionError,
    null
  > {
    return humanEnsembleMembersResolve(input);
  }

  /**
   * Name a group's members as the performers of a performance.
   *
   * Use it once, when the performance is built. A member drawn as part of a distant
   * population is left out.
   *
   * Modeled on gdx-ai `6726e34`, `fma/FormationMember.java`.
   *
   * @param ensemble The group, from `create`.
   * @returns The performers, in member order.
   */
  export function performers(
    ensemble: IAutoMovieMotionHumanEnsemble.IEnsemble,
  ): (
    | IAutoMovieMotionHumanPerformer
    | IAutoMovieMotionHumanStationedPerformer
  )[] {
    return humanEnsemblePerformers(ensemble);
  }

  /**
   * Name a member's moving place in a formation, for `station` of
   * `AutoMovieMotionHumanBase.travel`.
   *
   * Use it for marches and processions, where a walker fits their steps to a moving
   * place. For a change of formation use `manoeuvre`. A drilled member drifts
   * less from the place.
   *
   * Modeled on gdx-ai `6726e34`, `fma/Formation.java`: slot locations from the
   * anchor.
   *
   * @param props The group, the member, the formation and its end.
   * @returns The station, or a `parameter` finding on `formation` when the group
   *   has none: pass one.
   */
  export function station(
    props: IAutoMovieMotionHumanGroup.IStationProps,
  ): IAutoMovieResult<
    IAutoMovieMotionHumanFormation.IStation,
    IAutoMovieMotionError,
    null
  > {
    return groupStation(props);
  }

  /**
   * Move a group from one formation to another.
   *
   * Use it for a wheel, a deployment, opening ranks or a free change. No two
   * members cross one point at once. Give each member a travel whose station's
   * formation stands on the part's frame, synced to the word.
   *
   * Modeled on gdx-ai `6726e34`, `fma/SlotAssignmentStrategy.java`.
   *
   * @param ensemble The group, from `create`.
   * @param props The two formations, the rule, the cue and the gait.
   * @returns The parts in member order.
   */
  export function manoeuvre(
    ensemble: IAutoMovieMotionHumanEnsemble.IEnsemble,
    props: IAutoMovieMotionHumanManoeuvre,
  ): readonly IAutoMovieMotionHumanManoeuvre.IPart[] {
    return groupManoeuvre(ensemble, props);
  }

  /**
   * Send members to their goals around one another and fixed obstacles.
   *
   * Use it for milling and walking groups. For members in ranks use `station`
   * or `manoeuvre`. Give each member a travel whose station's formation stands on
   * the returned frame. Skill and attributes set each member's speed and reaction,
   * and the seed varies both. Members of one of `groups` keep their spacing and
   * follow the first one's goals. In a `panic`, broken morale hurries members and
   * overlapping shoulders press and rub.
   *
   * Modeled on RVO2 `662cbf7`, `src/RVOSimulator.h`. Source: Helbing, Farkas and
   * Vicsek 2000 (escape panic).
   *
   * @param props The group, goals, gait, window, obstacles and panic.
   * @returns Each member's frame, in member order.
   */
  export function crowd(
    props: IAutoMovieMotionHumanGroup.ICrowd,
  ): readonly IAutoMovieMotionHumanFormationMember[] {
    return groupCrowd(props);
  }

  /**
   * Advance a queue: the head leaves for the exit and each other member steps up
   * into the place ahead.
   *
   * Use it for ticket lines, boarding and counters. Call it again for the next
   * head. Each follower sets out when the one ahead has walked and the wait is
   * over. Give each member a travel whose station's formation stands on the
   * returned frame.
   *
   * Modeled on gdx-ai `6726e34`, `fma/BoundedSlotAssignmentStrategy.java`.
   *
   * @param props The group, exit, time and delay.
   * @returns Each member's frame, in member order.
   */
  export function queue(
    props: IAutoMovieMotionHumanGroup.IQueue,
  ): readonly IAutoMovieMotionHumanFormationMember[] {
    return groupQueue(props);
  }

  /**
   * Pass a stadium wave over a seated group.
   *
   * The wave reaches each seat after its distance along `direction`. Seats at or
   * behind `from` rise at `time`. Cue each member's rise, raised pose and return
   * to the seat on `rise`, `peak` and `down`.
   *
   * @see {@link https://arxiv.org/abs/cond-mat/0210073 | Farkas, Helbing and Vicsek (2002), stadium wave speed and width}
   *
   * @param props The group, from, direction, time, speed and width.
   * @returns Each member's declared cue track, in member order. Give it to the
   *   performance's `cues`.
   */
  export function wave(
    props: IAutoMovieMotionHumanGroup.IWave,
  ): readonly IAutoMovieMotionHumanGroup.IRaised[] {
    return groupWave(props);
  }

  /**
   * Declare every member's claps, alone or falling into step.
   *
   * `sync` gives each member its seeded chance of joining the shared 2 Hz
   * beat. The others draw independent rates from 3.6 to 4.4 Hz and start
   * within one clap period. Member zero always starts at `start`. Claps can
   * land on `start` and must precede `end`.
   *
   * @see {@link https://arxiv.org/abs/cond-mat/0006423 | Neda et al. (2000), period doubling in rhythmic applause}
   *
   * @param props The group, window and synchrony.
   * @returns Each member's declared cue track, in member order. Give it to the
   *   performance's `cues` and sync the member's claps to its beats.
   */
  export function applause(
    props: IAutoMovieMotionHumanGroup.IApplause,
  ): readonly IAutoMovieMotionHumanGroup.IClaps[] {
    return groupApplause(props);
  }
}
