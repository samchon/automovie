import type { IAutoMovieStagingNumber } from "@automovie/interface";

/**
 * An arm by its joints: degrees by which it swings ahead at the shoulder and is bent at the elbow,
 * and where they are stated, those by which it goes out to its own side and by which the forearm
 * turns the palm back. All count from an arm that hangs beside the chest with its palm inward.
 */
export type IArm<Angle extends IAutoMovieStagingNumber = number> =
  readonly [swing: Angle, elbow: Angle, aside?: Angle, pronates?: Angle];
