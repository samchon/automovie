import type {
  IAutoMovieMotionHumanPartSeatCycle,
  IAutoMovieMotionHumanPartSeatKeys,
  IAutoMovieMotionHumanRide,
  IAutoMovieMotionHumanSeatOffset,
} from "@automovie/interface";

/**
 * The shares of the pelvis's tilt that the trunk takes back. The lumbar spine
 * extends against the saddle's pitch in early stance (Byström et al., PMID
 * 20525053 and 19469236); the shares are authored.
 */
const COUNTER: IAutoMovieMotionHumanSeatOffset["counter"] = {
  spine: { pitch: 0.65, roll: 0.4 },
  chest: { pitch: 0.23, roll: 0.3 },
  neck: { pitch: 0.1, roll: 0.15 },
  head: { pitch: 0.08, roll: 0.15 },
};

/**
 * How far and how often each gait rocks the pelvis on the saddle. A collected
 * walk and trot pitch it twice a stride (Byström et al., PMID 20525053 and
 * 19469236) by small authored amplitudes. A canter rocks and rolls it once, at
 * authored amplitudes, and a gallop does as the canter (provisional: no source
 * read gives a rider's pelvis at the gallop).
 */
const ROCK: Readonly<
  Record<
    IAutoMovieMotionHumanRide.EquestrianGait,
    { readonly pitch: number; readonly roll: number; readonly swings: number }
  >
> = {
  walk: { pitch: 1.5, roll: 0, swings: 2 },
  trot: { pitch: 2.5, roll: 0, swings: 2 },
  canter: { pitch: 2.5, roll: 1, swings: 1 },
  gallop: { pitch: 2.5, roll: 1, swings: 1 },
};

/** The two-point seat over a jump (authored). */
const TWO_POINT: IAutoMovieMotionHumanSeatOffset = {
  pitch: 6,
  lift: 0.12,
  flexion: { spine: 11, chest: 8, neck: -8, head: -5 },
};

/** The deepest fold of the two-point seat, in mid-flight (authored). */
const FOLDED: IAutoMovieMotionHumanSeatOffset = {
  ...TWO_POINT,
  flexion: { spine: 14, chest: 10, neck: -8, head: -5 },
};

/**
 * Declare what a rider does over the saddle.
 *
 * The jump holds the two-point seat from the last hind hoof's liftoff to the
 * first fore hoof's landing (Clayton 1989, doi:10.1016/S0737-0806(89)80073-5).
 * The look back turns the trunk and the head by authored shares of their range
 * and leaves the pelvis with the saddle.
 */
export function declareEquestrian(
  props: IAutoMovieMotionHumanRide.IParamsEquestrian,
): readonly (
  | IAutoMovieMotionHumanPartSeatCycle
  | IAutoMovieMotionHumanPartSeatKeys
)[] {
  const { stride, jump, lookBack }: typeof props = props;
  const tracks: readonly IAutoMovieMotionHumanRide.IEquestrianStride[] =
    stride === undefined
      ? []
      : stride.type === "track"
        ? [stride]
        : stride.tracks;
  const toward: number = lookBack?.side === "right" ? -1 : 1;
  return [
    ...tracks.map(
      ({ cue, gait, lead }): IAutoMovieMotionHumanPartSeatCycle => ({
        type: "seatCycle",
        props: {
          cycle: { type: "cue", cue },
          offset: {
            pitch: ROCK[gait].pitch,
            roll: lead === "right" ? -ROCK[gait].roll : ROCK[gait].roll,
            counter: COUNTER,
          },
          swings: ROCK[gait].swings,
        },
      }),
    ),
    ...(jump === undefined
      ? []
      : [
          {
            type: "seatKeys",
            props: {
              keys: [
                { time: { type: "cue", cue: jump.approach } },
                {
                  time: { type: "cue", cue: jump.takeoff },
                  offset: TWO_POINT,
                },
                {
                  time: {
                    type: "between",
                    from: jump.takeoff,
                    to: jump.landing,
                    share: 0.5,
                  },
                  offset: FOLDED,
                },
                {
                  time: { type: "cue", cue: jump.landing },
                  offset: TWO_POINT,
                },
                { time: { type: "cue", cue: jump.recovery } },
              ],
            },
          } as const,
        ]),
    ...(lookBack === undefined
      ? []
      : [
          {
            type: "seatKeys",
            props: {
              keys: [
                {
                  time: {
                    type: "cue",
                    cue: lookBack.cue,
                    after: -lookBack.duration / 2,
                  },
                },
                {
                  time: { type: "cue", cue: lookBack.cue },
                  offset: {
                    twist: {
                      spine: 0.45 * toward,
                      chest: 0.45 * toward,
                      neck: 0.85 * toward,
                      head: 0.9 * toward,
                    },
                  },
                },
                {
                  time: {
                    type: "cue",
                    cue: lookBack.cue,
                    after: lookBack.duration / 2,
                  },
                },
              ],
            },
          } as const,
        ]),
  ];
}
