import { humanFitVariablesResolution } from "../../../posture/internal/humanFitVariablesResolution";

/*
 * Positional tolerance for PolygonMan's mounted surface fit, metres.
 */
export const PREPARE_COUPLED_MOUNT_PRECISION: number = humanFitVariablesResolution({
  kind: "place",
  axis: "y",
});
