import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanReach,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import {
  prepareHumanClosedCollarRemovalCourse as course,
} from "../apparel/hands/prepareHumanClosedCollarRemovalCourse";
import type { IHumanThreadMeasure } from "../apparel/overhead/IHumanThreadMeasure";
import { certifyLift } from "./prepare-human-reach-remove-closed-collar/certifyLift";
import { prepareLiftWrist } from "./prepare-human-reach-remove-closed-collar/prepareLiftWrist";

/** Take custody at the neck and lift the collar without changing its attitude. */
export function prepareHumanReachRemoveClosedCollar<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IThread<Instant>,
  times: IHumanThreadMeasure,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const { garment, phases, held }: typeof props = props;
  const prepared = course(context, props, times.opening);
  if (!prepared.success) return prepared;
  const route = prepared.value;
  const lift = certifyLift(garment, route);
  if (!lift.success) return lift;
  const grip: IAutoMovieMotionHumanPreparedPart = AutoMovieMotionHumanGrip.on(
    context,
    {
      phases,
      side: held!.hand,
      target: route.target,
      time: props.times.opening,
      take: true,
      recourse: [],
      stages: [
        {
          type: "goal",
          start: props.times.clear,
          ...(times.clear === times.end ? {} : { end: "end" as Instant }),
          goal: {
            effector: { type: "held", prop: garment },
            target: { type: "world", transform: route.raised },
            track: "frozen",
            align: "frame",
            freedom: { type: "fixed" },
          },
        },
      ],
    },
  );
  const tracks: IAutoMovieMotionHumanPreparedTrack[] = [];
  for (const track of grip.tracks) {
    if (track.type !== "limb" || track.limb !== `${held!.hand}Arm`) {
      tracks.push(track);
      continue;
    }
    const wrist = prepareLiftWrist(context, track, route, times, lift.value);
    if (!wrist.success) return wrist;
    tracks.push({ ...track, end: times.opening }, wrist.value);
  }
  // The retained hold owns custody from closure. Keep the contact for film
  // checks without publishing a second carrying span for the same hand.
  const value: IAutoMovieMotionHumanPreparedPart = {
    ...grip,
    tracks,
    contacts: grip.contacts.map(
      (contact: IAutoMovieMotionHumanPreparedContact): IAutoMovieMotionHumanPreparedContact =>
        contact.kind === "grip" && contact.support.kind === "prop" && contact.support.subject === garment
          ? {
              ...contact,
              support: { ...contact.support, point: held!.site, carries: false },
            }
          : contact,
    ),
    events: [...grip.events, { name: "collarClear", time: times.clear }],
  };
  return { ...prepared, value };
}
