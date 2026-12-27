import type { IPlayedActs } from "./IPlayedActs";

/** Compare actual support positions on both sides of each declared reaction beat. */
export function reactionDetails(played: Required<IPlayedActs>): string {
  const body = played.motion.bodies.find(({ id }) => id === "a")!;
  const names = new Set([
    ...body.rig.links.map(({ id }) => id),
    ...body.rig.rig.sites?.filter(({ on }) => on.type !== "loose").map(({ id }) => id) ?? [],
  ]);
  const parts = ["leftHeel", "leftToePads", "leftKnee", "leftPalm", "seat", "lowerBack", "upperBack",
    "sternum", "chest", "leftSole", "rightSole", "rightHeel", "rightToePads", "rightKnee", "rightPalm",
    "leftCheek", "rightCheek"].filter((name) => names.has(name));
  const beats = new Set(["still", "given", "leaves", "tipped", "lifts0", "caught0", "lifts1",
    "caught1", "stands", "seated", "rolls", "supine", "kneels", "braced", "prone", "end"]);
  const times = new Map<number, string[]>();
  for (const { statement: { path }, second } of played.motion.instants) {
    if (second === null || !beats.has(path.at(-1)!)) continue;
    const paths = times.get(second) ?? [];
    paths.push(path.join("/"));
    times.set(second, paths);
  }
  const misses = played.report.limits.flatMap(({ answer }) =>
    answer.outcome.type !== "met" && answer.worst !== null ? [answer.worst] : []);
  const first = misses.length ? Math.min(...misses) : null;
  if (first !== null && !times.has(first)) times.set(first, []);
  return JSON.stringify({
    first,
    beats: Array.from(times, ([second, paths]) => ({
      second, paths,
      sides: (["left", "right"] as const).map((side) => {
        const pose = played.pose("a", second, side);
        return { side, hips: pose(null).position, points: Object.fromEntries(parts.map((name) => [name, pose(name).position])) };
      }),
    })),
  });
}
