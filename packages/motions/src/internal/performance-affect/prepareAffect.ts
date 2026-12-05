import { AutoMovieEngineRandom } from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanAffect,
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieRandom,
} from "@automovie/interface";

import { prepareHumanJointTrack } from "../../internal/prepared-tracks/prepareHumanJointTrack";
import { prepareHumanPart } from "../../internal/action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Affect displays as an additive layer, each a few pulses of trunk, shoulder,
 * head and jaw angles that start and end at zero. A pulse is keyed where it
 * turns, at rest there, so every segment is a minimum-jerk quintic, and the
 * pulses of a display add.
 *
 * They are joint angles because no body point is brought anywhere: the display
 * is the trunk's and head's own convulsion or stretch. Limb goals are untouched
 * and solved after the trunk, so contacts and held objects stay where they are.
 *
 * Amplitudes and timings are provisional, read from no measured source, except
 * where a display cites one.
 */
export function prepareAffect(
  displays: readonly IAutoMovieMotionHumanAffect.IDisplay[],
): IAutoMovieMotionHumanLayer {
  const tracks: readonly IAutoMovieMotionHumanPreparedJoint[] =
    displays.flatMap(display);
  return {
    name: "affect",
    channels: ["head", "trunk"],
    prepare: (): IAutoMovieMotionHumanPreparedPart =>
      prepareHumanPart({ tracks }),
  };
}

/** One display's tracks, refused where its length cannot fit it. */
function display(
  shown: IAutoMovieMotionHumanAffect.IDisplay,
): readonly IAutoMovieMotionHumanPreparedJoint[] {
  const form: IDisplayForm = formOf(shown.kind);
  const length: number = shown.duration ?? form.length;
  AutoMovieMotionHumanRefusal.Bound.above("duration", length, form.least, "s");
  const amplitude: number = shown.amplitude ?? 1;
  const start: number = shown.time;
  const end: number = start + length;
  return form.pulses({
    length,
    amplitude,
    random: AutoMovieEngineRandom.createRandom(
      AutoMovieEngineRandom.deriveSeed(
        "affect",
        shown.seed ?? `${shown.kind}@${start}`,
      ),
    ),
  }).flatMap(
    (pulse: IPulse): IAutoMovieMotionHumanPreparedJoint[] =>
      pulse.angles.map(
        ([bone, angles]: IBoneAngles): IAutoMovieMotionHumanPreparedJoint =>
          prepareHumanJointTrack({
            start,
            end,
            bone,
            blend: "add",
            angles: pulse.keys.map(([time, value]: IKey) => ({
              type: "stop" as const,
              time: start + time,
              value: {
                x: amplitude * value * angles[0],
                y: amplitude * value * angles[1],
                z: amplitude * value * angles[2],
              },
            })),
          }),
      ),
  );
}

/**
 * A display's own length, the length it must exceed to fit, seconds, and its
 * pulses.
 */
function formOf(kind: IAutoMovieMotionHumanAffect.Kind): IDisplayForm {
  switch (kind) {
    case "laugh":
      return { length: 1.5, least: 0, pulses: laugh };
    case "sigh":
      return { length: 3.5, least: 0, pulses: sigh };
    case "yawn":
      return { length: 6, least: 0, pulses: yawn };
    case "cough":
      return { length: 1.7, least: 0, pulses: cough };
    case "sneeze":
      return {
        length: 2,
        least: SNEEZE_BURST / (1 - SNEEZE_BUILD),
        pulses: sneeze,
      };
    case "shiver":
      return { length: 2, least: 0, pulses: shiver };
    case "sob":
      return { length: 4, least: 0, pulses: sob };
    case "weep":
      return { length: 6, least: 0, pulses: weep };
    case "gasp":
      return { length: 1.5, least: GASP_RISE, pulses: gasp };
  }
}

/**
 * A train of laugh notes about 210 ms apart (Provine 1996, American Scientist
 * 84:38), each rising over 35 % of the interval, over a head held back. It
 * comes in over the first tenth and fades over the last third.
 */
function laugh({ length }: IShape): readonly IPulse[] {
  const held: readonly IKey[] = [
    [0, 0],
    [0.1 * length, 1],
    [0.67 * length, 1],
    [length, 0],
  ];
  const notes: number = Math.floor(length / NOTE);
  return [
    { angles: [["head", [-5, 0, 0]]], keys: held },
    {
      angles: [
        ["chest", [3, 0, 0]],
        ["spine", [1.5, 0, 0]],
        ["leftShoulder", [0, 3, 0]],
        ["rightShoulder", [0, 3, 0]],
      ],
      keys: [
        ...Array.from({ length: notes }, (_: unknown, note: number): IKey[] => {
          const peak: number = (note + 0.35) * NOTE;
          return [
            [note * NOTE, 0],
            [
              peak,
              Math.min(
                1,
                peak / (0.1 * length),
                (length - peak) / (0.33 * length),
              ),
            ],
          ];
        }).flat(),
        [notes * NOTE, 0],
      ],
    },
  ];
}

