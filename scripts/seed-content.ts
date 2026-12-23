import type { Category } from "../src/db/schema";

type SeedService = {
  slug: string; category: Category; name: string; summary: string; description: string; includes: string[]; aftercare: string;
  duration: number; buffer: number; price: number; from?: boolean; featured?: boolean;
};

export const seedServices: SeedService[] = [
  {
    slug: "cut-and-finish", category: "hair", name: "Cut & finish", duration: 60, buffer: 10, price: 6800, featured: true,
    summary: "A precise cut shaped around how you wear your hair day to day, washed and finished.",
    description: "We start with your hair dry, so we can see how it falls when nobody has just styled it. You tell us what annoys you about it, we tell you what's possible, and we agree on a length before any scissors come out.\n\nAfter the wash and cut we rough-dry and refine, checking the line at the nape and around the face. You leave with a finish you can repeat at home.",
    includes: ["Dry consultation", "Wash and conditioning massage", "Cut and detail", "Blow-dry with a quick styling lesson"],
    aftercare: "Most shapes hold for six to eight weeks. Short cuts and fringes like a visit every four to six, and fringe trims between cuts are free.",
  },
  {
    slug: "restyle", category: "hair", name: "Restyle", duration: 75, buffer: 10, price: 8500,
    summary: "A bigger change of length or shape, with extra time to plan it properly.",
    description: "Going from long to a bob, growing out a crop, or simply done with what you have? A restyle gives us a longer consultation and more time in the chair.\n\nBring photos, including ones you don't like. We'll talk through how the shape works with your hair's density and growth patterns, how much styling it needs, and how it will grow out.",
    includes: ["Extended consultation", "Wash and conditioning massage", "Full restyle cut", "Blow-dry and styling plan"],
    aftercare: "Book a cut & finish in six weeks. That first follow-up is where a new shape really settles.",
  },
  {
    slug: "curl-cut", category: "hair", name: "Curl cut", duration: 90, buffer: 10, price: 9200, featured: true,
    summary: "Curls, coils and waves cut in their natural pattern, then washed, defined and dried.",
    description: "Curly hair springs up differently in every section, so we cut it dry, curl by curl, in the pattern it actually lives in. No surprises once it dries.\n\nThen we wash, detangle gently with plenty of slip, apply product section by section and diffuse. We'll explain what we're using and why, so wash day at home gets easier.",
    includes: ["Curl pattern and porosity check", "Dry shaping", "Wash and detangle", "Definition, diffusing and routine advice"],
    aftercare: "Come with your curls dry, detangled and loose, with no heavy product. Reshape every ten to twelve weeks.",
  },
  {
    slug: "braids", category: "hair", name: "Braids & protective styles", duration: 180, buffer: 15, price: 14000, from: true,
    summary: "Box braids, cornrows and twists, installed neatly with your scalp and edges in mind.",
    description: "Tell us the length, thickness and parting you want and how long you plan to wear them. We work at a tension that holds without pulling, because a style that hurts is a style that breaks hair.\n\nThe price covers a medium box braid at shoulder length. Smaller or longer braids take more time, so send us a photo first and we'll quote exactly.",
    includes: ["Scalp and edge check", "Wash and stretch if needed", "Parting and braiding", "Finishing mousse and care advice"],
    aftercare: "Oil your scalp lightly twice a week, sleep in a satin scarf and take them out after six to eight weeks.",
  },
  {
    slug: "blow-dry", category: "hair", name: "Blow-dry", duration: 45, buffer: 5, price: 4200,
    summary: "Washed, dried and styled: smooth, full of volume or loosely waved.",
    description: "For a dinner, a big meeting, or a Thursday that needs help. Tell us the finish you're after and how long it has to last, and we'll pick the prep to match.",
    includes: ["Wash and conditioning massage", "Heat protection", "Blow-dry to your chosen finish", "Tong or iron work if needed"],
    aftercare: "Sleep on a silk pillowcase or in a loose top knot and you'll get two to three days from it.",
  },
  {
    slug: "balayage", category: "hair", name: "Balayage", duration: 180, buffer: 15, price: 19500, from: true, featured: true,
    summary: "Hand-painted lightness that grows out softly, toned to suit your skin and base colour.",
    description: "We paint freehand, placing light where the sun would find it: around the face, through the ends, over the crown. Because there's no hard line at the root, it grows out quietly and you can go months between visits.\n\nThe appointment includes a toner and a blow-dry, so you see the true result before you leave. Long or very dense hair may need extra time, which is why the price starts from.",
    includes: ["Colour consultation", "Hand-painted lightening", "Toner and bond care", "Blow-dry finish"],
    aftercare: "You need a patch test at least 48 hours before your first colour with us. It's free and takes five minutes. Refresh the tone every eight to ten weeks.",
  },
  {
    slug: "full-colour", category: "hair", name: "Full colour", duration: 120, buffer: 15, price: 11000, from: true,
    summary: "Rich, even colour from root to tip, or a regrowth tint to cover new growth.",
    description: "Copper, espresso, deep red, or your own shade with the grey covered. We mix to your hair rather than to a chart, taking account of old colour, condition and undertone.\n\nWe'll be straight with you if a shade needs more than one visit to reach safely.",
    includes: ["Colour consultation", "Bespoke mix", "Root or full-length application", "Wash, conditioning and blow-dry"],
    aftercare: "Patch test needed 48 hours before a first colour. Wait two days before washing, then use cool water and a sulphate-free shampoo.",
  },
  {
    slug: "gloss-treatment", category: "hair", name: "Gloss treatment", duration: 45, buffer: 5, price: 4800,
    summary: "A sheer gloss and deep treatment that brings back shine and softens tired ends.",
    description: "An acidic gloss smooths the cuticle so hair reflects light again. We follow it with a conditioning mask and a slow scalp massage at the basin, which most people say is the real reason they book it.",
    includes: ["Clarifying wash", "Clear or tinted gloss", "Conditioning mask with scalp massage", "Rough dry"],
    aftercare: "Shine lasts four to six weeks. It works well halfway between colour appointments.",
  },
  {
    slug: "skin-fade", category: "barber", name: "Skin fade", duration: 45, buffer: 5, price: 3800, featured: true,
    summary: "Blended down to the skin with no hard lines, then finished with a razor-clean edge.",
    description: "Low, mid, high or taper. We'll look at your head shape and hairline before suggesting where the fade should sit. Expect several guard changes, a lot of brushwork and no visible steps.\n\nThe top is cut with scissors or clippers, whichever suits it, and the neckline is finished with a razor.",
    includes: ["Consultation", "Clipper and foil fade", "Cut on top", "Razor neckline and styling"],
    aftercare: "Fades look sharpest for two to three weeks. Many regulars book their next one before they leave.",
  },
  {
    slug: "classic-cut", category: "barber", name: "Classic cut", duration: 40, buffer: 5, price: 3400,
    summary: "Scissors-over-comb, a tidy neckline and a style you can manage in two minutes.",
    description: "A proper barber's cut for short to medium hair. We work mostly with scissors for a softer shape that grows out well, clean around the ears and neck, and show you how much product to use. It's usually less than you think.",
    includes: ["Consultation", "Scissor cut", "Wash if you want one", "Neckline and styling"],
    aftercare: "Every four to five weeks keeps the shape. Neckline tidies in between are on us.",
  },
  {
    slug: "beard-trim", category: "barber", name: "Beard trim & shape", duration: 30, buffer: 5, price: 2400,
    summary: "Length, lines and cheeks tidied up, finished with a warm towel and beard oil.",
    description: "We set the length first, then the neckline, then the cheeks. That order matters: most home trims go wrong because the neckline is set too high. You'll leave with a shape that's easy to follow with your own trimmer.",
    includes: ["Shape consultation", "Clipper and scissor trim", "Razor lines", "Warm towel and oil"],
    aftercare: "Tidy the lines at home once a week and come back every three.",
  },
  {
    slug: "hot-towel-shave", category: "barber", name: "Hot towel shave", duration: 45, buffer: 5, price: 4000,
    summary: "The traditional open-razor shave, with hot towels, warm lather and no rush.",
    description: "Two rounds of hot towels soften the beard before a brush-worked lather. We shave with the grain, re-lather and go across it for closeness, then finish with a cold towel and balm. A fresh blade is used for every client.",
    includes: ["Pre-shave oil", "Hot towels", "Two-pass razor shave", "Cold towel and balm"],
    aftercare: "Skip the gym, alcohol-based aftershave and strong sun for the rest of the day.",
  },
  {
    slug: "brow-shape", category: "beauty", name: "Brow shape & tint", duration: 30, buffer: 5, price: 3200,
    summary: "Mapped to your face, tidied with thread and tweezers, and tinted to match.",
    description: "We map three points on each brow before removing a single hair, so you can see the plan in the mirror first. The tint is mixed to sit with your natural colour and shows up the fine hairs you didn't know you had.",
    includes: ["Brow mapping", "Thread and tweeze", "Custom tint", "Soothing gel"],
    aftercare: "Patch test needed 48 hours before your first tint. Keep brows dry and free of make-up for 24 hours.",
  },
  {
    slug: "lash-lift", category: "beauty", name: "Lash lift & tint", duration: 60, buffer: 10, price: 5800,
    summary: "Your own lashes, curled from the root and darkened. No extensions, no upkeep.",
    description: "A silicone shield lifts each lash from the base, then a tint gives you the look of mascara without wearing any. Your eyes stay closed throughout, and plenty of people fall asleep.",
    includes: ["Eye area cleanse", "Lift and set", "Tint", "Nourishing serum"],
    aftercare: "Patch test needed 48 hours before. Avoid water, steam and mascara for 24 hours. Results last six to eight weeks.",
  },
  {
    slug: "gel-manicure", category: "beauty", name: "Gel manicure", duration: 60, buffer: 10, price: 4500, featured: true,
    summary: "Careful cuticle work, a tidy shape and gel colour that stays glossy for two weeks.",
    description: "Good gel is mostly preparation. We spend the first half of the appointment on shape and cuticles, then apply thin, even coats so the finish looks like nail polish and not plastic. Removal of old gel is included if we applied it.",
    includes: ["Shape and cuticle care", "Hand massage", "Gel colour", "Cuticle oil"],
    aftercare: "Oil your cuticles daily and wear gloves for washing up. Please don't peel it off. Come back and we'll soak it off safely.",
  },
  {
    slug: "signature-facial", category: "beauty", name: "Signature facial", duration: 60, buffer: 10, price: 7500,
    summary: "A deep cleanse, gentle exfoliation and slow massage, adjusted to your skin that day.",
    description: "Skin changes with the weather, travel and sleep, so we look before we choose products. Expect a double cleanse, an enzyme exfoliant instead of a gritty scrub, a mask, and twenty minutes of face, neck and shoulder massage.",
    includes: ["Skin check", "Double cleanse and enzyme exfoliation", "Treatment mask", "20-minute massage"],
    aftercare: "Leave retinol and acids alone for two days before and after. Wear SPF, even in winter.",
  },
  {
    slug: "occasion-makeup", category: "beauty", name: "Occasion make-up", duration: 75, buffer: 10, price: 8000,
    summary: "Make-up that looks like you on a very good day, and still does at midnight.",
    description: "For weddings, parties, graduations and photographs. We talk about lighting, what you're wearing and how much make-up you normally use, then build in thin layers so it lasts without feeling heavy. Individual lashes are included if you'd like them.",
    includes: ["Skin prep", "Full make-up", "Lashes if wanted", "Lip colour to take with you"],
    aftercare: "Getting married? Book a trial six to eight weeks ahead. For wedding parties, send us a message and we'll plan the morning together.",
  },
];

