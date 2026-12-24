import type {
  IAutoMovieRecoveryPhotoSubject,
  IAutoMovieRecoveryPhotoView,
} from "@automovie/interface";

/** The rotation of a view, or null for a name the subject does not declare. */
export function findPhotoRotation(
  type: IAutoMovieRecoveryPhotoView["type"],
  subject: Pick<IAutoMovieRecoveryPhotoSubject, "views">,
): readonly number[] | null {
  if (typeof type !== "string") return type;
  return Object.hasOwn(subject.views, type) ? subject.views[type]! : null;
}
