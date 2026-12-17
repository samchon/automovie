import type { IAutoMovieMotionHumanContactWindow } from "@automovie/interface";

import type { IHumanRideWindowsInput } from "./IHumanRideWindowsInput";

/**
 * A ride's support windows on its support: the seat bears on it throughout,
 * except that an equestrian articulation lifts it off between its lift and its
 * settle and a rising trot leaves it to the stirrups; each resting foot plants
 * on the support or on a named moving part. A retained stirrup plant keeps
 * its entering socket; a newly placed foot plants by its ball from `take` on. The
 * windows a held prop keeps come first.
 * Parameter input: The support, the ride's own length and its feet and seat.
 * Returns: The windows.
 */
export function humanRideWindows(
  input: IHumanRideWindowsInput,
): IAutoMovieMotionHumanContactWindow[] {
  const { on, end } = input;
  function bears(
    part: IAutoMovieMotionHumanContactWindow["part"],
    kind: IAutoMovieMotionHumanContactWindow["kind"],
  ): IAutoMovieMotionHumanContactWindow {
    return {
      part,
      kind,
      start: 0,
      end: 1,
      support: {
        kind: "prop",
        subject: on,
        ...(part === "seat" && input.seat !== undefined
          ? { point: input.seat }
          : {}),
      },
      ...(kind === "plant" ? { socket: "ball" } : {}),
    };
  }
  const contacts: IAutoMovieMotionHumanContactWindow[] = [...input.kept];
  for (const foot of input.resting)
    contacts.push(
      foot.pedal === undefined
        ? bears(foot.side === "left" ? "leftFoot" : "rightFoot", "plant")
        : {
            ...bears(foot.side === "left" ? "leftFoot" : "rightFoot", "plant"),
            support: { kind: "prop", subject: on, point: foot.pedal },
            ...(foot.socket === undefined ? {} : { socket: foot.socket }),
          },
    );
  for (const { side, id } of input.placed)
    contacts.push({
      ...bears(side === "left" ? "leftFoot" : "rightFoot", "plant"),
      support: { kind: "prop", subject: on, point: id },
      start: input.take / end,
    });
  // A retained hand is already on its handle when the ride starts.
  // The carrier drives these sites, never the hands that grip them.
  for (const side of ["left", "right"] as const) {
    const point: string | undefined = input.hands?.[side];
    if (point !== undefined)
      contacts.push({
        part: `${side}Hand`,
        kind: "grip",
        start: input.retainedHands?.[side] ? 0 : input.take / end,
        end: 1,
        support: { kind: "prop", subject: on, point, carries: false },
      });
  }
  if (input.offSeat !== undefined) {
    const [lift, settle]: readonly [number, number] = input.offSeat;
    contacts.unshift(
      { ...bears("seat", "seat"), end: lift / end },
      { ...bears("seat", "seat"), start: settle / end },
    );
  } else if (!input.rising) contacts.unshift(bears("seat", "seat"));
  return contacts;
}
