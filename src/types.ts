export interface Offer {
  id: string;
  seller: string;
  price: number;
  delivery: string;
  rating: number;
}

export interface Product {
  id: string;
  slug: string;
  name: string;
  edition: string;
  platform: string;
  region: string;
  category: string;
  price: number;
  oldPrice: number | null;
  rating: number;
  reviews: number;
  badge?: string;
  artwork: string;
  offers: Offer[];
  description?: string;
}

export interface HomePage {
  hero: {
    eyebrow: string;
    title: string;
    accent: string;
    description: string;
    image: string;
    actionLabel: string;
    actionHref: string;
  };
  categories: { name: string; icon: string; count: string }[];
  bestSellers: Product[];
  deals: Product[];
}

export interface User {
  id: string;
  name: string;
  email: string;
}

export interface Order {
  id: string;
  createdAt: string;
  total: number;
  items: { product: Product; quantity: number; key: string }[];
}

export interface CartItem {
  product: Product;
  quantity: number;
}

export interface ApiListResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
}
