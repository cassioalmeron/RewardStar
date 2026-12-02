export enum Level {
  Easy = 1,
  Medium = 2,
  Hard = 3
} 

// Mirrors POINTS_PER_LEVEL in GameController.cs; change both together.
export const LEVEL_POINTS: Record<Level, number> = {
  [Level.Easy]: 1,
  [Level.Medium]: 2,
  [Level.Hard]: 3
};
