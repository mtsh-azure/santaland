import type { MemoryFrame, WonderlandSettings } from '../types/wonderland';

export const IMG_CAFE = '/src/assets/images/memory_cafe_date_1798128264673.jpg';
export const IMG_SNOW_WALK = '/src/assets/images/memory_snow_walk_1798128263797.jpg';
export const IMG_STARGAZING = '/src/assets/images/memory_stargazing_1798128264867.jpg';
export const IMG_FIREPLACE = '/src/assets/images/memory_fireplace_1798128265493.jpg';
export const IMG_FERRIS = '/src/assets/images/memory_ferris_wheel_1798128267054.jpg';
export const IMG_TREE = '/src/assets/images/memory_christmas_tree_1798128277994.jpg';

export const TOTAL_SARA_SLOTS = 6;
export const TOTAL_TOGETHER_SLOTS = 4;
export const TOTAL_MEMORY_SLOTS = TOTAL_SARA_SLOTS + TOTAL_TOGETHER_SLOTS;

export const VILLAGE_BOUNDS_RADIUS = 28;
export const MUSEUM_DOOR_POS = { x: 0, z: -13.5 };
export const MUSEUM_DOOR_TRIGGER_RADIUS = 3.6;

export const MUSEUM_BOUNDS = {
  minX: -9.5,
  maxX: 9.5,
  minZ: -5.2,
  maxZ: 6.2,
};

export interface CountdownBreakdown {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  isToday: boolean;
}

export interface ObstacleCircle {
  x: number;
  z: number;
  radius: number;
}

// Shared static obstacles matching the 3D village layout so characters never clip through landmarks.
export const VILLAGE_OBSTACLES: ObstacleCircle[] = [
  { x: 0, z: -2.2, radius: 2.9 }, // Grand Christmas tree plaza
  { x: -12.5, z: -6.5, radius: 3.9 }, // Left cottage
  { x: 12.8, z: -7.5, radius: 3.9 }, // Right cottage
  { x: -15.5, z: 6.5, radius: 3.6 }, // Cozy cafe cabin
  { x: 15.2, z: 6.0, radius: 3.6 }, // Bakery cabin
  { x: 0, z: -19.5, radius: 5.5 }, // Museum building footprint (door sits at z=-13.5)
  { x: -18, z: -16, radius: 3.4 }, // Ferris wheel base
];

export const DEFAULT_SETTINGS: WonderlandSettings = {
  herName: 'Sara',
  hisName: 'Me',
  letterTitle: 'To my favorite person, Sara',
  letterBody:
    'I wanted to build a tiny quiet corner of the world just for you — somewhere it always snows softly, the lights stay warm, and every little memory of us gets its own golden frame.\n\nThank you for making ordinary afternoons feel like cozy holidays, for your laugh that fixes any long day, and for walking beside me through every season.\n\nWhenever you miss us or just want a warm moment, come back here, play the snow-box melody, and remember how deeply loved you are.',
  letterSignOff: 'Always yours,',
  countdownTitle: 'Merry Christmas',
  targetMonth: 11,
  targetDay: 25,
};

export const DEFAULT_MEMORIES: MemoryFrame[] = [
  // 6 Solo portrait slots for Sara (left / west & north-west walls)
  {
    id: 'sara-1',
    slotIndex: 0,
    category: 'sara',
    title: 'Your Smile',
    caption: 'Swap in your favorite smiling photo of Sara.',
    dateLabel: 'Sara · 01',
    imageUrl: IMG_CAFE,
    isCustom: false,
  },
  {
    id: 'sara-2',
    slotIndex: 1,
    category: 'sara',
    title: 'Golden Light',
    caption: 'Swap in a warm sunlit portrait of Sara.',
    dateLabel: 'Sara · 02',
    imageUrl: IMG_FIREPLACE,
    isCustom: false,
  },
  {
    id: 'sara-3',
    slotIndex: 2,
    category: 'sara',
    title: 'Winter Magic',
    caption: 'Swap in a cozy winter outfit photo of Sara.',
    dateLabel: 'Sara · 03',
    imageUrl: IMG_SNOW_WALK,
    isCustom: false,
  },
  {
    id: 'sara-4',
    slotIndex: 3,
    category: 'sara',
    title: 'Cutest Laugh',
    caption: 'Swap in a candid photo that always makes you smile.',
    dateLabel: 'Sara · 04',
    imageUrl: IMG_TREE,
    isCustom: false,
  },
  {
    id: 'sara-5',
    slotIndex: 4,
    category: 'sara',
    title: 'Night Sky Glow',
    caption: 'Swap in a favorite evening photo of Sara.',
    dateLabel: 'Sara · 05',
    imageUrl: IMG_FERRIS,
    isCustom: false,
  },
  {
    id: 'sara-6',
    slotIndex: 5,
    category: 'sara',
    title: 'Always Shining',
    caption: 'Swap in the photo of Sara you look at most.',
    dateLabel: 'Sara · 06',
    imageUrl: IMG_STARGAZING,
    isCustom: false,
  },
  // 4 Couple slots for Us Together (right / east & north-east walls)
  {
    id: 'together-1',
    slotIndex: 6,
    category: 'together',
    title: 'Cozy Dates',
    caption: 'Swap in a favorite coffee or dinner date photo together.',
    dateLabel: 'Us · 01',
    imageUrl: IMG_CAFE,
    isCustom: false,
  },
  {
    id: 'together-2',
    slotIndex: 7,
    category: 'together',
    title: 'Footprints Together',
    caption: 'Swap in a walk, trip, or sunset photo of you two.',
    dateLabel: 'Us · 02',
    imageUrl: IMG_SNOW_WALK,
    isCustom: false,
  },
  {
    id: 'together-3',
    slotIndex: 8,
    category: 'together',
    title: 'Under the Lights',
    caption: 'Swap in a festive or night-out photo together.',
    dateLabel: 'Us · 03',
    imageUrl: IMG_FERRIS,
    isCustom: false,
  },
  {
    id: 'together-4',
    slotIndex: 9,
    category: 'together',
    title: 'My Safe Place',
    caption: 'Swap in your all-time favorite photo of you and Sara.',
    dateLabel: 'Us · 04',
    imageUrl: IMG_STARGAZING,
    isCustom: false,
  },
];

