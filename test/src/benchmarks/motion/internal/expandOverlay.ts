/**
 * Expand a named set only in the process that reads the sources. The parent
 * can send one argument even when listing the paths would exceed the command
 * length limit. Ordinary arguments keep their position and precedence.
 */
export async function expandOverlay(
  overlay: readonly string[],
): Promise<readonly string[]> {
  const named = /^(?:[a-f0-9]{7,40}\^?:)?@(loose|sessions|sessions-rig)$/u;
  if (!overlay.some((name) => named.test(name))) return overlay;
  const { LOOSE_OVERLAY } = await import("./LOOSE_OVERLAY.ts");
  const { SESSION_OVERLAY } = await import("./SESSION_OVERLAY.ts");
  const { SESSION_RIG_OVERLAY } = await import("./SESSION_RIG_OVERLAY.ts");
  return overlay.flatMap((name) => {
    const group = named.exec(name)?.[1];
    if (!group) return [name];
    const files = group === "loose"
      ? LOOSE_OVERLAY
      : group === "sessions-rig"
        ? SESSION_RIG_OVERLAY
        : SESSION_OVERLAY;
    return files.map((file) => name.slice(0, -group.length - 1) + file);
  });
}
