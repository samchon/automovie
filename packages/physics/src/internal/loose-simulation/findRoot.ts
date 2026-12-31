import type { ILooseCase } from "./ILooseCase";

/**
 * Index joints by child and compress shared paths. A branch carried by a led
 * link stops belonging to it at the first release anywhere on its path.
 */
export function findRoot({ joints }: Pick<ILooseCase, "joints">) {
  const byChild: ILooseCase["joints"][number][] = [];
  for (const joint of joints) byChild[joint.child] = joint;
  const roots: number[] = [];
  const releases: number[] = [];
  function resolve(rigid: number): void {
    if (roots[rigid] !== undefined) return;
    const path: number[] = [];
    let at = rigid;
    while (at >= 0 && roots[at] === undefined && byChild[at]) {
      path.push(at);
      at = byChild[at].parent;
    }
    let root = roots[at] ?? at;
    let release = releases[at] ?? (at < 0 ? Infinity : -Infinity);
    if (at >= 0) {
      roots[at] = root;
      releases[at] = release;
    }
    for (let k = path.length - 1; k >= 0; --k) {
      const child = path[k];
      const { off } = byChild[child];
      if (off) {
        root = child;
        release = Math.min(release, off.second);
      }
      roots[child] = root;
      releases[child] = release;
    }
  }
  return {
    byChild,
    root: (rigid: number): number => {
      resolve(rigid);
      return roots[rigid];
    },
    led: (rigid: number, second: number): boolean => {
      resolve(rigid);
      return second < releases[rigid];
    },
  };
}
