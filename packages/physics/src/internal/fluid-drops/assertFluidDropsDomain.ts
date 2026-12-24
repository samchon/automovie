/** Refuse a solved state whose domain id differs from the domain whose drops are sampled. */
export function assertFluidDropsDomain(
  domain: string,
  stateDomain: string,
): void {
  if (stateDomain !== domain)
    throw new Error(
      `fluid domain "${domain}" cannot sample drops from a state of "${stateDomain}"`,
    );
}
