import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedWeapon,
  IAutoMovieMotionHumanWeapon,
} from "@automovie/interface";

import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { humanWeaponSegments } from "../weapon-contact/humanWeaponSegments";

/**
 * Offer a striking limb to the joint contact resolution over a window, and
 * ride the stopped limb on the body it meets.
 */
export function weaponOffer<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanWeapon.IOffer<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const opened: number = props.phases.time(props.start);
  const closed: number = props.phases.time(props.end);
  if (closed <= opened)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "end",
      value: props.end,
      feasible: {
        kind: "range",
        minimum: opened,
        maximum: null,
        unit: "s",
        open: "minimum",
      },
      reason: `the weapon's window closes at ${closed.toFixed(3)} s, not after it opens at ${opened.toFixed(3)} s`,
      fix: "name a closing instant after the opening one",
    });
  const tail: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "weapon.tail" });
  const ride: string = `weapon.${props.weapon.limb}`;
  return prepareHumanPart({
    weapons: humanWeaponSegments(
      context.body,
      props.weapon.limb,
      opened,
      closed + tail.value,
    ).map(
      (
        weapon: IAutoMovieMotionHumanPreparedWeapon,
        i: number,
      ): IAutoMovieMotionHumanPreparedWeapon => ({
        ...weapon,
        rides: [ride],
        // The limb is one weapon of three capsules: its first carries the
        // strike's record, so a limb offers one record at most.
        ...(i === 0 && props.record !== undefined
          ? { record: props.record }
          : {}),
      }),
    ),
    modifiers: [ride],
    defaults: [tail.use],
  });
}
