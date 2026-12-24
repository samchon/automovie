import type { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerLocation,
  IAutoMovieFrameReference,
  IAutoMovieHumanInput,
  IAutoMovieModelDeclaration,
  IAutoMovieProductionCheck,
  IAutoMovieQuaternion,
  IAutoMovieStagingGroup,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHandling } from "@automovie/motions";

import { sdkFrames } from "../../fixtures/e2e-template-sdk/internal/sdkFrames";
import { sdkGrasp } from "../../fixtures/e2e-template-sdk/internal/sdkGrasp";
import { sdkPlay } from "../../fixtures/e2e-template-sdk/internal/sdkPlay";
import { sdkStage } from "../../fixtures/e2e-template-sdk/internal/sdkStage";
import { sdkStand } from "../../fixtures/e2e-template-sdk/internal/sdkStand";

const subject = "ordinary-prop-exchange";
const fps = 30;
const duration = 8;

/** Metres from the floor to the top of the counter, and where the middle of the carton stands on it. */
const COUNTER = 0.86;
const FIRST = { x: 0.2, z: 0.64 } as const;
const MARK = { x: 0.26, z: 0.72 } as const;
const counterMark: IAutoMovieVector3 = { ...MARK, y: COUNTER };

/** The middle of the counter and half of its top, metres. */
const TOP = { x: 0.25, z: 0.69 } as const;
const HALF = { x: 0.4, y: 0.03, z: 0.27 } as const;

/** The carton's `left` bar looks at the giver and its `right` one at the receiver. */
const HEADING = 90;

const propId = "carton";
const giverId = "giver";
const receiverId = "receiver";
const initialHold = 0.8;
const resultHold = 0.6;
const lift = 0.1;
const source = "src/composition/films/ordinary-prop-exchange-case.ts";

type Passage = "transfer" | "withdraw" | "receiver-unavailable";

const location: IAutoMovieCompilerLocation = {
  file: source,
  line: 1,
  column: 1,
};
const { on, beside, facing, moment, near, stood, UNSTATED } = sdkFrames;

/**
 * A palm that looks down on a bar with its fingers across it, in the axes of the bar's site:
 * `+X` runs along the bar and `+Y` points away from the carton. The one reaches over the bar
 * toward the carton, as the giver and the receiver both do from their own side.
 */
const OVERHAND: Readonly<Record<"left" | "right", IAutoMovieQuaternion>> = {
  left: { x: 0, y: Math.SQRT1_2, z: -Math.SQRT1_2, w: 0 },
  right: { x: Math.SQRT1_2, y: 0, z: 0, w: Math.SQRT1_2 },
};

interface IExchange {
  readonly compiler: AutoMovieCompiler;
  readonly body: IAutoMovieHumanInput;

  /** A carton with a round bar on each side, as the sites `left` and `right`. */
  readonly carton: IAutoMovieModelDeclaration;

  /** Metres from the middle line of a bar to its surface, where the palm lies. */
  readonly radius: number;
  readonly passage?: Passage;

  /** Whether the receiver goes on holding the carton. */
  readonly widen?: boolean;
}

/** A place of the carton on the counter, in the counter's axes. */
function onCounter(
  { x, z }: { readonly x: number; readonly z: number },
  y: number = 0,
): IAutoMovieFrameReference {
  return beside(on("counter", "top"), {
    x: x - TOP.x,
    y,
    z: z - TOP.z,
    turn: HEADING,
  });
}

/** The left hand takes a bar of the carton from above and lifts it. */
function takes(person: string, bar: "left" | "right", radius: number): Pick<
  AutoMovieMotionHandling.IPickUp, "grip" | "arrives" | "loads" | "closes" | "stance"
> {
  return {
    grip: {
      a: beside(on(person, "leftPalm"), { y: radius }),
      b: {
        type: "offset",
        from: on(propId, bar),
        by: { position: { x: 0, y: 0, z: 0 }, rotation: OVERHAND[bar] },
      },
      hold: near(10),
    },
    arrives: 0.7,
    loads: 0.15,
    closes: grasp(person),
    stance: UNSTATED,
  };
}

