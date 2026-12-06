import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  IAutoMovieBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSegment,
} from "@automovie/interface";

import { humanChannelCovers } from "../../action-channels/humanChannelCovers";
import { motionHumanChannel } from "../../action-channels/motionHumanChannel";
import { FADE as HUMAN_SEGMENT_CLOCK_FADE } from "../../action-placement/human-segment-clock/FADE";
import { prepareBlendHumanJoint } from "../../joint-interpolation/prepareBlendHumanJoint";
import { ZERO_TUPLE } from "../../reference-frames/ZERO_TUPLE";
import type { IBuilt } from "./IBuilt";
import type { IDisplayOverlay } from "./IDisplayOverlay";
import type { IOverlayPath } from "./IOverlayPath";
import type { IOwned } from "./IOwned";
import type { IPerson } from "./IPerson";
import type { IPlacedOverlay } from "./IPlacedOverlay";
import type { IRelease } from "./IRelease";
import type { ISided } from "./ISided";
import { handedIn } from "./handedIn";
import { holdsOn } from "./holdsOn";
import { inner } from "./inner";
import { prepareContacts } from "./prepareContacts";
import { prepareRelease } from "./prepareRelease";

/** Bind the same overlay controls for every branch that includes it. */
export function prepareOverlay(
  { overlays, holds }: Pick<IPerson, "overlays" | "holds">,
  body: IAutoMovieMotionHumanBody,
  { overlay, drives, runs, entered }: IPlacedOverlay,
): IDisplayOverlay["build"] {
  const contactsAt: ReturnType<typeof prepareContacts> = prepareContacts(
    body,
    overlay,
  );
  const releaseAt: ReturnType<typeof prepareRelease> = prepareRelease(
    overlays,
    overlay,
  );
  const handed: readonly (readonly [number, number, number] | undefined)[] =
    handedIn(overlays, overlay);
  const holding: ISided<boolean> = {
    left: drives.left && holdsOn(holds, overlay.end, "left"),
    right: drives.right && holdsOn(holds, overlay.end, "right"),
  };
  const mixJoint: ReturnType<typeof prepareBlendHumanJoint> =
    prepareBlendHumanJoint(body);
  const bones: readonly IOwned[] = body.skeleton.bones
    .filter(({ bone }: IAutoMovieBone): boolean =>
      humanChannelCovers(overlay.channels, bone),
    )
    .map(({ bone }: IAutoMovieBone): IOwned => {
      const channel: AutoMovieMotionHumanChannel = motionHumanChannel(bone);
      const side: AutoMovieHumanSide | undefined = bone.startsWith("left")
        ? "left"
        : bone.startsWith("right")
          ? "right"
          : undefined;
      const ownsEntry: boolean = entered.includes(channel);
      return {
        bone,
        arm:
          side !== undefined && channel === `${side}Hand`
            ? `${side}Arm`
            : undefined,
        held:
          side !== undefined &&
          (channel === `${side}Arm` || channel === `${side}Hand`) &&
          holding[side],
        ownsEntry,
        handed: ownsEntry ? undefined : handed[AutoMovieEngineBoneIndex[bone]],
        retained: releaseAt.retains(bone),
        mix: mixJoint(bone),
      };
    });
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (over, without) => (
    t: number,
    carried: readonly IAutoMovieMotionHumanSegment.IHeld[],
    near: IAutoMovieMotionHumanComposed.INear | undefined,
    entering: number | undefined,
    anchors: IAutoMovieMotionHumanComposed.IAnchors | undefined,
    path?: IOverlayPath,
  ): IBuilt => {
    if (!runs(t, entering))
      return without(t, carried, near, entering, anchors, path);
    const coming: number = share(
      Math.min(
        1,
        Math.max(0, (t - overlay.entryTime) / HUMAN_SEGMENT_CLOCK_FADE),
      ),
    );
    const release: IRelease = releaseAt.weight(t, entering);
    const weight: number = Math.min(coming, release.weight);
    const shown: IBuilt = over(
      t,
      carried,
      inner(near, "over"),
      entering,
      anchors?.over,
      path,
    );
    const contacts: IAutoMovieMotionHumanPosture["limbs"] = {
      ...contactsAt(t, shown, weight),
      ...shown.contacts,
    };
    if (weight >= 1)
      return {
        ...shown,
        contacts,
        fits: { leaf: [], carried: {}, over: shown.fits },
      };
    const beneath: IBuilt = without(
      t,
      carried,
      inner(near, "without"),
      entering,
      anchors?.without,
      path,
    );
    const joined: number =
      coming < 1 && handed.length !== 0
        ? releaseAt.handoff(t, release.weight)
        : release.weight;
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...beneath.posture.joints,
    };
    for (const bone of bones) {
      const from: readonly [number, number, number] =
        beneath.posture.joints[bone.bone] ?? ZERO_TUPLE;
      const to: readonly [number, number, number] =
        shown.posture.joints[bone.bone] ?? ZERO_TUPLE;
      const contact: boolean =
        bone.arm !== undefined && contacts[bone.arm] !== undefined;
      const given: readonly [number, number, number] | undefined =
        contact || coming >= 1 ? undefined : bone.handed;
      const retained: boolean = bone.retained && release.retains;
      const leaving: number = retained ? 1 : release.weight;
      const own: number = contact
        ? 1
        : bone.held
          ? coming
          : bone.ownsEntry
            ? leaving
            : Math.min(coming, leaving);
      joints[bone.bone] =
        given === undefined
          ? bone.mix(from, to)(own)
          : bone.mix(from, bone.mix(given, to)(coming))(
              bone.held || retained ? 1 : joined,
            );
    }
    return {
      posture: { ...beneath.posture, joints },
      closed: shown.closed,
      contacts,
      fits: {
        leaf: [],
        carried: {},
        over: shown.fits,
        without: beneath.fits,
      },
    };
  };
}
