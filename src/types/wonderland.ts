export type SceneZone = 'village' | 'museum';

export type MemoryCategory = 'sara' | 'together';

export type WalkSpeedMode = 1 | 2 | 3;

export interface MemoryFrame {
  id: string;
  slotIndex: number;
  category: MemoryCategory;
  title: string;
  caption: string;
  dateLabel: string;
  imageUrl: string;
  isCustom: boolean;
}

export interface WonderlandSettings {
  herName: string;
  hisName: string;
  letterTitle: string;
  letterBody: string;
  letterSignOff: string;
  countdownTitle: string;
  targetMonth: number; // 0-indexed (11 = December)
  targetDay: number; // 25 = Christmas Day
}

export interface WonderlandHudState {
  zone: SceneZone;
  speedMode: WalkSpeedMode;
  distanceToMuseum: number;
  nearMuseumDoor: boolean;
  activeFrameId: string | null;
  visitedFrameIds: string[];
  santaActive: boolean;
  hugCount: number;
  musicPlaying: boolean;
  headingToMuseumDeg: number;
}
