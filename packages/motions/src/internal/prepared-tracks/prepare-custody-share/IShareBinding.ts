import type {
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

export interface IShareBinding {
  wrist: IAutoMovieRigidTransform;
  contact: IAutoMovieVector3;
  fingers: NonNullable<IAutoMovieMotionHumanPreparedPart["holds"][number]["fingers"]>;
}
