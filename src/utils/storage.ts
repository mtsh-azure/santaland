import type { MemoryFrame, WonderlandSettings } from '../types/wonderland';
import { DEFAULT_MEMORIES, DEFAULT_SETTINGS } from './wonderlandLogic';

const STORAGE_KEY_MEMORIES = 'sara_wonderland_memories_v1';
const STORAGE_KEY_SETTINGS = 'sara_wonderland_settings_v1';
const STORAGE_KEY_VISITED = 'sara_wonderland_visited_v1';

export function loadMemories(): MemoryFrame[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_MEMORIES);
    if (!raw) return DEFAULT_MEMORIES.map((m) => ({ ...m }));
    const parsed = JSON.parse(raw) as Partial<MemoryFrame>[];
    if (!Array.isArray(parsed) || parsed.length !== DEFAULT_MEMORIES.length) {
      return DEFAULT_MEMORIES.map((m) => ({ ...m }));
    }
    return DEFAULT_MEMORIES.map((def, i) => {
      const item = parsed[i];
      if (!item) return { ...def };
      return {
        ...def,
        title: typeof item.title === 'string' && item.title.trim() ? item.title : def.title,
        caption: typeof item.caption === 'string' ? item.caption : def.caption,
        dateLabel: typeof item.dateLabel === 'string' && item.dateLabel.trim() ? item.dateLabel : def.dateLabel,
        imageUrl: typeof item.imageUrl === 'string' && item.imageUrl ? item.imageUrl : def.imageUrl,
        isCustom: Boolean(item.isCustom),
      };
    });
  } catch {
    return DEFAULT_MEMORIES.map((m) => ({ ...m }));
  }
}

export function saveMemories(memories: MemoryFrame[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_MEMORIES, JSON.stringify(memories));
  } catch {
    // Quota exceeded gracefully ignored; user still sees uploaded images in current session.
  }
}

export function loadSettings(): WonderlandSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_SETTINGS);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw) as Partial<WonderlandSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
      herName: parsed.herName?.trim() || DEFAULT_SETTINGS.herName,
      hisName: parsed.hisName?.trim() || DEFAULT_SETTINGS.hisName,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: WonderlandSettings): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
  } catch {
    // Ignore storage failures.
  }
}

export function loadVisitedFrameIds(): string[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_VISITED);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((id): id is string => typeof id === 'string') : [];
  } catch {
    return [];
  }
}

export function saveVisitedFrameIds(ids: string[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY_VISITED, JSON.stringify(ids));
  } catch {
    // Ignore storage failures.
  }
}

export async function compressUploadedImage(
  file: File,
  maxEdge = 960,
  quality = 0.82,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read that photo.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('That file does not appear to be a valid image.'));
      img.onload = () => {
        const scale = Math.min(1, maxEdge / Math.max(img.width, img.height));
        const width = Math.max(1, Math.round(img.width * scale));
        const height = Math.max(1, Math.round(img.height * scale));
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
