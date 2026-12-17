import type {
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanAuthoring,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { releaseHumanContacts } from "../action-preparation/releaseHumanContacts";
import { joinHumanParts } from "./joinHumanParts";
import { orderHumanTracks } from "./orderHumanTracks";
import { prepareContinuingGripTracks } from "./prepareContinuingGripTracks";

/** Project the admitted parts and selected policy into a complete action or a retained prefix. */
export function composeHumanPreparation(
  props: Omit<IAutoMovieMotionHumanAuthoring.IPrepare, "phases"> & {
    phases: IAutoMovieMotionHumanAuthoring.IPrepareResult["phases"];
  },
  binding: Pick<IAutoMovieMotionHumanBinding, "interrupts" | "accepts" | "yields" | "family" | "balance" | "balanceWindow" | "physicalWindow"> | undefined,
  complete: boolean,
  publish?: <T>(value: T) => T,
): IAutoMovieMotionHumanPrepared {
  type IPrepare = typeof props;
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
  const phaseNames: Set<string> | undefined = props.base.events.length === 0
    ? undefined
    : new Set(phased.map((event: IAutoMovieMotionEvent): string => event.name));
  const events: IAutoMovieMotionEvent[] = [
    ...phased,
    ...props.base.events.filter(
      (event: IAutoMovieMotionEvent): boolean =>
        !phaseNames!.has(event.name),
    ),
  ];
  // A part that publishes an event the clock or the base already names at the
  // same second reports that one event, as the grip a pick-up's clock names
  // when the hand closes; the same name at another second is a second event.
  const published: Map<string, Set<number>> = new Map();
  for (const event of events) remember(event);
  for (const event of added.events)
    if (published.get(event.name)?.has(event.time) !== true) {
      events.push(event);
      remember(event);
    }
  const missing: boolean =
    props.decisive !== undefined &&
    !events.some(
      (event: IAutoMovieMotionEvent): boolean =>
        event.name === props.decisive,
    );
  let {
    balanceWindow,
    physicalWindow,
  }: IPrepare = props;
  const window: IPrepare["balanceWindow"] = binding?.balanceWindow;
  if (window !== undefined) balanceWindow = window;
  else if (publish !== undefined) balanceWindow = publish(balanceWindow);
  const physical: IPrepare["physicalWindow"] = binding?.physicalWindow;
  if (physical !== undefined) physicalWindow = physical;
  else if (publish !== undefined) physicalWindow = publish(physicalWindow);
  for (const track of props.base.tracks) {
    if (track.type !== "posture" || track.over) continue;
    if (balanceWindow === undefined) balanceWindow = track.balanceWindow;
    if (physicalWindow === undefined) physicalWindow = track.physicalWindow;
    if (balanceWindow !== undefined && physicalWindow !== undefined) break;
  }
  return {
    ...joined,
    end: props.phases.end,
    tracks: orderHumanTracks(joined.holds.length === 0 ? joined.tracks : [
      ...props.base.tracks,
      ...prepareContinuingGripTracks(joined, props.phases.end),
      ...added.tracks,
    ], joined.inputs),
    events,
    contacts: props.base.contacts.length === 0 || added.tracks.length === 0 ? joined.contacts : [
      ...releaseHumanContacts(
        props.base.contacts,
        added.tracks,
        props.phases.end,
        props.parts.some(
          (part: IAutoMovieMotionHumanPreparedPart): boolean => part.bears === true,
        ),
      ),
      ...added.contacts,
    ],
    variations: [
      ...props.base.variations,
      ...(props.phases.uses ?? []),
      ...added.variations,
    ],
    cues: joined.cues.length < 2 ? joined.cues : [...joined.cues].sort(
      (
        a: IAutoMovieMotionHumanAuthoring.ICue,
        b: IAutoMovieMotionHumanAuthoring.ICue,
      ): number =>
        a.time - b.time ||
        (a.entity < b.entity ? -1 : a.entity > b.entity ? 1 : 0) ||
        (a.name < b.name ? -1 : a.name > b.name ? 1 : 0),
    ),
    interrupts: complete ? (binding?.interrupts ?? declared(props.interrupts) ?? {}) : {},
    ...incomingCuts(),
    ...activeFamily(),
    ...(props.overlay === undefined ? {} : { overlay: props.overlay }),
    ...(props.physical === undefined ? {} : { physical: props.physical }),
    ...(physicalWindow === undefined ? {} : { physicalWindow }),
    ...activeBalance(),
    ...(balanceWindow === undefined ? {} : { balanceWindow }),
    ...(props.decisive === undefined || missing ? {} : { decisive: props.decisive }),
    ...yieldedChannels(),
  };

  function remember(event: IAutoMovieMotionEvent): void {
    const times: Set<number> | undefined = published.get(event.name);
    if (times === undefined) published.set(event.name, new Set([event.time]));
    else times.add(event.time);
  }

  function declared<T>(value: T): T {
    return publish === undefined ? value : publish(value);
  }

  function activeFamily(): Pick<IAutoMovieMotionHumanPrepared, "family"> {
    const family: IPrepare["family"] = binding?.family ?? props.family;
    return family === undefined ? {} : { family };
  }

  function activeBalance(): Pick<IAutoMovieMotionHumanPrepared, "balance"> {
    const balance: IPrepare["balance"] = binding?.balance ??
      declared(props.balance);
    return balance === undefined ? {} : { balance };
  }

  function yieldedChannels(): Pick<IAutoMovieMotionHumanPrepared, "yields"> {
    const yields: IAutoMovieMotionHumanPrepared["yields"] = binding?.yields ??
      declared(props.yields);
    return yields === undefined ? {} : { yields };
  }

  // A retained prefix can still receive an incoming cut, but cannot authorize an exit.
  function incomingCuts(): Pick<IAutoMovieMotionHumanPrepared, "accepts"> {
    const accepts: IAutoMovieMotionHumanPrepared["accepts"] = binding?.accepts ??
      declared(props.accepts);
    return accepts === undefined ? {} : { accepts };
  }
}
