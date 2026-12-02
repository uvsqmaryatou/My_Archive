import { Injectable } from '@angular/core';
import { WardrobeCategory, WardrobeItem } from '../models/wardrobe-item.model';

const DEFAULT_ITEMS: WardrobeItem[] = [
  {
    id: 1,
    name: 'The Sunday blazer',
    designer: 'Studio Nicholson',
    category: 'Clothing',
    color: 'Warm stone',
    price: '$495',
    image: 'https://images.unsplash.com/photo-1591047139829-d91aecb6caea?auto=format&fit=crop&w=800&q=85',
    saved: true
  },
  {
    id: 2,
    name: 'Everyday knit',
    designer: 'Toteme',
    category: 'Clothing',
    color: 'Soft ivory',
    price: '$320',
    image: 'https://images.unsplash.com/photo-1576566588028-4147f3842f27?auto=format&fit=crop&w=800&q=85',
    saved: false
  },
  {
    id: 3,
    name: 'The little shoulder bag',
    designer: 'Aesther Ekme',
    category: 'Bags',
    color: 'Espresso',
    price: '$540',
    image: 'https://images.unsplash.com/photo-1584917865442-de89df76afd3?auto=format&fit=crop&w=800&q=85',
    saved: true
  },
  {
    id: 4,
    name: 'Soft leather loafer',
    designer: 'Hereu',
    category: 'Shoes',
    color: 'Dark brown',
    price: '$410',
    image: 'https://images.unsplash.com/photo-1531310197839-ccf54634509e?auto=format&fit=crop&w=800&q=85',
    saved: true
  },
  {
    id: 5,
    name: 'The longline dress',
    designer: 'Studio Nicholson',
    category: 'Clothing',
    color: 'Midnight',
    price: '$620',
    image: 'https://images.unsplash.com/photo-1539109136881-3be0616acf4b?auto=format&fit=crop&w=800&q=85',
    saved: false
  },
  {
    id: 6,
    name: 'Sculpted acetate frames',
    designer: 'Loewe',
    category: 'Accessories',
    color: 'Olive tortoise',
    price: '$390',
    image: 'https://images.unsplash.com/photo-1511499767150-a48a237f0083?auto=format&fit=crop&w=800&q=85',
    saved: false
  }
];

const CATEGORIES: WardrobeCategory[] = ['Clothing', 'Shoes', 'Bags', 'Accessories'];

@Injectable({ providedIn: 'root' })
export class WardrobeService {
  readonly storageKey = 'the-archive.wardrobe-items.v1';

  getItems(): WardrobeItem[] {
    const storedItems = localStorage.getItem(this.storageKey);
    if (!storedItems) {
      return this.getDefaultItems();
    }

    let parsedItems: unknown;
    try {
      parsedItems = JSON.parse(storedItems);
    } catch {
      throw new Error('Archive items are unreadable. Clear them and try again.');
    }

    if (!Array.isArray(parsedItems) || !parsedItems.every(this.isWardrobeItem)) {
      throw new Error('The saved archive data has an invalid format.');
    }

    return parsedItems.map(item => ({ ...item }));
  }

  getDefaultItems(): WardrobeItem[] {
    return DEFAULT_ITEMS.map(item => ({ ...item }));
  }

  saveItems(items: WardrobeItem[]): void {
    localStorage.setItem(this.storageKey, JSON.stringify(items));
  }

  private isWardrobeItem(value: unknown): value is WardrobeItem {
    if (typeof value !== 'object' || value === null) {
      return false;
    }

    const item = value as Record<string, unknown>;
    return typeof item['id'] === 'number'
      && typeof item['name'] === 'string'
      && typeof item['designer'] === 'string'
      && typeof item['category'] === 'string'
      && CATEGORIES.some(category => category === item['category'])
      && typeof item['color'] === 'string'
      && typeof item['price'] === 'string'
      && typeof item['image'] === 'string'
      && typeof item['saved'] === 'boolean';
  }
}
