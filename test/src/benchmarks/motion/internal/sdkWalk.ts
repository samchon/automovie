import type {
  AutoMovieBodySide,
  IAutoMovieFrameReference,
  IAutoMovieInstantReference,
  IAutoMovieStagingGroup,
} from "@automovie/interface";
import { AutoMovieMotionPassage } from "@automovie/motions";

import { sdkFrames } from "./sdkFrames";
import type { sdkStage } from "./sdkStage";

/**
 * A person who stands walks straight ahead and stands again.
 *
 * Foot number `n`, counted from 1, leaves the floor at the moment `off<n>` and lands at
 * `land<n>`. The left foot goes first, and the last one closes up to the one before it. The
 * person stands from the moment `stands` on, which is the end of the act, until the staging
 * ends.
 */
export function sdkWalk(props: sdkWalk.IProps): IAutoMovieStagingGroup {
  const { id, person, from, at: spot, metres, steps, seconds, within } = props;
  const { on, beside, facing, kept, moment, near, stood } = sdkFrames;
  const { facing: heading = 0 } = spot;
  const floor: IAutoMovieFrameReference = on("floor", "top");
  const each: readonly number[] = Array.from(
    { length: steps },
    (_, index) => index + 1,
  );
  const side = (step: number): AutoMovieBodySide => (step % 2 === 0
    ? "right"
    : "left");
  const stride: number = metres / (steps - 1);
  const gone = (step: number): number => stride *
    Math.min(Math.max(step, 0), steps - 1);

  // At a landing the hips are between both feet.
  const middle = (step: number): number => (gone(step - 1) + gone(step)) / 2;
  const along = (way: number): IAutoMovieFrameReference => {
    const radians: number = (heading * Math.PI) / 180;
    return beside(floor, {
      x: spot.x + way * Math.sin(radians),
      z: spot.z + way * Math.cos(radians),
      turn: heading,
    });
  };
  const footprint = (way: number, step: number): IAutoMovieFrameReference =>
    beside(along(way), { x: side(step) === "left" ? 0.1 : -0.1, z: 0.04 });
  const hips = (
    way: number,
    y: number,
    distance: number = 0.04,
  ): Pick<IBeat, "root" | "named"> => ({
    root: {
      frame: on(person),
      in: along(way),
      place: { x: 0, z: 0 },
      facing: 0,
      spread: { distance, angle: 8 },
    },
    named: [
      {
        frame: on(person),
        in: stood(on(person), from),
        place: { y },
        spread: { distance: 0.03, angle: 8 },
      },
    ],
  });
  // A longer step brings the hips lower.
  const lowered: number = -0.015 - 0.11 * stride ** 2;
  const swing: number = ((1 - SHARED) * seconds) / 2;
  const zero = { type: "held", value: 0 } as const;
  // A sole bearing across its patch can turn on the floor but cannot tip through it.
  const flat = { ...near(10), turnX: zero, turnZ: zero };

  return AutoMovieMotionPassage.course({
    id, from,
    contacts: [-1, 0, ...each].flatMap((
      step,
    ): readonly AutoMovieMotionPassage.ICourse.IContact[] => {
      const lands: string = step < 1 ? "begin" : `land${step}`;
      const sole: AutoMovieMotionPassage.ICourse.IContact = {
        a: step < 1 ? floor : footprint(gone(step), step),
        b: on(person, `${side(step)}Sole`),
        hold: step < 1 ? kept(from) : flat,
        from: lands, to: null, sets: null,
      };
      if (step > steps - 2) return [sole];
      if (step < 0) return [{ ...sole, to: "off1" }];
      // The pads are on a separate link. Their landing pose need not be on the floor.
      // They meet it as the sole leaves, then keep that spot while the heel rises.
      const transfer = moment(`${id}/mid${step + 1}`);
      return [{ ...sole, to: transfer }, {
        a: along(gone(step)), b: on(person, `${side(step)}ToePads`),
        hold: {
          ...kept(transfer), y: zero, turnZ: zero,
          turnX: { type: "bounded", least: -10, most: 10 },
        },
        from: transfer, to: `off${step + 2}`, sets: lands,
      }];
    }),
    balanced: [{ bodies: [person], from: "begin", to: "off1" }, { bodies: [person], from: "stands", to: null }],
    beats: [
      beat("off1", LOAD, {
        sets: "begin",
        named: [{
          frame: { type: "mass", bodies: [person] },
          in: facing(on(person, "rightSole")),
          place: { x: 0, z: 0 },
          spread: { distance: 0.04, angle: 8 },
        }],
      }),
      ...each.flatMap((step): readonly IBeat[] => {
        const passing = hips((middle(step - 1) + middle(step)) / 2, lowered + 0.025);
        return [
          ...(step === 1 ? [] : [beat(`off${step}`, SHARED * seconds, {})]),
          beat(`mid${step}`, swing, {
            ...passing,
            named: [...passing.named, {
              frame: facing(on(person, `${side(step)}Sole`)), in: footprint((gone(step - 2) + gone(step)) / 2, step),
              place: { x: 0, y: 0.05, z: 0 }, spread: { distance: 0.03, angle: 20 },
            }],
            sets: `off${step}`,
          }),
          beat(`land${step}`, swing, hips(middle(step), lowered)),
        ];
      }),
      beat("stands", 0.3, hips(metres, 0, within)),
    ],
  });
}
/** What a walk is told. */
export declare namespace sdkWalk {
  /** Who walks, and where. */
  export interface IProps {
    readonly id: string;
    readonly person: string;

    /** When the weight begins to leave the first foot. The person has stood still until then. */
    readonly from: IAutoMovieInstantReference;

    /** Where the person stands. */
    readonly at: sdkStage.ISpot;

    /** Length of the way. */
    readonly metres: number;

    /** Number of steps with the one that closes up, at least 2. */
    readonly steps: number;

    /** Seconds from one landing to the next. */
    readonly seconds: number;

    /** Metres by which the hips may miss the goal in the end. */
    readonly within: number;
  }
}

type IBeat = AutoMovieMotionPassage.ICourse.IBeat;

/** Seconds in which the weight leaves the first foot, and the share of a step for which both feet bear. */
const LOAD: number = 0.35;
const SHARED: number = 0.22;

/** A moment of the walk. What is not stated of it is open. */
function beat(name: string, arrives: number, more: Partial<IBeat>): IBeat {
  return {
    name,
    arrives,
    sets: null,
    turns: null,
    root: null,
    named: [],
    joints: [],
    free: [],
    ...more,
  };
}
