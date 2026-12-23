export const CATEGORIES = ["hair", "barber", "beauty"] as const;
export type Category = (typeof CATEGORIES)[number];

export type Addon = { id: number; category: Category; name: string; summary: string; durationMin: number; price: number };
export type Service = Addon & { slug: string; description: string; includes: string[]; aftercare: string; priceFrom: boolean; featured: boolean; image: string; imageAlt: string };
export type Shift = { start: number; end: number };
export type Staff = { id: number; slug: string; name: string; role: string; bio: string; specialities: string[]; services: string[]; days: number[]; shifts: Shift[]; photo: string; photoAlt: string };
export type Review = { id: number; name: string; service: string; rating: number; body: string };
export type Look = { id: number; title: string; category: Category; image: string; imageAlt: string; service: string; staff: string };
export type Post = { id: number; slug: string; title: string; excerpt: string; category: Category; staff: string; publishedOn: string; image: string; imageAlt: string; body: string };
