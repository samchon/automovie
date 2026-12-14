import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionInfluence,
} from "@automovie/interface";

/**
 * The ground plants a trunk change holds under the legs it writes, published
 * for the span its leg tracks claim.
 *
 * A part writing a leg track releases the base's contacts on that limb
 * (`releaseHumanContacts`), so a lean or a crouch that keeps its feet on the
 * ground states those plants itself. Over a carrier (another parallel action
 * beneath, whose own contacts stand), it states none. Over same-action parts
 * in `context.beneath` (`AutoMovieMotionHumanAuthoring.over`), it clips and
 * retains those parts' ground plants over the change's span so step lifts stay
 * open while planted intervals survive `releaseHumanContacts`. A change whose
 * heels rise frees the plants' held socket, so the audits read the sole's
 * lowest socket as it rolls onto the ball.
 *
 * @param context The action's context, whose entry or beneath plants are held.
 * @param props The legs written, the change's influence, the plan's end in
 *   seconds and whether the heels rise.
 * @returns The held plants, as shares of the plan.
 */
export function prepareHumanTrunkHeldPlants(
  context: IAutoMovieMotionHumanActionContext,
  props: {
    legs: readonly AutoMovieHumanSide[];
    influence: IAutoMovieMotionInfluence;
    end: number;
    rolls: boolean;
  },
): IAutoMovieMotionHumanPreparedContact[] {
  if (context.carrier !== undefined || props.end <= 0) return [];
  const startShare: number = props.influence.start / props.end;
  const endShare: number = props.influence.end / props.end;
  if (endShare <= startShare) return [];
  const beneath: readonly IAutoMovieMotionHumanPreparedPart[] | undefined =
    context.beneath;
  if (beneath !== undefined && beneath.length > 0) {
    const held: IAutoMovieMotionHumanPreparedContact[] = [];
    for (const side of props.legs) {
      const foot: `${AutoMovieHumanSide}Foot` = `${side}Foot`;
      let owner: IAutoMovieMotionHumanPreparedPart | undefined;
      for (let i = beneath.length - 1; i >= 0; i--) {
        if (
          beneath[i]!.contacts.some(
            (contact: IAutoMovieMotionHumanPreparedContact): boolean =>
              contact.part === foot,
          )
        ) {
          owner = beneath[i]!;
          break;
        }
      }
      if (owner === undefined) continue;
      for (const contact of owner.contacts) {
        if (
          contact.part !== foot ||
          contact.kind !== "plant" ||
          contact.support.kind !== "ground"
        )
          continue;
        const start: number = Math.max(contact.start, startShare);
        const end: number = Math.min(contact.end, endShare);
        if (end <= start) continue;
        const { socket, ...rest } = contact;
        held.push({
          ...rest,
          ...(props.rolls || socket === undefined ? {} : { socket }),
          start,
          end,
        });
      }
    }
    return held;
  }
  return context.entry.supports.flatMap(
    (
      support: IAutoMovieMotionHumanEntryState.ISupport,
    ): IAutoMovieMotionHumanPreparedContact[] => {
      if (
        support.kind !== "plant" ||
        support.support.kind !== "ground" ||
        !props.legs.some(
          (side: AutoMovieHumanSide): boolean =>
            context.entry.feet[side].planted && support.part === `${side}Foot`,
        )
      )
        return [];
      const { socket, ...held } = support;
      return [
        {
          ...held,
          ...(props.rolls || socket === undefined ? {} : { socket }),
          start: startShare,
          end: endShare,
        },
      ];
    },
  );
}
