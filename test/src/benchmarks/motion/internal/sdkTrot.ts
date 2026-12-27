import type {
  IAutoMovieInstantReference,
  IAutoMovieStagingGroup,
} from "@automovie/interface";
import { AutoMovieMotionPassage } from "@automovie/motions";

import { sdkFrames } from "./sdkFrames";

/** Seconds of one stride, and seconds for which a fore and a hind foot stand in it. */
const TROT = { stride: 0.57, fore: 0.23, hind: 0.21 } as const;

/** Metres per second at which these were measured. */
const SPEED: number = 2.69;

/**
 * The trot of a dog, at the one speed at which its times were measured.
 *
 * @reference Choi et al. 2021, https://doi.org/10.3390/s21196366, the seconds of the stride and
 *   of each stance.
 */
export const sdkTrot = {
  /** Seconds of one stride. */
  STRIDE: TROT.stride,

  /** Metres per second at which the body has to go meanwhile. */
  SPEED,

  /**
   * The feet of a dog that trots along the world's `+Z` over the floor. `sdkCruise` leads its body.
   *
   * At the first and the last moment the left fore and the right hind foot are in the middle of
   * their stance, and the other two pass them in the air. That both feet of a pair go together
   * is a choice of the staging.
   */
  steps: ({ id, dog, strides, clearance = 0.04 }: {
    readonly id: string;

    /** Id of the body. */
    readonly dog: string;
    readonly strides: number;
    /** Metres above the previous contact on departure. */
    readonly clearance?: number;
  }): IAutoMovieStagingGroup => {
    const { beside, facing, moment, near, on, stood } = sdkFrames;
    const start: IAutoMovieInstantReference = moment("start");
    const foot = (limb: string, first: boolean) => {
      const seconds: number = limb.endsWith("Fore") ? TROT.fore : TROT.hind;
      // Where the foot stands follows from where the body is in the middle of its stance.
      const stands = (share: number) => ({
        a: beside(facing(stood(on(dog, limb), start)), { z: share * TROT.stride * SPEED }), b: on(dog, limb), hold: near(20),
      });
      const [middle, bears]: readonly [number, number] = [first ? 1 : 0.5, seconds / TROT.stride];
      return {
        beside: { ...stands(0), from: start, to: moment("start", seconds / 2) },
        end: {
          id: limb, phase: middle - bears / 2, hangs: !first, limb: null,
          contacts: [{ ...stands(middle), from: 0, to: bears, begin: { over: 0, clear: clearance }, end: { over: 0, clear: 0.04 } }],
        },
      } as const;
    };
    const [left, right] = [foot("leftFore", true), foot("rightHind", true)];
    return AutoMovieMotionPassage.steps({
      id, from: start,
      ends: [left.end, right.end, foot("rightFore", false).end, foot("leftHind", false).end], beside: [left.beside, right.beside],
      period: { least: TROT.stride, most: TROT.stride }, count: strides,
      shift: { in: { type: "world" }, by: { position: { x: 0, y: 0, z: TROT.stride * SPEED }, rotation: { x: 0, y: 0, z: 0, w: 1 } } },
      carrier: null, balanced: [],
    });
  },
} as const;
