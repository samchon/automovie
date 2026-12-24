import { multiplyTurns } from "./multiplyTurns";
import { turnBetween } from "./turnBetween";
import { turnVectorBy } from "./turnVectorBy";

/**
 * Turn an attitude on by the least turn that brings a direction of the rest shape in line.
 *
 * @param turn The attitude, a unit quaternion.
 * @param rest The unit direction at rest.
 * @param now The unit direction in the world that it has to have.
 */
export function alignTurn(
  turn: readonly number[],
  rest: readonly number[],
  now: readonly number[],
): readonly number[] {
  const out: readonly number[] = multiplyTurns(
    turnBetween(turnVectorBy(turn, rest), now),
    turn,
  );
  const size: number = Math.sqrt(
    out.reduce((sum, value) => sum + value * value, 0),
  );
  return out.map((value) => value / size);
}