/**
 * A deep inhalation over the first two fifths, the shoulders raised, then an
 * exhalation that lets them fall below rest with the head, and a return.
 */
function sigh({ length }: IShape): readonly IPulse[] {
  return [
    {
      angles: [
        ["leftShoulder", [0, 6, 0]],
        ["rightShoulder", [0, 6, 0]],
      ],
      keys: [
        [0, 0],
        [0.4 * length, 1],
        [0.85 * length, -1 / 3],
        [length, 0],
      ],
    },
    {
      angles: [["chest", [-4, 0, 0]]],
      keys: [
        [0, 0],
        [0.4 * length, 1],
        [length, 0],
      ],
    },
    {
      angles: [["head", [4, 0, 0]]],
      keys: [
        [0.4 * length, 0],
        [0.85 * length, 1],
        [length, 0],
      ],
    },
  ];
}

/** A yawn peaks at two fifths of its length (Provine 1986, Ethology 72:109). */
function yawn({ length }: IShape): readonly IPulse[] {
  return [
    {
      angles: [
        ["jaw", [25, 0, 0]],
        ["head", [-15, 0, 0]],
        ["chest", [-5, 0, 0]],
      ],
      keys: [
        [0, 0],
        [0.4 * length, 1],
        [length, 0],
      ],
    },
  ];
}

/**
 * Three sharp trunk flexions half a second apart, the next two smaller by the
 * air each expels (53.2, 28.5 and 18.8 %, Harris and Lawson 1968).
 */
function cough({ length }: IShape): readonly IPulse[] {
  const keys: readonly IKey[] = COUGHS.flatMap(
    (size: number, i: number): IKey[] => [
      [0.1 + 0.5 * i, 0],
      [0.22 + 0.5 * i, size],
    ],
  );
  return [
    {
      angles: [
        ["chest", [10, 0, 0]],
        ["spine", [4, 0, 0]],
        ["head", [8, 0, 0]],
      ],
      keys: [
        ...keys.filter(([time]: IKey): boolean => time < length),
        [length, 0],
      ],
    },
  ];
}

/** An inhalation that throws the head back, and a burst that throws it down. */
function sneeze({ length }: IShape): readonly IPulse[] {
  const built: number = SNEEZE_BUILD * length;
  return [
    {
      angles: [
        ["head", [-10, 0, 0]],
        ["chest", [-3, 0, 0]],
      ],
      keys: [
        [0, 0],
        [built, 1],
        [built + 0.05 * length, 0],
      ],
    },
    {
      angles: [
        ["head", [25, 0, 0]],
        ["chest", [10, 0, 0]],
      ],
      keys: [
        [built, 0],
        [built + SNEEZE_BURST, 1],
        [length, 0],
      ],
    },
  ];
}

/**
 * Hunched shoulders that tremble at 4 Hz, a visible rate below the 12 Hz
 * Nyquist limit of a 24 Hz film; the muscle's own tremor is near 10 Hz.
 */
function shiver({ length }: IShape): readonly IPulse[] {
  const half: number = 1 / 8;
  const count: number = Math.floor((length - half) / half);
  const tremor: readonly IKey[] = [
    [0, 0],
    ...Array.from({ length: count }, (_: unknown, i: number): IKey => {
      const time: number = (i + 0.5) * half;
      return [
        time,
        (i % 2 === 0 ? 1 : -1) *
          Math.min(1, time / (0.15 * length), (length - time) / (0.15 * length)),
      ];
    }),
    [length, 0],
  ];
  return [
    {
      angles: [
        ["leftShoulder", [4, 8, 0]],
        ["rightShoulder", [4, 8, 0]],
        ["chest", [3, 0, 0]],
      ],
      keys: plateau(length, 0.15, 0.15),
    },
    {
      angles: [
        ["leftShoulder", [0, 1.5, 0]],
        ["rightShoulder", [0, -1.5, 0]],
      ],
      keys: tremor,
    },
  ];
}

/**
 * A forward-flexed trunk and head under a train of convulsive inspirations
 * (Gross, Fredrickson and Levenson 1994, Psychophysiology 31:460), closer
 * together as the amplitude grows.
 */
