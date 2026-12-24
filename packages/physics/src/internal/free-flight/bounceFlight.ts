import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type { IAutoMovieStagingResult, IAutoMovieVector3 } from "@automovie/interface";

import { AutoMoviePhysicsImpact } from "../../services/AutoMoviePhysicsImpact";
import { FRAME } from "../influence/FRAME";
import { readMoveFrame } from "../influence/readMoveFrame";
import { writeAttitude } from "../influence/writeAttitude";
import type { IFlightCase } from "./IFlightCase";
import type { IFlightTouch } from "./IFlightTouch";
import { turnInertia } from "./turnInertia";
import { writeRoot } from "./writeRoot";

/**
 * Find how the body goes on after it met solids that nothing here can move.
 *
 * @param state Before, about the centre of mass.
 * @param touches Everything that it touches at this second.
 * @param stick Whether every movement against the first of them ends.
 * @returns The state afterwards and the push of each touch, newton seconds.
 */
export function bounceFlight(
  { body, solids }: IFlightCase,
  state: Float64Array,
  touches: readonly IFlightTouch[],
  stick: boolean,
): IAutoMovieStagingResult<{ readonly state: Float64Array; readonly impulses: readonly IAutoMovieVector3[] }> {
  const [{ second }] = touches;
  const vector = (from: ArrayLike<number>, at: number, share: number = 1): IAutoMovieVector3 =>
    ({ x: share * from[at], y: share * from[at + 1], z: share * from[at + 2] });
  const degrees: number = Math3.degrees(1);
  const root: Float64Array = writeRoot(body, second, state, 1);
  const shape: Float64Array = new Float64Array(15);
  const turn: Float64Array = new Float64Array(9);
  body.read(second, shape);
  writeAttitude(state[3], state[4], state[5], state[6], turn, 0);
  const frames: readonly Float64Array[] = touches.map(({ solid }) => {
    const out: Float64Array = new Float64Array(FRAME);
    readMoveFrame(solids[solid], second, out, 0);
    return out;
  });
  const flyer: AutoMoviePhysicsImpact.ISide = { body: 0, link: 0, answers: true };
  const point: IAutoMovieVector3 = vector(touches[0].point, 0);
  const rows: Float64Array = Float64Array.from({ length: 36 }, (_, k) => (k % 7 === 0 ? 1 : 0));
  const met = AutoMoviePhysicsImpact.resolve({
    bodies: [{
      body: 0, root: "answers", freedoms: [],
      links: [{
        origin: vector(root, 0), centre: vector(state, 0), mass: body.mass, inertia: turnInertia(shape, 6, turn),
        linear: vector(root, 7), angular: vector(root, 10, degrees),
      }],
    }, ...frames.map((frame, index): AutoMoviePhysicsImpact.IBody => ({
      body: index + 1, root: "keeps", freedoms: [],
      links: [{
        origin: vector(frame, 0), centre: vector(frame, 0), mass: null, inertia: new Float64Array(6),
        linear: vector(frame, 12), angular: vector(frame, 15, degrees),
      }],
    }))],
    touches: stick ? [] : touches.map(({ solid, point: at, normal }, index) => {
      const { response } = solids[solid];
      return {
        statement: -1, a: { body: index + 1, link: 0, answers: false }, b: flyer, point: vector(at, 0), normal: vector(normal, 0),
        response: response === "sticks" ? null : response,
      };
    }),
    joins: stick ? [{ statement: -1, a: { body: 1, link: 0, answers: false }, b: flyer, point, rows, speeds: new Float64Array(6) }] : [],
    pushes: [], wanted: null,
  });
  if (!met.success) return { ...met, value: null };
  const [{ linear, angular }] = met.value.bodies;
  const after: Float64Array = root.slice();
  after.set([linear.x, linear.y, linear.z, angular.x / degrees, angular.y / degrees, angular.z / degrees], 7);
  return {
    success: true,
    value: {
      state: writeRoot(body, second, after, -1),
      impulses: stick ? met.value.joins.map((row) => vector(row, 3)) : met.value.touches.map(({ impulse }) => impulse),
    },
  };
}
