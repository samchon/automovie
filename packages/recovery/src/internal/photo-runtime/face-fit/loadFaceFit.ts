import { photoCoefficientReader } from "../photo-fit/photoCoefficientReader";
import { shareCoefficients } from "../photo-fit/shareCoefficients";
import { decodeFaceFit, type IFaceModel } from "./faceModel";
import { FACE_FIT_FILE } from "./FACE_FIT_FILE";
import { FACE_FIT_PIN } from "./FACE_FIT_PIN";

/** Read and validate the face projection model on first use. */
export const loadFaceFit = photoCoefficientReader<IFaceModel>(
  FACE_FIT_FILE,
  (read: () => Promise<ArrayBuffer>) => shareCoefficients(
    async (): Promise<IFaceModel> => decodeFaceFit(await read(), "preview"),
  ),
  FACE_FIT_PIN,
);
