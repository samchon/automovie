/** Refuse a solved state whose domain id differs from the surface's owner. */
export function assertFluidSurfaceDomain(
  domain: string,
  stateDomain: string,
): void {
  if (stateDomain !== domain)
    throw new Error(
      `fluid domain "${domain}" cannot draw a surface from a state of "${stateDomain}"`,
    );
}
