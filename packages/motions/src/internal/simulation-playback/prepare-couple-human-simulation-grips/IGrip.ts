import type { IGrip as IBindHumanSimulationGripsGrip } from "../bind-human-simulation-grips/IGrip";

/**
 * A grip's two performers and its steps.
 */
export type IGrip = Pick<
  IBindHumanSimulationGripsGrip,
  "gripper" | "gripped" | "start" | "end"
>;
