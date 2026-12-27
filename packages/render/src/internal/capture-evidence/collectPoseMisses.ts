import type { IAutoMoviePoseKeypointMiss } from "@automovie/interface";

/**
 * Extend each run at most once per encoded frame. Duplicate layers consume
 * matching runs in their original order, just as a scan of the sidecar would.
 */
export function collectPoseMisses(
  misses: IAutoMoviePoseKeypointMiss[],
): (
  node: string | null,
  frame: number,
  errors: readonly { readonly reason: string }[],
) => void {
  let last: number | undefined;
  let previous = new Map<string, IRuns>();
  let current = new Map<string, IRuns>();
  return (node, frame, errors): void => {
    if (last !== frame) {
      previous.clear();
      if (last === frame - 1) [previous, current] = [current, previous];
      else current.clear();
      last = frame;
    }
    const reason: string = errors.map((error): string => error.reason).join(
      " ",
    );
    const key: string = JSON.stringify([node, reason]);
    const group = previous.get(key);
    let run = group?.runs[group.next++];
    if (run) run.last = frame;
    else {
      run = { node, first: frame, last: frame, reason };
      misses.push(run);
    }
    let next = current.get(key);
    if (!next) current.set(key, next = { next: 0, runs: [] });
    next.runs.push(run);
  };
}

interface IRuns {
  next: number;
  readonly runs: IAutoMoviePoseKeypointMiss[];
}
