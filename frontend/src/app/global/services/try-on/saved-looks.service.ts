import { Injectable } from '@angular/core';
import { SavedLook } from '../../models/try-on/saved-look.model';

@Injectable({ providedIn: 'root' })
export class SavedLooksService {
  readonly storageKey = 'the-archive.saved-looks.v1';

  getSavedLooks(): SavedLook[] {
    const storedLooks = localStorage.getItem(this.storageKey);
    if (!storedLooks) {
      return [];
    }

    let parsedLooks: unknown;
    try {
      parsedLooks = JSON.parse(storedLooks);
    } catch {
      throw new Error('Saved looks are unreadable. Clear them and try again.');
    }

    if (!Array.isArray(parsedLooks) || !parsedLooks.every(this.isSavedLook)) {
      throw new Error('The saved looks data has an invalid format.');
    }

    return parsedLooks;
  }

  saveLook(look: SavedLook): void {
    const savedLooks = this.getSavedLooks();
    if (savedLooks.some(savedLook => savedLook.key === look.key)) {
      return;
    }

    localStorage.setItem(this.storageKey, JSON.stringify([...savedLooks, look]));
  }

  removeLook(key: string): void {
    const savedLooks = this.getSavedLooks().filter(look => look.key !== key);
    localStorage.setItem(this.storageKey, JSON.stringify(savedLooks));
  }

  private isSavedLook(value: unknown): value is SavedLook {
    if (typeof value !== 'object' || value === null) {
      return false;
    }

    const look = value as Record<string, unknown>;
    return typeof look['key'] === 'string'
      && typeof look['title'] === 'string'
      && typeof look['note'] === 'string'
      && typeof look['image'] === 'string';
  }
}