export function computeHolidayCountdown(
  now: Date,
  targetMonth = 11,
  targetDay = 25,
): CountdownBreakdown {
  const sameDay =
    now.getMonth() === targetMonth && now.getDate() === targetDay;
  if (sameDay) {
    return { days: 0, hours: 0, minutes: 0, seconds: 0, isToday: true };
  }

  let target = new Date(now.getFullYear(), targetMonth, targetDay, 0, 0, 0, 0);
  if (target.getTime() <= now.getTime()) {
    target = new Date(now.getFullYear() + 1, targetMonth, targetDay, 0, 0, 0, 0);
  }

  const diffMs = Math.max(0, target.getTime() - now.getTime());
  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return { days, hours, minutes, seconds, isToday: false };
}

export function padTwo(num: number): string {
  return String(Math.max(0, Math.floor(num))).padStart(2, '0');
}

export function distanceXZ(
  ax: number,
  az: number,
  bx: number,
  bz: number,
): number {
  const dx = ax - bx;
  const dz = az - bz;
  return Math.hypot(dx, dz);
}

export function resolveVillageMovement(
  x: number,
  z: number,
  obstacles: ObstacleCircle[] = VILLAGE_OBSTACLES,
  worldRadius = VILLAGE_BOUNDS_RADIUS,
): { x: number; z: number } {
  let rx = x;
  let rz = z;
  const playerRadius = 0.72;

  for (let i = 0; i < obstacles.length; i++) {
    const obs = obstacles[i];
    const dx = rx - obs.x;
    const dz = rz - obs.z;
    const dist = Math.hypot(dx, dz);
    const minDist = obs.radius + playerRadius;
    if (dist < minDist) {
      if (dist < 0.0001) {
        rz = obs.z + minDist;
      } else {
        const push = minDist / dist;
        rx = obs.x + dx * push;
        rz = obs.z + dz * push;
      }
    }
  }

  const radialDist = Math.hypot(rx, rz);
  if (radialDist > worldRadius) {
    const scale = worldRadius / radialDist;
    rx *= scale;
    rz *= scale;
  }

  return { x: rx, z: rz };
}

export function resolveMuseumMovement(x: number, z: number): { x: number; z: number } {
  return {
    x: Math.max(MUSEUM_BOUNDS.minX, Math.min(MUSEUM_BOUNDS.maxX, x)),
    z: Math.max(MUSEUM_BOUNDS.minZ, Math.min(MUSEUM_BOUNDS.maxZ, z)),
  };
}

export function countCustomPhotos(memories: MemoryFrame[]): {
  saraCustom: number;
  togetherCustom: number;
  totalCustom: number;
} {
  let saraCustom = 0;
  let togetherCustom = 0;
  for (const m of memories) {
    if (m.isCustom) {
      if (m.category === 'sara') saraCustom += 1;
      else togetherCustom += 1;
    }
  }
  return {
    saraCustom,
    togetherCustom,
    totalCustom: saraCustom + togetherCustom,
  };
}

export function headingAngleDeg(
  fromX: number,
  fromZ: number,
  toX: number,
  toZ: number,
): number {
  const dx = toX - fromX;
  const dz = toZ - fromZ;
  // Angle in degrees where 0 = straight ahead (-Z)
  return (Math.atan2(dx, -dz) * 180) / Math.PI;
}

export function getMuseumFramePlacement(slotIndex: number): {
  x: number;
  y: number;
  z: number;
  rotY: number;
  standX: number;
  standZ: number;
} {
  // Arranged symmetrically inside the cozy crimson museum room:
  // West wall (x=-10.8): 3 portraits of Sara facing +X
  // North-West back wall (z=-7.2): 3 portraits of Sara facing +Z
  // North-East back wall (z=-7.2): 2 portraits of Us facing +Z
  // East wall (x=10.8): 2 portraits of Us facing -X
  const y = 2.65;
  const spots = [
    // Sara solo (6)
    { x: -10.85, y, z: 3.6, rotY: Math.PI / 2, standX: -7.7, standZ: 3.6 },
    { x: -10.85, y, z: 0.0, rotY: Math.PI / 2, standX: -7.7, standZ: 0.0 },
    { x: -10.85, y, z: -3.6, rotY: Math.PI / 2, standX: -7.7, standZ: -3.6 },
    { x: -6.9, y, z: -7.15, rotY: 0, standX: -6.9, standZ: -4.1 },
    { x: -2.4, y, z: -7.15, rotY: 0, standX: -2.4, standZ: -4.1 },
    { x: 2.1, y, z: -7.15, rotY: 0, standX: 2.1, standZ: -4.1 },
    // Together (4)
    { x: 6.6, y, z: -7.15, rotY: 0, standX: 6.6, standZ: -4.1 },
    { x: 10.85, y, z: -3.6, rotY: -Math.PI / 2, standX: 7.7, standZ: -3.6 },
    { x: 10.85, y, z: 0.0, rotY: -Math.PI / 2, standX: 7.7, standZ: 0.0 },
    { x: 10.85, y, z: 3.6, rotY: -Math.PI / 2, standX: 7.7, standZ: 3.6 },
  ];
  return spots[slotIndex % spots.length];
}
