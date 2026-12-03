import type {
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const CONTACT: IAutoMovieVector3 = { x: -0.24, y: 1.02, z: 0.34 };
const REST: IAutoMovieMotionHumanPosture = {
  root: ZERO,
  yaw: 0,
  pitch: 0,
  roll: 0,
  limbs: {},
  joints: {
    leftUpperArm: [35, 22, 0],
    leftLowerArm: [75, 0, 0],
    rightUpperArm: [35, 22, 0],
    rightLowerArm: [75, 0, 0],
  },
};

interface IInstrumentVoiceTimingFixture {
  zero: IAutoMovieVector3;
  contact: IAutoMovieVector3;
  rest: IAutoMovieMotionHumanPosture;
}

/** Shared contact height and resting arms for the stock voice timing cases. */
export const instrumentVoiceTimingFixture: IInstrumentVoiceTimingFixture = {
  zero: ZERO,
  contact: CONTACT,
  rest: REST,
};
