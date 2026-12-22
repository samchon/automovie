/** Clamp prelaunch reads to launch time; callers assume finite typed inputs. */
export function flightProjectileDragFlightTime(t: number): number {
  return Math.max(0, t);
}
