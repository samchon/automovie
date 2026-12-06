import type { IFlightWindow } from "./IFlightWindow";

export function sameWindow(
  a: IFlightWindow | undefined,
  b: IFlightWindow,
): a is IFlightWindow {
  return (
    a !== undefined &&
    a.start === b.start &&
    a.end === b.end &&
    a.through === b.through
  );
}
