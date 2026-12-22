import type { IAutoMovieMotionHumanPartContact } from "@automovie/interface";

/**
 * Declares that a part of the body is in contact with a person or a prop.
 *
 * Another operation of the same action brings the part there. Use
 * `AutoMovieMotionHumanGrip` for a hand that takes a prop.
 *
 * @example
 *   // The right hand lies on the performer's own nose.
 *   const touch = AutoMovieMotionHumanContact.hold({
 *     part: "rightHand", kind: "grip", start: "arrived", end: "leaves",
 *     support: { kind: "person", subject: "a", type: "region", region: "nose" },
 *   });
 */
export namespace AutoMovieMotionHumanContact {
  /**
   * Keep a part of the body in contact between two instants.
   *
   * @param props The part, the kind of contact, what it touches and when.
   * @returns The operation that publishes the contact.
   */
  export function hold<Instant extends string>(
    props: IAutoMovieMotionHumanPartContact<Instant>["props"],
  ): IAutoMovieMotionHumanPartContact<Instant> {
    return { type: "contact", props };
  }
}
