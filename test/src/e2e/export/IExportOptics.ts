/** Camera and light properties one importer reports at one instant, in its own units. */
export interface IExportOptics {
  /** Vertical field of view: radians in the authoring reader, degrees in Godot. */
  fov: number;

  /** The spot lamp. Range is null when the recipient sets no cutoff distance. */
  spot: { energy: number; color: number[]; angle: number; blend: number; range: number | null };

  /** The directional sun's energy. */
  sun: number;

  /** The point bulb. Range is null when the recipient sets no cutoff distance. */
  bulb: { energy: number; range: number | null };
}
