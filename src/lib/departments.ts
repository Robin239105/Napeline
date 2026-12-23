import type { Category } from "@/content/types";

export const DEPARTMENTS: Record<Category, { name: string; title: string; seoTitle: string; description: string; intro: string; image: string; alt: string; note: { heading: string; body: string } }> = {
  hair: {
    name: "Hair",
    title: "Cuts and colour that still look good in week six",
    seoTitle: "Hair salon in London: cuts, curls, colour and balayage",
    description: "Precision cuts, dry curl cuts, balayage, colour, braids and blow-dries in East London. See prices and book online.",
    intro: "Straight, wavy, curly or coily, we cut for how your hair behaves on an ordinary Tuesday. Colour is planned around how often you actually want to come back.",
    image: "/images/cat-hair.jpg",
    alt: "Back view of long, layered blonde highlighted hair over a navy salon cape",
    note: { heading: "New to colour with us?", body: "You need a quick patch test at least 48 hours before. It's free, takes five minutes and doesn't need an appointment. Drop in whenever we're open." },
  },
  barber: {
    name: "Barber",
    title: "Fades, scissor cuts and proper shaves",
    seoTitle: "Barber in London: skin fades, beard trims and hot towel shaves",
    description: "Skin fades, scissor cuts, beard shaping and hot towel shaves in East London. Choose your barber and book online.",
    intro: "Clean blends, tidy necklines and a barber who remembers what you had last time. Chat if you like. Sit in silence if you'd rather.",
    image: "/images/cat-barber.jpg",
    alt: "Barber in black gloves working on a client's curly high-top with faded sides",
    note: { heading: "Neckline tidies are free", body: "Between cuts and looking a bit fuzzy at the back? Regulars can stop by for a two-minute tidy at no charge, any time a chair is empty." },
  },
  beauty: {
    name: "Beauty",
    title: "Skin, brows, lashes and nails, without the hard sell",
    seoTitle: "Beauty studio in London: facials, brows, lashes and nails",
    description: "Facials, brow shaping, lash lifts, gel manicures and occasion make-up in East London. See prices and book online.",
    intro: "A quiet room at the back of the salon for the slower things. We'll tell you what your skin needs, and just as readily what it doesn't.",
    image: "/images/cat-beauty.jpg",
    alt: "Close-up of a face mask being applied to a client lying down during a facial",
    note: { heading: "Tints and lash lifts", body: "These need a free patch test at least 48 hours ahead of your first visit. Pop in for five minutes and you're covered for the next six months." },
  },
};