function grasp(person: string): ReturnType<typeof sdkGrasp> {
  return sdkGrasp({
    person,
    side: "left",
    on: propId,
    digits: ["Thumb", "Index", "Middle", "Ring", "Little"],
    open: "cupped",
  });
}

/** The receiver begins at the actual end of the giver's set-down. */
function prepareExchange(input: IExchange): sdkPlay.IPlayed {
  const { compiler, body, carton, radius, passage = "transfer", widen = true } = input;
  const setsDown: boolean = passage !== "withdraw";
  const transfers: boolean = passage === "transfer";
  const palm: IAutoMovieFrameReference = on(giverId, "leftPalm");
  const picks: IAutoMovieStagingGroup = AutoMovieMotionHandling.pickUp({
    ...takes(giverId, "left", radius),
    id: "picks",
    location,
    from: moment("start", 0.3),
    support: { a: onCounter(FIRST), b: facing(on(propId)), clear: 0.03 },
    holds: setsDown ? moment("sets/leaves") : null,
    carry: {
      end: on(propId),
      target: onCounter(FIRST, lift),
      arrives: 0.6,
      hold: near(10),
      stance: UNSTATED,
    },
    stays: setsDown ? moment("sets/begin") : null,
  });
  const sets: IAutoMovieStagingGroup = AutoMovieMotionHandling.putDown({
    id: "sets",
    location,
    from: moment("picks/end", initialHold),
    grip: null,
    arrives: 0.9,
    releases: 0.2,
    place: { a: onCounter(MARK), b: facing(on(propId)), clear: 0.03 },
    opens: { bends: grasp(giverId).opens, arrives: 0.2 },
    returns: {
      end: palm,
      target: stood(palm, moment("start")),
      arrives: 0.6,
      stance: UNSTATED,
    },
    stays: transfers ? moment("takes/begin") : null,
    stance: UNSTATED,
  });
  const take: IAutoMovieStagingGroup = AutoMovieMotionHandling.pickUp({
    ...takes(receiverId, "right", radius),
    id: "takes",
    location,
    from: moment("sets/end"),
    support: { a: onCounter(MARK), b: facing(on(propId)), clear: 0.03 },
    holds: null,
    stays: null,
    carry: {
      end: on(propId),
      target: onCounter(MARK, lift),
      arrives: 0.5,
      hold: STILL,
      stance: UNSTATED,
    },
  });
  const people: readonly string[] = passage === "receiver-unavailable"
    ? [giverId]
    : [giverId, receiverId];
  return sdkPlay(
    `${subject} ${passage}`,
    compiler,
    sdkStage(compiler, {
      id: subject,
      location,
      end: transfers
        ? moment("takes/end", widen ? resultHold : 0)
        : setsDown
          ? moment("sets/end")
          : moment("picks/end", initialHold),
      people: people.map((id) => ({
        id,
        human: body,
        at: id === giverId ? { x: 0, z: 0 } : { x: 0.46, z: 1.4, facing: 180 },
      })),
      blocks: [
        {
          id: "counter",
          half: HALF,
          top: {
            position: { ...TOP, y: COUNTER },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
      ],
      things: [
        {
          id: propId,
          model: carton,
          at: { ...FIRST, y: COUNTER, facing: HEADING },
        },
      ],
      statements: [
        ...people.map((id) => sdkStand(id, location, null)),
        picks,
        ...(setsDown ? [sets] : []),
        ...(transfers ? [take] : []),
      ],
    }),
  );
}

/** No turn against the axes of the place. */
const NONE = { type: "held", value: 0 } as const;
const STILL = { turnX: NONE, turnY: NONE, turnZ: NONE } as const;

interface IWitness {
  /** Seconds. */
  readonly placed: number;
  readonly released: number;
  readonly closed: number;
  readonly lifted: number;
  readonly join: number;
  readonly liftMetres: number;
}

/** Seconds from which to which one person holds the carton, in the order of the people. */
interface IHold {
  readonly person: string;
  readonly start: number;
  readonly end: number;
}

/** Read who holds the carton from the relations that the motion holds between them. */
function holdsOf({ motion }: sdkPlay.IPlayed): readonly IHold[] {
  const numberOf = (body: string): number => motion.bodies.findIndex(
    ({ id }) => id === body,
  );
  const carton: number = numberOf(propId);
  return [giverId, receiverId].flatMap((person): readonly IHold[] => {
    const holder: number = numberOf(person);
    const held = motion.relations.filter(({ a, b }) => a.type === "fixed" && b.type === "fixed" &&
      ((a.body === holder && b.body === carton) || (a.body === carton && b.body === holder)));
    return holder < 0 || held.length === 0 ? [] : [{
      person,
      start: Math.min(...held.map(({ interval }) => interval.start)),
      end: Math.max(...held.map(({ interval }) => interval.end)),
    }];
  });
}

/**
 * Read the played set-down and pickup of this carton.
 *
 * @todo Waits for an audit of a staged motion that follows each prop from carrier to
 *   carrier, for any hand and any body: held, at rest or in flight at every
 *   instant, without a jump, and in the order placed, released, closed and lifted.
 *   Then only the height of the lift stays here.
 */
function transferWitness(played: sdkPlay.IPlayed): IWitness {
  const { motion } = played;
  if (!motion.bodies.some(({ id }) => id === receiverId))
    missing("receiver participant");
  const acts: ReadonlySet<string> = new Set(
    motion.instants.map(({ statement }) => statement.path[0]!),
  );
  if (!acts.has("sets") || !acts.has("takes"))
    missing("set-down or take occurrence");
  const placed: number = played.second("sets/contact");
  const released: number = played.second("sets/leaves");
  const closed: number = played.second("takes/contact");
  const lifted: number = played.second("takes/lifts");
  const join: number = played.second("takes/end");
  if (
    !(placed < released &&
    released < closed &&
    closed < lifted &&
    lifted < join &&
    join < duration)
  )
    missing("played release, receiving grip and lift in order");
  if (
    !holdsOf(played).some(({ person, start, end }) => person === receiverId && start <= lifted && end >= join)
  )
    missing("played hold of the receiver");

  const resting: IAutoMovieVector3 = played.place(
    propId,
    null,
    (released + closed) / 2,
  ).position;
  const miss: number = AutoMovieGeometryVector3.distance(resting, counterMark);
  if (miss > AutoMovieGeometryFilmToleranceOperations.FILM_SITE)
    throw new Error(`The carton stands ${miss} m from the counter mark.`);
  return {
    placed,
    released,
    closed,
    lifted,
    join,
    liftMetres: played.place(propId, null, join).position.y - resting.y,
  };
}

function missing(witness: string): never {
  throw new Error(`Missing ${subject} witness: ${witness}.`);
}

/** Measure the lift and match the exercise cut to one review attempt. */
function exchangeChecks(
  prepare: () => sdkPlay.IPlayed,
  inputs: readonly string[],
  reviewDirectory: string = "docs/acceptance/ordinary-prop-exchange/playback-001",
): IAutoMovieProductionCheck {
  return {
    id: subject,
    checks: [
      {
        kind: "measure",
        id: "receiver-lift",
        title: "The receiver lifts the carton after the giver sets it down",
        scope: "Film seconds [0, 8), giver and receiver left hands, carton at the counter mark",
        source,
        inputs,
        unit: "m",
        minimum: 0.09,
        measure: () => transferWitness(prepare()).liftMetres,
      },
      {
        kind: "review",
        id: "delivery-playback",
        title: "The independent viewer sees the set-down, pause and pickup",
        scope: "Complete delivery camera cut at 1x, frames [0, 240)",
        file: "media/automovie/ordinary-prop-exchange/videos/film.mp4",
        observation: `${reviewDirectory}/review.json`,
        subject,
        viewed: "playback",
        frames: { fromFrame: 0, endFrame: duration * fps },
      },
    ],
    required: {
      passage: ["receiver-lift"],
      delivery: ["receiver-lift", "delivery-playback"],
    },
  };
}

/** Shared staging and measurements for the counter transfer scenarios. */
export const ordinaryPropExchange = {
  counterMark,
  exchangeChecks,
  heading: HEADING,
  holdsOf,
  initialHold,
  lift,
  prepareExchange,
  resultHold,
  transferWitness,
};
