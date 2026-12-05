import type { IAutoMovieMotionHumanPosture } from "@automovie/interface";

/*
 * The pelvis's and the trunk's trajectory in getting onto a high seat
 * (`HumanMountOn`): the seat socket travels up from 10 % of the climb, passes
 * `HumanMount.HOP` above the seat and sets down on it at 80 %, the contact; it
 * crosses to a seat sat on with the legs ahead over the first 70 %, and to one
 * sat astride from 30 % to the contact. The trunk leans forward
 * `HumanMount.LEAN` degrees at 40 % and settles to the seated pitch from 60 %,
 * the seated joints coming in with it, and the hanging arms open out while the
 * legs climb.
 */
/**
 * Where the pelvis is at an instant of getting on: the root, the heading, the
 * pelvis pitch and the set joints.
 */
export type IHumanMountOnFrameFrame = Pick<IAutoMovieMotionHumanPosture, Frame2>;

/**
 * The alternatives of `Frame2`'s site.
 */
type Frame2 = "root" | "yaw" | "pitch" | "roll" | "joints";
