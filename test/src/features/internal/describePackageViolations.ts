import type { IPackageSourceViolation } from "./IPackageSourceViolation";

/**
 * Each violation as `<line> <detail>`, in line order and, on one line, in the
 * order found: the form a structural case compares for a hand-written source.
 *
 * @param violations The violations of one source.
 */
export function describePackageViolations(
  violations: IPackageSourceViolation[],
): string[] {
  return violations
    .map(
      (violation: IPackageSourceViolation): [number, string] => [
        violation.file.source.getLineAndCharacterOfPosition(
          violation.node.getStart(violation.file.source),
        ).line + 1,
        violation.detail,
      ],
    )
    .sort((a: [number, string], b: [number, string]): number => a[0] - b[0])
    .map((entry: [number, string]): string => `${entry[0]} ${entry[1]}`);
}
