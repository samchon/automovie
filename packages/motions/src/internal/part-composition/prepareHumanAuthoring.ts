import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { releaseHumanContacts } from "../action-preparation/releaseHumanContacts";
import { admitHumanParts } from "./admitHumanParts";
import { joinHumanParts } from "./joinHumanParts";
import { orderHumanTracks } from "./orderHumanTracks";

/** Assemble an act's parts, phase events and contact releases. */
export function prepareHumanAuthoring(
  context: Pick<IAutoMovieMotionHumanActionContext, "subject"> &
    Partial<Pick<IAutoMovieMotionHumanActionContext, "body">>,
  props: IPrepare,
): IAutoMovieMotionHumanPrepared {
  admitHumanParts(context, props);
  const joined: IAutoMovieMotionHumanPreparedPart = joinHumanParts([
    props.base,
    ...props.parts,
  ]);
  const added: Pick<
    IAutoMovieMotionHumanPreparedPart,
    "tracks" | "events" | "contacts" | "variations"
  > = {
    tracks: joined.tracks.slice(props.base.tracks.length),
    events: joined.events.slice(props.base.events.length),
    contacts: joined.contacts.slice(props.base.contacts.length),
    variations: joined.variations.slice(props.base.variations.length),
  };
  const phased: readonly IAutoMovieMotionEvent[] = props.phases.events();
  const events: readonly IAutoMovieMotionEvent[] = [
    ...phased,
    ...props.base.events.filter(
      (event: IAutoMovieMotionEvent): boolean =>
        !phased.some(
          (named: IAutoMovieMotionEvent): boolean =>
            named.name === event.name,
        ),
    ),
    ...added.events,
  ];
  if (
    props.decisive !== undefined &&
    !events.some(
      (event: IAutoMovieMotionEvent): boolean =>
        event.name === props.decisive,
    )
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "decisive",
      value: props.decisive,
      feasible: {
        kind: "alternatives",
        values: events.map(
          (event: IAutoMovieMotionEvent): string => event.name,
        ),
      },
      reason: `the act names no event "${props.decisive}"`,
      fix: "name the decisive instant by one of the act's events",
    });
  let {
    balanceWindow,
    physicalWindow,
  }: IPrepare = props;
  for (const track of props.base.tracks) {
    if (track.type !== "posture" || track.over) continue;
    if (balanceWindow === undefined) balanceWindow = track.balanceWindow;
    if (physicalWindow === undefined) physicalWindow = track.physicalWindow;
    if (balanceWindow !== undefined && physicalWindow !== undefined) break;
  }
  return {
    ...joined,
    end: props.phases.end,
    tracks: orderHumanTracks(joined.tracks, joined.inputs),
    events,
    contacts: [
      ...releaseHumanContacts(
        props.base.contacts,
        added.tracks,
        props.phases.end,
      ),
      ...added.contacts,
    ],
    variations: [
      ...props.base.variations,
      ...(props.phases.uses ?? []),
      ...added.variations,
    ],
    cues: [...joined.cues].sort(
      (
        a: IAutoMovieMotionHumanAuthoring.ICue,
        b: IAutoMovieMotionHumanAuthoring.ICue,
      ): number =>
        a.time - b.time ||
        (a.entity < b.entity ? -1 : a.entity > b.entity ? 1 : 0) ||
        (a.name < b.name ? -1 : a.name > b.name ? 1 : 0),
    ),
    interrupts: props.interrupts ?? {},
    ...(props.accepts === undefined ? {} : { accepts: props.accepts }),
    ...(props.family === undefined ? {} : { family: props.family }),
    ...(props.overlay === undefined ? {} : { overlay: props.overlay }),
    ...(props.physical === undefined ? {} : { physical: props.physical }),
    ...(physicalWindow === undefined ? {} : { physicalWindow }),
    ...(props.balance === undefined ? {} : { balance: props.balance }),
    ...(balanceWindow === undefined ? {} : { balanceWindow }),
    ...(props.decisive === undefined ? {} : { decisive: props.decisive }),
    ...(props.yields === undefined ? {} : { yields: props.yields }),
  };
}

type IPrepare = Omit<IAutoMovieMotionHumanAuthoring.IPrepare, "phases"> & {
  phases: Pick<
    IAutoMovieMotionHumanAuthoring.IPrepare["phases"],
    "end" | "events" | "uses"
  >;
};
