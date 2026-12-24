/** An sRGB hex colour as CSS and a colour field write it. */
export function formatInspectorColor(color: number): string {
  return `#${color.toString(16).padStart(6, "0")}`;
}
