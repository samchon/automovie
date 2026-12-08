/**
 * One joint of a shared angle: its weight, its room, the share it has taken
 * and whether it still takes more.
 */
export interface IJoint {
  weight: number;
  room: number;
  share: number;
  open: boolean;
}
