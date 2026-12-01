/*
 * A path freedom reaching a planner: the command that writes a goal resolves
 * every path, each second, into a cylinder with a slide
 * (`motionHumanContactFreedom`) before any goal is planned, so this is an
 * invariant broken upstream, never an authored case.
 */
export function humanContactFreedomUnresolved(): Error {
  return new Error(
    "An unresolved path freedom reached the planner; resolve it into a cylinder at each second with motionHumanContactFreedom when the goal is written",
  );
}
