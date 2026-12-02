export enum RewardType {
  MMs = 1,
  Bibs = 2,
  Caramel = 3
}

export const REWARDS: { type: RewardType; name: string; cost: number }[] = [
  { type: RewardType.MMs, name: 'M&Ms', cost: 2 },
  { type: RewardType.Bibs, name: 'Bibs', cost: 4 },
  { type: RewardType.Caramel, name: 'Caramel', cost: 6 },
];
