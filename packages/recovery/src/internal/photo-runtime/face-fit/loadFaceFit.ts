import { photoCoefficientReader } from "../photo-fit/photoCoefficientReader";
import { shareCoefficients } from "../photo-fit/shareCoefficients";
import { decodeFaceFit, type IFaceModel } from "./faceModel";

/** Read and validate the face projection model on first use. */
export const loadFaceFit = photoCoefficientReader<IFaceModel>(
  "face-v1.json.gz",
  (read: () => Promise<ArrayBuffer>) => shareCoefficients(
    async (): Promise<IFaceModel> => decodeFaceFit(await read(), "preview"),
  ),
);
