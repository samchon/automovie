import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieVector3,
} from "@automovie/interface";

import { placeHumanLeg } from "../../compose/internal/placeHumanLeg";
import {
  prepareRacketStanceTransfer,
  racketStanceTransfer,
} from "./racketStanceTransfer";
import { prepareMotionClockEnvelope } from "../../compose/internal/prepareMotionClockEnvelope";
import { humanLegArc } from "../../compose/internal/humanLegArc";

/*
 * Prepare the support intervals and knee loading for ready and split-step
 * racket phrases.
 * Parameter context: Entry posture and feet of the performer.
 * Parameter clock: The existing phrase clock, with its existing public events.
 * Parameter lead: The first foot out, on the racket side.
 * Parameter leftward: The local left direction in world space.
 * Parameter split: Whether to add a simultaneous hop between outward and recovery
 * steps.
 * Parameter extent: The authored movement extent multiplier for the jump.
 * Returns: Pelvis and leg primitives, with their ground contacts.
 */
export function racketStance(
  context: IAutoMovieMotionHumanActionContext,
  clock: IAutoMovieMotionClock,
  lead: AutoMovieHumanSide,
  leftward: IAutoMovieVector3,
  split: boolean,
  extent: number,
): IRacketStanceResult {
  const { body, entry }: IAutoMovieMotionHumanActionContext = context;
  const follow: AutoMovieHumanSide = lead === "left" ? "right" : "left";
  const ready: number = clock.at("ready");
  const relax: number = clock.at("relax");
  const flight: racketStanceTransfer.Window = {
    start: clock.at("strokeStart"),
    end: clock.at("stroke"),
  };
  const width: number = AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.subtract(
      entry.feet.left.ankle,
      entry.feet.right.ankle,
    ),
    leftward,
  );
  const widening: number = Math.max(
    0,
    (4 * body.measure.shoulderHalfWidth - width) / 2,
  );
  const spread: number = split ? body.measure.shoulderHalfWidth / 2 : 0;
  const clearance: number = CLEARANCE * body.measure.stature;
  const height: number = 0.03 * body.measure.stature * extent;
  const load: (t: number) => number = prepareMotionClockEnvelope(
    clock,
    ["start", "ready"],
    ["relax", "end"],
  );
  function offset(foot: AutoMovieHumanSide, distance: number): number {
    return (
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(
          entry.feet[foot].ankle,
          entry.posture.root,
        ),
        leftward,
      ) + (foot === "left" ? distance : -distance)
    );
  }
  const approach: racketStanceTransfer.ITransfer = prepareRacketStanceTransfer(
    0,
    ready,
    offset(follow, 0),
    offset(lead, widening),
  );
  const recovery: racketStanceTransfer.ITransfer = prepareRacketStanceTransfer(
    relax,
    clock.duration,
    offset(lead, widening + spread),
    offset(follow, 0),
  );
  const flying: (t: number) => racketStanceTransfer.Window | undefined =
    AutoMovieEngineKeyframeSearch.prepareFirstContaining([flight]);
  const progress: (t: number) => number =
    racketStanceTransfer.prepareRatio(flight);
  function lift(t: number): number {
    if (!split || flying(t) === undefined) return 0;
    const ratio: number = progress(t);
    return 4 * height * ratio * (1 - ratio);
  }
  const sink: number = 0.04 * body.measure.stature;
  const primitives: IAutoMovieMotionHumanPrimitive[] = [
    {
      channels: ["root", "trunk"],
      from: 0,
      to: clock.duration,
      write: (
        posture: IAutoMovieMotionHumanPosture,
        t: number,
      ): IAutoMovieMotionHumanPosture => {
        const loaded: number = load(t);
        const shift: number =
          t < ready && widening > 0
            ? approach.offset(t)
            : t >= relax && widening + spread > 0
              ? recovery.offset(t)
              : 0;
        const root: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
          posture.root,
          leftward,
          shift,
        );
        return {
          ...posture,
          root: {
            ...root,
            y: root.y - sink * loaded + lift(t),
          },
          pitch: posture.pitch + 15 * loaded,
        };
      },
    },
  ];
  const contacts: IAutoMovieMotionHumanContactWindow[] = [];
  for (const foot of ["left", "right"] as const) {
    const rest: IAutoMovieMotionHumanFoot.IPlacement = {
      ankle: entry.feet[foot].ankle,
      rotation: entry.feet[foot].rotation,
    };
    const side: number = foot === "left" ? 1 : -1;
    const open: IAutoMovieMotionHumanFoot.IPlacement = {
      ...rest,
      ankle: AutoMovieEngineVector3.addScaled(
        rest.ankle,
        leftward,
        side * widening,
      ),
    };
    const landed: IAutoMovieMotionHumanFoot.IPlacement = {
      ...rest,
      ankle: AutoMovieEngineVector3.addScaled(
        open.ankle,
        leftward,
        side * spread,
      ),
    };
    const outward: racketStanceTransfer.Window =
      approach.swings[foot === lead ? 0 : 1];    const inward: racketStanceTransfer.Window =
      recovery.swings[foot === follow ? 0 : 1];
    const departures: racketStanceTransfer.Window[] = [];
    if (widening > 0) departures.push(outward);
    if (split) departures.push(flight);
    if (widening + spread > 0) departures.push(inward);
    const departing: (t: number) => racketStanceTransfer.Window | undefined =
      AutoMovieEngineKeyframeSearch.prepareFirstContaining(departures);
    const outEase: (t: number) => number =
      racketStanceTransfer.prepareEase(outward);
    const inEase: (t: number) => number =
      racketStanceTransfer.prepareEase(inward);
    const flightEase: (t: number) => number =
      racketStanceTransfer.prepareEase(flight);
    const outClearance: number = widening > 0 ? clearance : 0;
    const inClearance: number = widening + spread > 0 ? clearance : 0;
    primitives.push(
      placeHumanLeg({
        body,
        side: foot,
        from: 0,
        to: clock.duration,
        placement: (
          _: IAutoMovieMotionHumanPosture,
          t: number,
        ): IAutoMovieMotionHumanFoot.IPlacement => {
          if (t < outward.start || t >= inward.end) return rest;
          if (t < outward.end)
            return humanLegArc(rest, open, outClearance, outEase(t));
          if (t >= inward.start)
            return humanLegArc(landed, rest, inClearance, inEase(t));
          if (!split || t < flight.start) return open;
          if (t >= flight.end) return landed;
          const ankle: IAutoMovieVector3 = AutoMovieEngineVector3.addScaled(
            open.ankle,
            leftward,
            side * spread * flightEase(t),
          );
          return {
            ankle: { ...ankle, y: ankle.y + lift(t) },
            rotation: rest.rotation,
          };
        },
        planted: (t: number): boolean => departing(t) === undefined,
      }),
    );
    let bearing: number = 0;
    for (const { start, end } of [
      ...departures,
      { start: clock.duration, end: clock.duration },
    ]) {
      if (bearing < start)
        contacts.push({
          part: `${foot}Foot`,
          kind: "plant",
          from: bearing / clock.duration,
          to: start / clock.duration,
          support: { kind: "ground" },
        });
      bearing = end;
    }
  }
  return { primitives, contacts };
}

/*
 * The height of each ready or recovery step above its ground baseline as a
 * fraction of stature.
 */
const CLEARANCE: number = 0.025;

/*
 * The record of `IRacketStanceResult`'s site.
 */
type IRacketStanceResult = {
  primitives: IAutoMovieMotionHumanPrimitive[];
  contacts: IAutoMovieMotionHumanContactWindow[];
};
