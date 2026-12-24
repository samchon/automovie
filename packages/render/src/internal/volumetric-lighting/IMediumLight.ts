import type { ILightKind } from "../light-kinds/ILightKind";
import type { IMediumLightShadow } from "./IMediumLightShadow";
import type { IMediumShading } from "./IMediumShading";

/** One light as the medium's march reads it, in world metres. */
export interface IMediumLight {
  /** The light's kind, whose record holds the program text. */
  kind: ILightKind;

  /** Values of the kind's uniforms, named without the light's index. */
  values: Record<string, IMediumShading.Value>;

  /** The shadow the march tests, or null. */
  shadow: IMediumLightShadow | null;
}
