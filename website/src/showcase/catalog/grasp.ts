import type { AutoMovieBodySide } from "@automovie/interface";
import type { AutoMovieMotionClosing, IAutoMovieMotionBend } from "@automovie/motions";

/** Start with an open hand and let the staged surfaces determine the closure. */
export function grasp(
  body: string,
  thing: string,
  side: AutoMovieBodySide = "right",
): AutoMovieMotionClosing.IGrasp {
  const bends: IAutoMovieMotionBend[] = [];
  const contacts: AutoMovieMotionClosing.IClose.IMember[] = [];
  for (const digit of ["Thumb", "Index", "Middle", "Ring", "Little"]) {
    const prefix = side + digit;
    const flex = (segment: string) => ({ body, of: prefix + segment, axis: "flexion" });
    const base = flex(digit === "Thumb" ? "Metacarpal" : "Proximal");
    const middle = flex(digit === "Thumb" ? "Proximal" : "Intermediate");
    const tip = flex("Distal");
    for (const coordinate of [base, middle, tip])
      bends.push({ coordinate, value: 0 });
    // A fingertip can extend as the preceding segment turns into contact.
    contacts.push(
      { solid: { body, part: middle.of }, by: [base, middle], later: 0, spread: 0.015 },
      { solid: { body, part: tip.of }, by: [middle, tip], later: 0, spread: 0.015 },
    );
  }
  const [first, ...others] = bends;
  const [contact, ...rest] = contacts;
  const opens = [first!, ...others] as const;
  return {
    on: { bodies: [thing] },
    members: [contact!, ...rest],
    opens,
    depth: 0.002,
    parts: { bends: opens, begins: 0.15, solid: 0.05 },
  };
}
