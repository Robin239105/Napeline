const weekday = { open: 540, close: 1140 };

/** Everything about the salon itself. Times are minutes from midnight. */
export const salon = {
  salonName: "Napeline",
  announcement: "New here? Patch tests are free and take five minutes.",
  email: "hello@napeline.example",
  phone: "+44 20 7946 0182",
  street: "18 Carding Lane",
  city: "London",
  postcode: "E1 0AA",
  country: "GB",
  latitude: 51.5196,
  longitude: -0.0715,
  timeZone: "Europe/London",
  currency: "GBP",
  locale: "en-GB",
  /** Sunday first. null = closed. */
  openingHours: [null, { open: 600, close: 1080 }, weekday, weekday, weekday, weekday, { open: 540, close: 1080 }] as ({ open: number; close: number } | null)[],
  /** Closed every year on these dates, as month-day. */
  holidays: ["12-25", "12-26", "01-01"],
  cancelWindowHours: 24,
  /** Shortest notice for a booking, in minutes, and how many days ahead the diary opens. */
  leadMinutes: 120,
  maxAdvanceDays: 90,
  instagram: "https://www.instagram.com/",
  tiktok: "https://www.tiktok.com/",
  facebook: "https://www.facebook.com/",
  pinterest: "https://www.pinterest.com/",
  youtube: "",
};

export type Salon = typeof salon;
