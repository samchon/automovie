import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieFrameReference,
  IAutoMovieHumanInput,
  IAutoMovieModelDeclaration,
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

type Passage = "transfer" | "withdraw" | "receiver-unavailable";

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

  /** A carton with a round bar on each side, as the sites `leftGrip` and `rightGrip`. */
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
        from: on(propId, `${bar}Grip`),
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
        ...people.map((id) => sdkStand(id, null)),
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

/** The staging of the counter transfer, and who holds the carton in it. */
export const ordinaryPropExchange = {
  counterMark,
  heading: HEADING,
  holdsOf,
  initialHold,
  lift,
  prepareExchange,
  resultHold,
};
