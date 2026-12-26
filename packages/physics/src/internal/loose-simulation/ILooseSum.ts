import type { ILooseArrival } from "./ILooseArrival";

/** Everything that two parts do to each other in a small step, over all places at which they touch. */
export interface ILooseSum {
  /** Newtons that the second side receives. */
  readonly force: [number, number, number];

  /** Newton metres about the origin of the world that go with them. */
  readonly moment: [number, number, number];

  /** Its places, each times the size of its push. */
  readonly place: [number, number, number];

  /** Directions from the first side to the second in the same way. */
  readonly normal: [number, number, number];

  /** Metres per second of the first side against the second in the same way. */
  readonly approach: [number, number, number];

  /** Sum of the sizes. */
  size: number;

  /** First meeting at exactly the requested thickness, before any push. */
  arrival?: ILooseArrival;

  /** Greatest depth that is left, metres. */
  depth: number;

  /** Whether some place meets with a speed that something firm ends at once. */
  strikes: boolean;
}