export const seedAddons = [
  { slug: "scalp-massage", category: "hair", name: "Scalp massage", duration: 15, price: 1500, summary: "Fifteen extra minutes at the basin." },
  { slug: "bond-repair", category: "hair", name: "Bond repair", duration: 15, price: 2500, summary: "Strengthens lightened or heat-worn hair." },
  { slug: "express-beard", category: "barber", name: "Beard line-up", duration: 15, price: 1200, summary: "Neck and cheek lines cleaned up." },
  { slug: "hot-towel", category: "barber", name: "Hot towel finish", duration: 15, price: 1000, summary: "Steam, balm and a short face massage." },
  { slug: "paraffin-hands", category: "beauty", name: "Warm hand mask", duration: 15, price: 1200, summary: "A warm wrap for dry winter hands." },
  { slug: "led-boost", category: "beauty", name: "LED light boost", duration: 15, price: 1800, summary: "Calming red light for the face." },
] as const;

export const seedStaff: { slug: string; name: string; role: string; bio: string; specialities: string[]; services: string[]; photo: string; days: number[]; shift: [number, number] }[] = [
  { slug: "ines-marchetti", photo: "team-1", name: "Ines Marchetti", role: "Creative director", days: [2, 3, 4, 5], shift: [600, 1140], specialities: ["Precision bobs", "Restyles", "Fringes"], services: ["cut-and-finish", "restyle", "blow-dry", "full-colour", "gloss-treatment"], bio: "Ines trained in Milan and has been cutting for eighteen years. Known for bobs that swing back into place, and for talking people out of a fringe when they don't really want one." },
  { slug: "dalia-amrani", photo: "team-5", name: "Dalia Amrani", role: "Curl & texture lead", days: [2, 3, 5, 6], shift: [600, 1140], specialities: ["Curl cuts", "Braids", "Natural hair care"], services: ["curl-cut", "braids", "cut-and-finish", "restyle", "gloss-treatment", "blow-dry"], bio: "Dalia cuts curls dry and teaches as they go. Many clients arrive with a bag full of products and leave needing two of them." },
  { slug: "freya-lindqvist", photo: "team-7", name: "Freya Lindqvist", role: "Senior colourist", days: [3, 4, 5, 6], shift: [540, 1080], specialities: ["Balayage", "Blondes", "Colour correction"], services: ["balayage", "full-colour", "gloss-treatment", "blow-dry"], bio: "Freya paints freehand and plans colour a year ahead, so it still looks good when life gets busy. Coffee order: whatever you're having." },
  { slug: "mateo-reyes", photo: "team-6", name: "Mateo Reyes", role: "Head barber", days: [2, 3, 4, 5, 6], shift: [540, 1080], specialities: ["Skin fades", "Tapers", "Beard shaping"], services: ["skin-fade", "classic-cut", "beard-trim", "hot-towel-shave"], bio: "Mateo learned to fade in a family shop in Valencia. Quiet when you want quiet, and the person to ask about football when you don't." },
  { slug: "kofi-daniels", photo: "team-2", name: "Kofi Daniels", role: "Barber", days: [1, 3, 4, 5, 6], shift: [600, 1140], specialities: ["Afro fades", "Line-ups", "Classic scissor cuts"], services: ["skin-fade", "classic-cut", "beard-trim", "hot-towel-shave"], bio: "Kofi is precise about edges and relaxed about everything else. Good with nervous first-timers and with teenagers who answer in one word." },
  { slug: "yuna-park", photo: "team-3", name: "Yuna Park", role: "Nail & brow artist", days: [1, 2, 4, 5, 6], shift: [600, 1140], specialities: ["Gel manicure", "Brow mapping", "Lash lifts"], services: ["gel-manicure", "brow-shape", "lash-lift"], bio: "Yuna spends longer on preparation than most people spend on the whole manicure, which is why the results last." },
  { slug: "rafi-santoso", photo: "team-4", name: "Rafi Santoso", role: "Skin & make-up artist", days: [2, 3, 4, 6], shift: [600, 1140], specialities: ["Facials", "Bridal make-up", "Brows"], services: ["signature-facial", "occasion-makeup", "brow-shape", "lash-lift"], bio: "Rafi worked backstage before moving to skin. Expect clear advice, a shorter routine and an unhurried massage." },
];

