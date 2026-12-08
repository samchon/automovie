import type { IAutoMovieMotionHumanSegment } from "@automovie/interface";

import type { IHumanGripSource } from "./IHumanGripSource";

/**
 * Read a person's carrying declarations of the props `includes` admits.
 *
 * Yields wears, mounts, holds, then hand grips, each over primary actions
 * before overlays.
 */
export function* readHumanGripSources(
  person: IAutoMovieMotionHumanSegment.IPerson,
  includes: (subject: string) => boolean,
): Iterable<IHumanGripSource> {
  const segments: readonly IAutoMovieMotionHumanSegment[] = [
    ...person.segments,
    ...person.overlays,
  ];
  for (const segment of segments)
    for (const wear of segment.motion.wears)
      if (includes(wear.prop))
        yield { type: "wear", subject: wear.prop, segment, wear };
  // A prop set on another prop's socket rides it like a worn one.
  for (const segment of segments)
    for (const mount of segment.motion.mounts)
      if (includes(mount.prop))
        yield { type: "mount", subject: mount.prop, segment, mount };
  for (const hold of person.holds)
    if (includes(hold.prop)) yield { type: "hold", subject: hold.prop, hold };
  for (const segment of segments)
    for (const [index, contact] of segment.motion.contacts.entries()) {
      const { kind, support, part } = contact;
      if (
        kind !== "grip" ||
        support.kind !== "prop" ||
        support.carries === false ||
        !includes(support.subject) ||
        (part !== "leftHand" && part !== "rightHand")
      )
        continue;
      yield {
        type: "contact",
        subject: support.subject,
        segment,
        index,
        contact,
        materialParticle: support.materialParticle,
        side: part === "leftHand" ? "left" : "right",
      };
    }
}
