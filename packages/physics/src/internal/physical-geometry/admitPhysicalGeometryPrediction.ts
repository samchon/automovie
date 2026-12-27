/** Refuse a prediction below 0 before evaluating contact geometry. */
export function admitPhysicalGeometryPrediction(prediction: number): void {
  if (prediction < 0)
    throw new Error("Invalid physical contact query time or prediction");
}
