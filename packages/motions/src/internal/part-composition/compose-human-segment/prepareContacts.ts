import type {
  AutoMovieHumanLimb,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
} from "@automovie/interface";

import { findHumanContactLimb } from "../../action-preparation/findHumanContactLimb";
import { preparePosedHumanFrame } from "../../frame-composition/preparePosedHumanFrame";
import type { IPreparedPostureClosed } from "../../prepared-track-sampling/IPreparedPostureClosed";
import type { IBuilt } from "./IBuilt";
import type { IWindow } from "./IWindow";
import { prepareContactLimbRead } from "./prepareContactLimbRead";

/**
 * The active limb contacts of one overlay before its fade moves them: a
 * joint-only path contributes its complete displayed limb frame while fading
 * and none at full weight.
 */
export function prepareContacts(
  body: IAutoMovieMotionHumanBody,
  overlay: IAutoMovieMotionHumanSegment.IOverlay,
): (
  t: number,
  over: IBuilt,
  weight: number,
) => IAutoMovieMotionHumanPosture["limbs"] {
  const posed: ReturnType<typeof preparePosedHumanFrame> =
    preparePosedHumanFrame(body);
  // The overlay's own limb of each contact, then one reader per distinct limb.
  const held: readonly (AutoMovieHumanLimb | undefined)[] =
    overlay.motion.contacts.map(
      ({
        part,
      }: IAutoMovieMotionHumanPreparedContact): AutoMovieHumanLimb | undefined => {
        const limb: AutoMovieHumanLimb | undefined = findHumanContactLimb(part);
        return limb !== undefined && overlay.channels.includes(limb)
          ? limb
          : undefined;
      },
    );
  const reads: Partial<Record<AutoMovieHumanLimb, IWindow["read"]>> =
    Object.fromEntries(
      held
        .filter(
          (
            limb: AutoMovieHumanLimb | undefined,
            i: number,
          ): limb is AutoMovieHumanLimb =>
            limb !== undefined && held.indexOf(limb) === i,
        )
        .map(
          (
            limb: AutoMovieHumanLimb,
          ): readonly [AutoMovieHumanLimb, IWindow["read"]] => [
            limb,
            prepareContactLimbRead(body, limb),
          ],
        ),
    );
  const windows: readonly IWindow[] = overlay.motion.contacts.flatMap(
    (contact: IAutoMovieMotionHumanPreparedContact, i: number): IWindow[] => {
      const limb: AutoMovieHumanLimb | undefined = held[i];
      return limb === undefined
        ? []
        : [
            {
              limb,
              read: reads[limb]!,
              start: overlay.offset + contact.start * overlay.motion.end,
              end: overlay.offset + contact.end * overlay.motion.end,
            },
          ];
    },
  );
  return (
    t: number,
    over: IBuilt,
    weight: number,
  ): IAutoMovieMotionHumanPosture["limbs"] => {
    const contacts: IAutoMovieMotionHumanPosture["limbs"] = {};
    let pose: IAutoMoviePose | undefined;
    for (const { limb, read, start, end } of windows) {
      if (t < start || end <= t) continue;
      const goal: IAutoMovieHumanLimbGoal | undefined = over.closed.reduce<
        IAutoMovieHumanLimbGoal | undefined
      >(
        (
          found: IAutoMovieHumanLimbGoal | undefined,
          closed: IPreparedPostureClosed,
        ): IAutoMovieHumanLimbGoal | undefined => closed.goals[limb] ?? found,
        undefined,
      );
      if (goal !== undefined) {
        contacts[limb] = { ...goal, planted: true };
        continue;
      }
      // A joint-only path at full weight is displayed on its own joints.
      if (weight >= 1) continue;
      contacts[limb] = read((pose ??= posed(over.posture)));
    }
    return contacts;
  };
}
