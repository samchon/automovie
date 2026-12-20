/** Refuse a solved state whose domain id differs from the spray's owner. */
export function assertFluidSprayDomain(
  domain: string,
  stateDomain: string,
): void {
  if (stateDomain !== domain)
    throw new Error(
      `fluid domain "${domain}" cannot sample spray from a state of "${stateDomain}"`,
    );
}
