/** Select call-site counters only for a counted bundle, leaving timing and profiling untouched. */
export async function markWorkload(
  name: string,
  counts: readonly string[] | undefined,
  castCounts: boolean,
) {
  if (counts === undefined) return undefined;
  if (name === "walk-audit")
    return (await import("./markWalk.ts")).markWalk();
  if (name === "sessions")
    return (await import("./markSessions.ts")).markSessions();
  if (name === "formations")
    return (await import("./markFormations.ts")).markFormations();
  if (name === "first-touch")
    return (await import("./markTouch.ts")).markTouch();
  if (name === "reach")return (await import("./markReach.ts")).markReach();
  if (castCounts && name === "cast")
    return (await import("./markCast.ts")).markCast();
  if (name === "garment-fit")
    return (await import("./markGarment.ts")).markGarment();
  return undefined;
}
