import type { IObservePlacedCameraFailure } from "./IObservePlacedCameraFailure";

/**
 * A stable diagnostic text for each confirmed framing exclusion.
 */
export const FRAMING_FAILURES: Readonly<
  Record<"outside" | "before-near" | "past-far", IObservePlacedCameraFailure>
> = {
  outside: {
    code: "camera-subject-outside-frame",
    description: "is wholly outside the delivery frame",
  },
  "before-near": {
    code: "camera-subject-before-near",
    description: "is wholly before the delivery near plane",
  },
  "past-far": {
    code: "camera-subject-past-far",
    description: "is wholly beyond the delivery far plane",
  },
};
