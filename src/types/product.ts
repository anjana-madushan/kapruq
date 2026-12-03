export type ProductCategory =
  | 'gifts'
  | 'groceries'
  | 'electronics'
  | 'home'
  | 'fashion'
  | 'everyday';

export interface Product {
  id: string;
  name: string;
  description: string;
  price: number;
  currency: 'LKR';
  imageUrl: string;
  category: ProductCategory;
  inStock: boolean;
}
