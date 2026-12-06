import type { IToolWork } from "./IToolWork";

/** The world grip point and rotation of a working tool. */
export type IToolGripPose = Pick<IToolWork, "grip" | "rotation">;
