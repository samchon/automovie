/**
 * A stated speed bound, admitted. A negative bound would certify a negative
 * clearance time; an unbounded one certifies none, as IEEE division by it
 * gives.
 */
export function certifiedContactImpactScan(
  value: number | undefined,
  owner: string,
): number | undefined {
  if (value !== undefined && value < 0)
    throw new RangeError(`Contact ${owner} states a negative speed bound`);
  return value;
}