export const seedReviews = [
  { name: "Hannah W.", service: "Restyle", rating: 5, body: "I came in with six photos and a lot of doubt. Ines asked better questions than I did, and three weeks later I still like it every morning." },
  { name: "Tom B.", service: "Skin fade", rating: 5, body: "Best fade I've had, and the neckline is still clean two weeks on. In and out in 45 minutes." },
  { name: "Nadia K.", service: "Curl cut", rating: 5, body: "First time anyone has cut my curls dry. I finally have a shape, and a wash routine that takes twenty minutes." },
  { name: "Priya S.", service: "Balayage", rating: 5, body: "Freya told me what my hair could take and what it couldn't. It looks like I've spent a month by the sea." },
  { name: "Elliot M.", service: "Hot towel shave", rating: 5, body: "My partner booked it for my birthday. I nearly fell asleep in the chair and have booked again since." },
  { name: "Grace O.", service: "Gel manicure", rating: 4, body: "Sixteen days without a chip. My only complaint is that Yuna's Saturdays fill up so quickly." },
];

export const seedPosts: { slug: string; title: string; excerpt: string; category: Category; image: string; staff: string; daysAgo: number; body: string }[] = [
  {
    slug: "how-to-look-after-balayage", title: "How to look after balayage so it still looks good in month four", category: "hair", image: "post-balayage-care", staff: "freya-lindqvist", daysAgo: 12,
    excerpt: "Four small habits that keep painted colour soft, bright and out of the brassy zone.",
    body: "Balayage is meant to be low effort, and it is. But lightened hair is more porous, so it picks up minerals, heat and pigment faster than the rest. A few habits make the difference between month four and month one.\n\n## Wait before the first wash\n\nGive it 48 hours. The cuticle needs time to close around the toner, and washing too early sends your money down the drain.\n\n## Wash less, and cooler\n\nTwo or three times a week is plenty for most people. Use lukewarm water, a sulphate-free shampoo, and put it on the scalp only. The suds take care of the ends.\n\n## Use purple shampoo with restraint\n\nOnce every week or two is enough. Leave it for three minutes, not fifteen. Overuse makes blonde look flat and slightly grey, and people often mistake that for damage.\n\n## Protect it from heat\n\n- Use a heat protectant every time, even for a quick rough-dry\n- Keep irons at 180°C or below\n- Let hair air-dry to about 80% before you pick up the dryer\n\n## When to come back\n\nBook a gloss at eight to ten weeks to refresh the tone. Repainting can usually wait four to six months. If you're unsure, send us a photo in daylight and we'll tell you honestly whether you need us yet.",
  },
  {
    slug: "what-to-ask-for-first-skin-fade", title: "Your first skin fade: what to ask for", category: "barber", image: "post-first-fade", staff: "mateo-reyes", daysAgo: 24,
    excerpt: "Low, mid or high? A barber's plain guide to saying what you want and getting it.",
    body: "Most fade disappointments come down to words. You say short, your barber hears something else. Here's how to be clear.\n\n## Start with where it begins\n\nA **low fade** drops around the ears and neckline and is the safest first choice. A **mid fade** starts near the temple. A **high fade** goes above it and shows more scalp, so it makes more of a statement.\n\n## Then say how short\n\nA skin fade goes down to bare skin at the bottom. If that feels like too much, ask for a grade one or a taper. You can always go shorter next time.\n\n## Talk about the top\n\nSay how you wear it: forward, back, messy, curly. Tell your barber how long you spend on it in the morning. If the answer is zero minutes, that's useful.\n\n## Bring one photo\n\nOne good photo of someone with similar hair is worth more than ten of someone with different hair.\n\n## How to keep it sharp\n\n- Book every two to three weeks\n- Wash the scalp gently for the first day\n- Use SPF on the faded area in summer\n\nNot sure? Ask in the chair. We'd much rather spend five minutes talking than ten minutes fixing.",
  },
  {
    slug: "simple-curl-routine", title: "A curl routine with three products, not thirteen", category: "hair", image: "post-curl-routine", staff: "dalia-amrani", daysAgo: 41,
    excerpt: "Cleanser, conditioner, gel. How to use them well before you buy anything else.",
    body: "If your bathroom shelf is full and your curls still aren't doing what you want, the problem is rarely a missing product. It's usually water, technique or a trim.\n\n## Cleanse the scalp\n\nCurls need clean roots. Shampoo once a week, or more often if you train or live somewhere humid. Massage with your fingertips and let the lather run through the lengths.\n\n## Condition with plenty of water\n\nApply conditioner to very wet hair, then detangle from the ends upwards with your fingers or a wide-tooth comb. It should feel slippery. If it doesn't, add water before you add more conditioner.\n\n## Set with gel\n\nWork gel through soaking wet hair in sections, scrunch, then leave it alone. A crispy cast is a good sign. Once the hair is completely dry, scrunch it out with your hands.\n\n## Three mistakes we see every week\n\n- Applying product to damp hair instead of wet hair\n- Touching curls while they dry\n- Going a year without a shape\n\nTry this for four washes before you judge it. Then come and see us and we'll adjust it to your hair.",
  },
  {
    slug: "dry-winter-scalp", title: "Why your scalp gets itchy in winter, and what helps", category: "hair", image: "post-winter-scalp", staff: "ines-marchetti", daysAgo: 58,
    excerpt: "Central heating, hot showers and wool hats. Simple fixes to try before you panic.",
    body: "Every December we see the same thing at the basin: tight, flaky, slightly cross scalps. Cold air outside and dry air inside pull water out of your skin, and your scalp is skin.\n\n## Turn the shower down\n\nHot water strips the oils that keep your scalp comfortable. Warm is enough to get hair clean.\n\n## Work out if it's dryness or dandruff\n\nDry flakes are small and white and fall easily. Dandruff tends to be larger, yellower and a little oily, and it responds to an anti-dandruff shampoo rather than to moisturising. Treating the wrong one is why so many people feel stuck.\n\n## Be gentle\n\n- Massage with fingertips, never nails\n- Rinse for longer than you think you need to\n- Wash your hat as often as your scarf\n\n## When to see a professional\n\nIf it's sore, weeping, losing hair in patches or hasn't settled after a month, see a pharmacist or GP. We'll always tell you if we notice something that isn't ours to treat.",
  },
  {
    slug: "brow-shape-guide", title: "Leave your brows alone for six weeks. Then read this.", category: "beauty", image: "post-brow-guide", staff: "yuna-park", daysAgo: 73,
    excerpt: "How brow mapping works, and why growing them out first gives you a better shape.",
    body: "The best thing you can do before a brow appointment is nothing. Six weeks without tweezers gives us something to work with.\n\n## The three points we measure\n\nHold a pencil against the side of your nose.\n\n- Straight up marks where the brow should start\n- Through the centre of your pupil marks the highest point of the arch\n- Past the outer corner of your eye marks where the tail should end\n\nFaces aren't symmetrical and brows shouldn't be either. We aim for sisters, not twins.\n\n## Choosing a tint\n\nOne or two shades lighter than dark hair, one shade deeper than fair hair. Tint fades over three to four weeks, so it's a low-risk way to try a fuller look.\n\n## Between appointments\n\nOnly remove hairs that are clearly outside the shape, in daylight, in a normal mirror. Magnifying mirrors have a lot to answer for.",
  },
];
