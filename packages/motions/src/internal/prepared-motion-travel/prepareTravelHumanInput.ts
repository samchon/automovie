import type { IHumanInputSpeed } from "../action-preparation/IHumanInputSpeed";
import type { IHumanTravel } from "./IHumanTravel";

/**
 * How far a live input can move over a span, by the speed its caller knows.
 */
export function prepareTravelHumanInput(
  speeds: readonly IHumanInputSpeed[],
  input: string | undefined,
): (start: number, end: number) => IHumanTravel {
  const speed: IHumanInputSpeed | undefined = speeds.find(
    (own: IHumanInputSpeed): boolean => own.input === input,
  );
  const place: number = speed?.place ?? 0;
  const turn: number = speed?.turn ?? 0;
  return (start: number, end: number): IHumanTravel => {
    const span: number = end - start;
    return { place: place * span, turn: turn * span };
  };
}
