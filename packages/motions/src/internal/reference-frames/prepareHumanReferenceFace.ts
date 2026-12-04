import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IHumanMaterialContactFace } from "../../posture/internal/IHumanMaterialContactFace";
import type { IHumanPreparedMaterialContactSite } from "../../posture/internal/IHumanPreparedMaterialContactSite";
import { prepareHumanMaterialContact } from "../../posture/internal/prepareHumanMaterialContact";
import { prepareFirstHumanBinding } from "../../authoring/internal/prepareFirstHumanBinding";

/** Read a prop's surface in its current frame with a caller-owned outline. */
export function prepareHumanReferenceFace(
  context: IAutoMovieMotionHumanActionContext,
  props: Pick<IAutoMovieMotionHumanFrame.IFaceProps, "prop" | "site">,
): (t: number) => IAutoMovieMotionHumanFrame.IFace | null {
  const sited = prepareFirstHumanBinding(() => {
    const prop: IAutoMovieMotionHumanPropReader = context.prop(props.prop);
    return prepareHumanMaterialContact(prop, props.site);
  });
  return (t: number): IAutoMovieMotionHumanFrame.IFace | null => {
    const film: number = context.offset + t;
    const site: IHumanPreparedMaterialContactSite | undefined = sited()(film);
    if (site === undefined) return null;
    const read: IHumanMaterialContactFace = site.opening();
    return {
      frame: {
        position: { ...read.frame.position },
        rotation: { ...read.frame.rotation },
      },
      outline: read.outline.map(
        (point: IAutoMovieVector3): IAutoMovieVector3 => ({ ...point }),
      ),
    };
  };
}
