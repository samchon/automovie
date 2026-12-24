import type {
  IAutoMovieStaging,
  IAutoMovieStagingBody,
  IAutoMovieStagingStatement,
  IAutoMovieVector3,
} from "@automovie/interface";

import { sdkFrames } from "./sdkFrames";

/**
 * Let the roots of bodies go along the world's `+Z` at one unchanging speed, from where the
 * staging places them and from its moment `start` on.
 *
 * Each has its speed already at the first moment, so nothing has to set it going. The way of the
 * body `<id>` is the statement `<id> goes`.
 */
export function sdkCruise(
  staging: IAutoMovieStaging,
  goes: readonly sdkCruise.IGoes[],
): IAutoMovieStaging {
  const speeds: ReadonlyMap<string, sdkCruise.IGoes> = new Map(
    goes.map((one) => [one.body, one]),
  );
  return {
    ...staging,
    bodies: staging.bodies.map((body): IAutoMovieStagingBody => {
      const { start } = body;
      const going: sdkCruise.IGoes | undefined = speeds.get(body.id);
      return going === undefined || start === undefined
        ? body
        : {
            ...body,
            start: {
              ...start,
              velocity: { linear: { x: 0, y: 0, z: going.speed } },
            },
          };
    }),
    statements: [
      ...staging.statements,
      ...goes.map((one) => straight(staging, one)),
    ],
  };
}
/** What a way at an even speed is told. */
export declare namespace sdkCruise {
  /** A body that goes. */
  export interface IGoes {
    /** Id of the body. */
    readonly body: string;

    /** Metres per second. */
    readonly speed: number;

    /** How long it goes. */
    readonly seconds: number;
  }
}

function straight(
  { location, bodies }: IAutoMovieStaging,
  { body, speed, seconds }: sdkCruise.IGoes,
): IAutoMovieStagingStatement {
  const place = bodies.find(({ id }) => id === body)?.start?.place;
  if (place === undefined) throw new Error(`The staging places no ${body}.`);
  const [start, end] = [
    sdkFrames.moment("start"),
    sdkFrames.moment("start", seconds),
  ];
  const velocity: IAutoMovieVector3 = { x: 0, y: 0, z: speed };
  const { position, rotation } = place;
  return {
    type: "path",
    id: `${body} goes`,
    location,
    during: { type: "interval", from: start, to: end },
    pace: { type: "keyed" },
    course: {
      type: "points",
      frame: sdkFrames.on(body),
      in: { type: "world" },
      attitude: { type: "keyed", keys: [{ at: start, rotation }] },
      points: [
        { place: position, at: start, velocity },
        {
          place: { ...position, z: position.z + speed * seconds },
          at: end,
          velocity,
        },
      ],
    },
  };
}
