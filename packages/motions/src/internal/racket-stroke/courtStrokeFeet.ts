import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
} from "@automovie/interface";

import { placeHumanLeg } from "../limb-chain-placement/placeHumanLeg";
import { prepareHumanLegArc } from "../limb-chain-placement/prepareHumanLegArc";
import type {
  ICourtStrokeFeetResult,
} from "./court-stroke-feet/ICourtStrokeFeetResult";
import type { ISupport } from "./court-stroke-feet/ISupport";

/** Prepare both foot placements and ground-support intervals using the pelvis flight curve. */
export function courtStrokeFeet({
  body,
  stance,
  landings,
  stepFoot,
  clock,
  clearance,
  flight,
}: ISupport): ICourtStrokeFeetResult {
  const duration: number = clock.end;
  const stepRatio: (t: number) => number = clock.ratio("stepStart", "plant");
  const relaxRatio: (t: number) => number = clock.ratio("relax", "end");
  const primitives: IAutoMovieMotionHumanPrimitive[] = [];
  const contacts: IAutoMovieMotionHumanContactWindow[] = [];
  for (const foot of ["left", "right"] as const) {
    const from: IAutoMovieMotionHumanFoot.IPlacement = stance[foot];
    const stepping: boolean = foot === stepFoot;
    const to: IAutoMovieMotionHumanFoot.IPlacement = landings[foot];
    const leave: number = stepping ? clock.time("stepStart") : 0;
    const plant: number = stepping ? clock.time("plant") : 0;
    const relax: number = clock.time("relax");
    const arc: ReturnType<typeof prepareHumanLegArc> | undefined = stepping
      ? prepareHumanLegArc(from, to, clearance)
      : undefined;
    function planted(t: number): boolean {
      return (
        !flight.airborne(t) &&
        (!stepping || t <= leave || (t >= plant && t <= relax) || t >= duration)
      );
    }
    primitives.push(
      placeHumanLeg({
        body,
        side: foot,
        start: 0,
        end: duration,
        placement: (
          _: IAutoMovieMotionHumanPosture,
          t: number,
        ): IAutoMovieMotionHumanFoot.IPlacement => {
          const ratio: number =
            t <= relax
              ? stepRatio(t)
              : 1 - relaxRatio(t);
          const placed: IAutoMovieMotionHumanFoot.IPlacement =
            arc === undefined ? from : arc(ratio);
          return {
            ...placed,
            ankle: { ...placed.ankle, y: placed.ankle.y + flight.lift(t) },
          };
        },
        planted,
      }),
    );
    function contact(a: number, b: number): void {
      if (a < b)
        contacts.push({
          part: `${foot}Foot`,
          kind: "plant",
          start: a / duration,
          end: b / duration,
          support: { kind: "ground" },
        });
    }
    if (stepping) contact(0, leave);
    if (flight.enabled) {
      contact(plant, flight.takeoff);
      contact(flight.landing, stepping ? relax : duration);
    } else contact(plant, stepping ? relax : duration);
  }
  return { primitives, contacts };
}
