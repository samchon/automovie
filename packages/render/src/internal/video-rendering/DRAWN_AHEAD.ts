/**
 * The frames `renderDrawnVideo` keeps asked for beyond the one it writes. Two
 * let the page place one frame while it reads the previous one back, and the
 * host write a frame meanwhile; more would only hold more pictures in memory.
 */
export const DRAWN_AHEAD = 2 as const;
