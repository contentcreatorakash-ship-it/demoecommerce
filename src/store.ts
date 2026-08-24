export type Role = "customer" | "admin";

export type User = {
  id: string;
  name: string;
  email: string;
  password: string;
  role: Role;
};

export type Product = {
  id: string;
  sku: string;
  name: string;
  description: string;
  price: number;
  stock: number;
  category: string;
  image: string;
};

export type CartLine = { productId: string; qty: number };
export type Cart = { userId: string; items: CartLine[] };

export type Order = {
  id: string;
  userId: string;
  items: Array<{ productId: string; qty: number; name: string; price: number }>;
  coupon: string | null;
  discount: number;
  total: number;
  address: { name: string; line: string; city: string };
  createdAt: string;
  status: "paid";
};

export type Review = {
  id: string;
  productId: string;
  userId: string;
  rating: number;
  comment: string;
};

export const users: User[] = [
  { id: "u-shopper", name: "Asha Shopper", email: "shopper@novamart.test", password: "Shopper123!", role: "customer" },
  { id: "u-shopper2", name: "Ben Buyer", email: "shopper2@novamart.test", password: "Shopper123!", role: "customer" },
  { id: "u-admin", name: "Nova Admin", email: "admin@novamart.test", password: "Admin123!", role: "admin" },
];

export const products: Product[] = [
  { id: "p1", sku: "NM-MUG-01", name: "Ship-It Mug", description: "Ceramic mug for green builds.", price: 14, stock: 40, category: "desk", image: "☕" },
  { id: "p2", sku: "NM-NB-02", name: "Spec Notebook", description: "Dot-grid notebook for test charters.", price: 9, stock: 80, category: "desk", image: "📓" },
  { id: "p3", sku: "NM-HD-03", name: "Focus Headphones", description: "Closed-back cans for load-test nights.", price: 89, stock: 12, category: "audio", image: "🎧" },
  { id: "p4", sku: "NM-SL-04", name: "Laptop Sleeve 14\"", description: "Padded sleeve, charcoal.", price: 32, stock: 18, category: "bags", image: "💼" },
  { id: "p5", sku: "NM-PL-05", name: "Desk Plant", description: "Low-maintenance QA companion.", price: 18, stock: 25, category: "desk", image: "🌿" },
  { id: "p6", sku: "NM-TEA-OS", name: "Flaky Test Tea", description: "Sold out — used for negative stock tests.", price: 11, stock: 0, category: "pantry", image: "🍵" },
];

export const carts = new Map<string, Cart>();
export const orders: Order[] = [];
export const reviews: Review[] = [];
export const tokens = new Map<string, string>();
export const coupons: Record<string, number> = { SAVE10: 0.1 };

let orderSeq = 1000;
let userSeq = 10;

export function nextOrderId() {
  orderSeq += 1;
  return `NM-${orderSeq}`;
}
export function nextUserId() {
  userSeq += 1;
  return `u-${userSeq}`;
}
export function publicUser(u: User) {
  return { id: u.id, name: u.name, email: u.email, role: u.role };
}
export function productPublic(p: Product) {
  return { ...p, inStock: p.stock > 0 };
}
export function cartOf(userId: string) {
  if (!carts.has(userId)) carts.set(userId, { userId, items: [] });
  return carts.get(userId)!;
}
