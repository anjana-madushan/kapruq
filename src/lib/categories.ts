import { Cpu, Gift, Home, Shirt, ShoppingBasket, Star, type LucideIcon } from 'lucide-react';
import type { ProductCategory } from '@/types/product';

export interface CategoryItem {
  category: ProductCategory;
  label: string;
  /** One-line hint shown on the welcome cards. */
  description: string;
  /** Chat message sent when the category is picked — the agent does the browsing. */
  query: string;
  icon: LucideIcon;
}

/** Single source for the welcome cards and the in-chat category chips. */
export const CATEGORIES: CategoryItem[] = [
  {
    category: 'gifts',
    label: 'Gifts',
    description: 'Cakes, flowers & surprises',
    query: 'Show me popular gifts',
    icon: Gift,
  },
  {
    category: 'groceries',
    label: 'Groceries',
    description: 'Daily essentials, delivered',
    query: 'Show me groceries',
    icon: ShoppingBasket,
  },
  {
    category: 'electronics',
    label: 'Electronics',
    description: 'Phones, gadgets & more',
    query: 'Show me electronics',
    icon: Cpu,
  },
  {
    category: 'home',
    label: 'Home',
    description: 'Kitchen, décor & living',
    query: 'Show me home products',
    icon: Home,
  },
  {
    category: 'fashion',
    label: 'Fashion',
    description: 'Clothing & accessories',
    query: 'Show me fashion items',
    icon: Shirt,
  },
  {
    category: 'everyday',
    label: 'Everyday',
    description: 'Household basics',
    query: 'Show me everyday essentials',
    icon: Star,
  },
];
