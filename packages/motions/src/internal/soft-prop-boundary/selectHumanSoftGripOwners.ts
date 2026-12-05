import type { IHumanSoftGripAnchor } from "./IHumanSoftGripAnchor";

/** Keep each particle's latest active grip; the last declared grip wins equal start times. */
export function selectHumanSoftGripOwners(
  grips: readonly IHumanSoftGripAnchor[],
  t: number,
): IHumanSoftGripAnchor[] {
  const held: Map<number, IHumanSoftGripAnchor> = new Map();
  for (const grip of grips) {
    if (grip.start > t || t >= grip.end) continue;
    const previous: IHumanSoftGripAnchor | undefined = held.get(grip.particle);
    if (previous === undefined || grip.start >= previous.start)
      held.set(grip.particle, grip);
  }
  return grips.filter(
    (grip: IHumanSoftGripAnchor): boolean => held.get(grip.particle) === grip,
  );
}
