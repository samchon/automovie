import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryUnitStepOperations as Unit,
} from "@automovie/geometry";

import type { IBedBout } from "./IBedBout";
import type { IBedBoutProps } from "./IBedBoutProps";
import type { IBedState } from "./IBedState";
import type { IBedStroke } from "./IBedStroke";
import { LEG_DIP } from "./LEG_DIP";
import { LEG_EXTENSION } from "./LEG_EXTENSION";
import { prepareBedContact } from "./prepareBedContact";
import { prepareBedStroke } from "./prepareBedStroke";
import { restBedDepth } from "./restBedDepth";

/**
 * Prepare a bout of bounces: a dip that throws the standing body into the first
 * flight, contacts that build the height up to the apex, and a landing that
 * brings the body to rest where it stood.
 *
 * Each flight rises `min(apex, keep * last + push)`. The body arrives at a
 * contact with its legs bent by what they add there, and extends them on the
 * bed. The landing is the first dip of its own speed, run backwards.
 *
 * @returns The bout, or null when the legs cannot reach one of the heights.
 */
export function prepareBedBout(
  { load, push, keep, apex, count }: IBedBoutProps,
): IBedBout | null {
  const gravity: number = Gravity.STANDARD;
  const rest: number = restBedDepth(load);
  const still: IBedState = { depth: rest, speed: 0 };
  const stiffness: number = Math.sqrt(
    (load.linear + 3 * load.cubic * rest * rest) / load.mass,
  );
  function dip(speed: number): IBedStroke | null {
    // On a linear bed the dip leaves a swing about the rest depth with its
    // phase counted from the dip's middle, which fixes the duration.
    const half: number = Math.PI + Math.atan((stiffness * rest) / speed);
    return prepareBedStroke(load, still, { depth: 0, speed: -speed }, LEG_DIP, {
      crouch: rest,
      duration: (2 * half) / stiffness,
    });
  }

  const speeds: number[] = [];
  let height: number = 0;
  for (let i: number = 0; i < count; ++i) {
    height = Math.min(apex, keep * height + push);
    speeds.push(Math.sqrt(2 * gravity * height));
  }

  const first: IBedStroke | null = dip(speeds[0]!);
  const landing: IBedStroke | null = dip(speeds[count - 1]!);
  if (!first || !landing) return null;
  const contacts: IBedStroke[] = [];
  for (let i: number = 1; i < count; ++i) {
    const before: number = speeds[i - 1]!, after: number = speeds[i]!;
    const contact: IBedStroke | null = prepareBedStroke(
      load,
      { depth: 0, speed: before },
      { depth: 0, speed: -after },
      LEG_EXTENSION,
      {
        crouch: 0,
        duration: prepareBedContact(load, before).duration + prepareBedContact(load, after).duration,
      },
    );
    if (!contact) return null;
    contacts.push(contact);
  }

  const flights: IBedBout["flights"][number][] = [];
  let takeoff: number = first.duration;
  for (const [i, speed] of speeds.entries()) {
    const contact: IBedStroke | undefined = contacts[i];
    const arrival: number = contact ? contact.at(0).bed.speed : speed;
    const touchdown: number = takeoff + (speed + arrival) / gravity;
    flights.push({
      takeoff,
      apex: takeoff + speed / gravity,
      touchdown,
      height: (speed * speed) / (2 * gravity),
    });
    if (contact) takeoff = touchdown + contact.duration;
  }
  const last: number = flights[count - 1]!.touchdown;

  function read(
    stroke: IBedStroke,
    second: number,
    sense: 1 | -1,
  ): ReturnType<IBedBout["at"]> {
    const { bed, crouch, speed } = stroke.at(second);
    return {
      drop: bed.depth + crouch,
      fall: sense * (bed.speed + speed),
      crouch,
      bed: { depth: bed.depth, speed: sense * bed.speed },
    };
  }

  return {
    duration: last + landing.duration,
    flights,
    crouches: [first, ...contacts, landing].map(({ crouch }) => crouch),
    at(second) {
      if (second < first.duration) return read(first, second, 1);
      if (second >= last)
        return read(landing, last + landing.duration - second, -1);
      let i: number = 0;
      while (i < count - 1 && second >= flights[i + 1]!.takeoff) ++i;
      const flight = flights[i]!;
      if (second >= flight.touchdown)
        return read(contacts[i]!, second - flight.touchdown, 1);
      const elapsed: number = second - flight.takeoff;
      return {
        drop: elapsed * ((gravity * elapsed) / 2 - speeds[i]!),
        fall: gravity * elapsed - speeds[i]!,
        crouch: (contacts[i]?.crouch ?? 0) * Unit.smootherstep(elapsed / (flight.touchdown - flight.takeoff)),
        bed: { depth: 0, speed: 0 },
      };
    },
  };
}
