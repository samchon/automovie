/** Pre-light surface base colour reading for an inspected object material. */
export interface IInspectionMaterialColor {
  /** sRGB hex colour. */
  readonly color: number;

  /** Whether a texture whose texels could not be read changes the colour. */
  readonly textured: boolean;
}
