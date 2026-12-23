import type { stretchedArm } from "./stretchedArm";

/** One jump with a ball for a basket, alike for every body and either hand. */
export interface ICourtShot {
  /** The palm of the hand that carries the ball, as the jump is gathered, at the take-off, at the release and after it. */
  readonly shoots: readonly [
    gather: stretchedArm.IPlace, lift: stretchedArm.IPlace, release: stretchedArm.IPlace, follow: stretchedArm.IPlace,
  ];

  /** The other hand stays on the ball's side until this event; then it goes to its own place. */
  readonly guides: { readonly until: "flight" | "release"; readonly place: stretchedArm.IPlace };

  /** Shares of the flight up to the release, from there through the follow and until the landing. */
  readonly air: readonly [release: number, follow: number, landing: number];

  /** Seconds to sink, to spring and to come to rest after the landing. */
  readonly seconds: { readonly load: number; readonly gather: number; readonly recover: number };

  /** Degrees the knees bend for the spring. */
  readonly depth: number;
}
