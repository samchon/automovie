/**
 * Admit nonnegative safe subject/budget integers and refuse a slot at or beyond
 * its declared live-subject ceiling.
 */
export function assertSoftWearableAdmission(
  subjectIndex: number,
  maxSubjects: number,
): void {
  if (maxSubjects < 0)
    throw new Error(
      "wearable soft max subjects must be a non-negative integer",
    );
  if (subjectIndex < 0)
    throw new Error(
      "wearable soft subject index must be a non-negative integer",
    );
  if (subjectIndex >= maxSubjects)
    throw new Error(
      `wearable soft subject index ${subjectIndex} exceeds the declared ${maxSubjects}-subject budget`,
    );
}
