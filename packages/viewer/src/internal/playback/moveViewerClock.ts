import type { IViewerClock } from "./IViewerClock";

/**
 * Put a clock's cursor on an exact second. The next grid sample starts from
 * it.
 *
 * @param clock Clock to move.
 * @param second The second.
 * @param moved Whether this counts as a discontinuity.
 */
export function moveViewerClock(
  clock: IViewerClock,
  second: number,
  moved: boolean,
): void {
  const { placed: _placed, ...kept }: IViewerClock["transport"] =
    clock.transport;
  clock.transport = { ...kept, second };
  if (moved) ++clock.jump;
}
