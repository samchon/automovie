import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
  IAutoMovieMotionHumanReach,
} from "@automovie/interface";

import { AutoMovieMotionHumanGrip } from "../../authoring/AutoMovieMotionHumanGrip";
import type {
  IHumanClosedCollarRemovalCourse as IRemovalCourse,
} from "../apparel/overhead/IHumanClosedCollarRemovalCourse";
import type { IHumanThreadMeasure } from "../apparel/overhead/IHumanThreadMeasure";
import {
  prepareHumanClosedCollarRemovalCourse as course,
} from "../apparel/hands/prepareHumanClosedCollarRemovalCourse";
import { prepareLiftWrist } from "./prepare-human-reach-remove-closed-collar/prepareLiftWrist";
import { certifyLift } from "./prepare-human-reach-remove-closed-collar/certifyLift";

/** Take custody at the neck and lift the collar without changing its attitude. */
export function prepareHumanReachRemoveClosedCollar<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanReach.IThread<Instant>,
  times: IHumanThreadMeasure,
): IAutoMovieMotionHumanPreparedPart {
  const { garment, phases, held }: typeof props = props;
  const route: IRemovalCourse = course(context, props, times.opening);
  const radius: number = certifyLift(garment, route);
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
  // The retained hold owns custody from closure. Keep the contact for film
  // checks without publishing a second carrying span for the same hand.
  return {
    ...grip,
    tracks: grip.tracks.flatMap((track): IAutoMovieMotionHumanPreparedTrack[] =>
      track.type === "limb" && track.limb === `${held!.hand}Arm`
        ? [
            { ...track, end: times.opening },
            prepareLiftWrist(context, track, route, times, radius),
          ]
        : [track],
    ),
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
}
