/** Refuse negative or non-finite prediction before evaluating contact geometry. */
export function admitPhysicalGeometryPrediction(prediction: number): void {
  if (!Number.isFinite(prediction) || prediction < 0)
    throw new Error("Invalid physical contact query time or prediction");
}