function sob({ length, amplitude, random }: IShape): readonly IPulse[] {
  const density: number = Math.min(Math.max(amplitude, 0.5), 2);
  return [
    {
      angles: [
        ["chest", [6, 0, 0]],
        ["spine", [4, 0, 0]],
        ["head", [10, 0, 0]],
      ],
      keys: plateau(length, 0.08, 0.2),
    },
    {
      angles: [
        ["chest", [-4, 0, 0]],
        ["leftShoulder", [0, 6, 0]],
        ["rightShoulder", [0, 6, 0]],
      ],
      keys: train(random, length, 0.5 / density, 0.1, 0.25),
    },
  ];
}

/** A lowered head over a slow heave, with an occasional sniff. */
function weep({ length, random }: IShape): readonly IPulse[] {
  const half: number = 1.25;
  const heaves: number = Math.floor(length / (2 * half));
  return [
    {
      angles: [
        ["head", [12, 0, 0]],
        ["chest", [4, 0, 0]],
      ],
      keys: plateau(length, 0.15, 0.2),
    },
    {
      angles: [
        ["leftShoulder", [0, 2, 0]],
        ["rightShoulder", [0, 2, 0]],
      ],
      keys: [
        ...Array.from({ length: heaves }, (_: unknown, i: number): IKey[] => [
          [2 * half * i, 0],
          [2 * half * i + half, 1],
        ]).flat(),
        [2 * half * heaves, 0],
      ],
    },
    {
      angles: [
        ["head", [-3, 0, 0]],
        ["leftShoulder", [0, 2, 0]],
        ["rightShoulder", [0, 2, 0]],
      ],
      keys: train(random, length, 3.5, 0.12, 0.3),
    },
  ];
}

/** One sudden inspiration, then an exhalation to the end. */
function gasp({ length }: IShape): readonly IPulse[] {
  return [
    {
      angles: [
        ["head", [-12, 0, 0]],
        ["chest", [-6, 0, 0]],
        ["leftShoulder", [0, 8, 0]],
        ["rightShoulder", [0, 8, 0]],
      ],
      keys: [
        [0, 0],
        [GASP_RISE, 1],
        [length, 0],
      ],
    },
  ];
}

/** A value held between a rise and a fall, shares of the length. */
function plateau(length: number, rise: number, fall: number): readonly IKey[] {
  return [
    [0, 0],
    [rise * length, 1],
    [(1 - fall) * length, 1],
    [length, 0],
  ];
}

/**
 * Pulses at irregular times: the first at a third of the interval, each next
 * after the interval scaled by a seeded draw in 1 ± 0.3. A pulse that starts
 * before the one before it has fallen rises from where that one stands.
 */
function train(
  random: IAutoMovieRandom,
  length: number,
  interval: number,
  rise: number,
  fall: number,
): readonly IKey[] {
  const starts: number[] = [];
  for (
    let start: number = interval / 3;
    start + rise < length;
    start += interval * (1 + 0.3 * (2 * random.float(starts.length - 1) - 1))
  )
    starts.push(start);
  return starts.flatMap((start: number, i: number): IKey[] => {
    const before: number = i === 0 ? -Infinity : starts[i - 1]! + rise + fall;
    const next: number = starts[i + 1] ?? length;
    const fallen: number = start + rise + fall;
    const keys: IKey[] = [
      [start + rise, 1],
      fallen < next ? [fallen, 0] : [next, 1 - (next - start - rise) / fall],
    ];
    return before < start ? [[start, 0], ...keys] : keys;
  });
}

/** A key: seconds into the display and the value there, at rest. */
type IKey = readonly [number, number];

/** A bone and its clinical angles at a pulse's value of 1, degrees. */
type IBoneAngles = readonly [
  AutoMovieHumanoidBone,
  readonly [number, number, number],
];

/** One value over a display and the angles it scales. */
interface IPulse {
  angles: readonly IBoneAngles[];
  keys: readonly IKey[];
}

/** What shapes a display: its length, its amplitude and its draws. */
interface IShape {
  length: number;
  amplitude: number;
  random: IAutoMovieRandom;
}

/** A display's lengths, seconds, and its pulses. */
interface IDisplayForm {
  length: number;
  least: number;
  pulses: (shape: IShape) => readonly IPulse[];
}

/** The interval between laugh notes, seconds (Provine 1996). */
const NOTE: number = 0.21;

/** Each cough's size relative to the first (Harris and Lawson 1968). */
const COUGHS: readonly number[] = [1, 28.5 / 53.2, 18.8 / 53.2];

/** The share of a sneeze its inhalation takes (provisional). */
const SNEEZE_BUILD: number = 0.7;

/** How long a sneeze's burst takes to rise, seconds (provisional). */
const SNEEZE_BURST: number = 0.1;

/** How long a gasp's inspiration takes to peak, seconds (provisional). */
const GASP_RISE: number = 0.25;
