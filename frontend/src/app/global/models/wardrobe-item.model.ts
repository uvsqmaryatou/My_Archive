export type WardrobeCategory = 'Clothing' | 'Shoes' | 'Bags' | 'Accessories';

export interface WardrobeItem {
  id: number;
  name: string;
  designer: string;
  category: WardrobeCategory;
  color: string;
  price: string;
  image: string;
  saved: boolean;
}
