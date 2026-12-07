import { prepareBlendHumanJointBetween } from "../../joint-interpolation/prepareBlendHumanJointBetween";

/**
 * One interval's native joint blend, in clinical degrees.
 */
export type JointRead = ReturnType<ReturnType<typeof prepareBlendHumanJointBetween>>;
