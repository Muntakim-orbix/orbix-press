// ============================================================================
// FREE STOCK PHOTO LIBRARY
// All photos are from Unsplash (https://unsplash.com/license): free for
// commercial and print use, no attribution required. Files are self-hosted in
// /public/images/library — `src` is the 1280px print-proof copy, `thumb` is a
// 400px crop for pickers. `unsplashId` points back to the original upload.
// ============================================================================

export type ImageCategory =
  | "Café & Food"
  | "Business & Tech"
  | "Malaysia & City"
  | "Property & Interior"
  | "Travel & Nature"
  | "Health & Legal"
  | "Minimal";

export interface LibraryImage {
  id: string;
  src: string;
  thumb: string;
  alt: string;
  category: ImageCategory;
  unsplashId: string;
}

const img = (
  id: string,
  category: ImageCategory,
  alt: string,
  unsplashId: string
): LibraryImage => ({
  id,
  src: `/images/library/${id}.jpg`,
  thumb: `/images/library/${id}-thumb.jpg`,
  alt,
  category,
  unsplashId,
});

export const IMAGE_LIBRARY: LibraryImage[] = [
  img("coffee-beans", "Café & Food", "Roasted coffee beans", "1447933601403-0c6688de566e"),
  img("latte-art", "Café & Food", "Latte art on a café table", "1509042239860-f550ce710b93"),
  img("latte-cheers", "Café & Food", "Friends toasting with lattes", "1495474472287-4d71bcdd2085"),
  img("espresso-portafilter", "Café & Food", "Espresso portafilter and beans", "1511920170033-f8396924c348"),
  img("cafe-interior", "Café & Food", "Bright café interior", "1554118811-1e0d58224f24"),
  img("food-flatlay", "Café & Food", "Shared dishes, top-down", "1504674900247-0877df9cc836"),
  img("restaurant-interior", "Café & Food", "Warm restaurant dining room", "1517248135467-4c7edcad34c4"),

  img("office-window", "Business & Tech", "Minimal office with city view", "1497215728101-856f4ea42174"),
  img("office-corridor", "Business & Tech", "Modern office corridor", "1497366216548-37526070297c"),
  img("laptop-desk", "Business & Tech", "Laptop on a white desk", "1498050108023-c5249f4df085"),
  img("laptop-glow", "Business & Tech", "Laptop glowing in the dark", "1531297484001-80022131f5a1"),
  img("circuit-board", "Business & Tech", "Circuit board close-up", "1518770660439-4636190af475"),
  img("circuit-blue", "Business & Tech", "Blue-lit circuit pattern", "1550751827-4bd374c3f58b"),
  img("team-meeting", "Business & Tech", "Team meeting around a table", "1542744173-8e7e53415bb0"),
  img("conference-audience", "Business & Tech", "Conference audience", "1540575467063-178a50c2df87"),
  img("glass-towers", "Business & Tech", "Glass towers from below", "1486406146926-c627a92ad1ab"),
  img("curved-architecture", "Business & Tech", "Curved blue facade", "1518005020951-eccb494ad742"),

  img("kl-skyline", "Malaysia & City", "Kuala Lumpur skyline at dusk", "1596422846543-75c6fc197f07"),
  img("klcc-aerial", "Malaysia & City", "Petronas Twin Towers from above", "1508062878650-88b52897f298"),
  img("city-aerial", "Malaysia & City", "City skyline aerial", "1477959858617-67f85cf4f1df"),

  img("modern-house", "Property & Interior", "Modern house at twilight", "1600585154340-be6161a56a0c"),
  img("villa-pool", "Property & Interior", "Villa with swimming pool", "1564013799919-ab600027ffc6"),
  img("living-room", "Property & Interior", "Bright modern living room", "1600607687939-ce8a6c25118c"),
  img("yellow-chair", "Property & Interior", "Yellow armchair, minimal room", "1586023492125-27b2c045efd7"),
  img("hotel-bedroom", "Property & Interior", "Classic hotel bedroom", "1505693416388-ac5ce068fe85"),

  img("tropical-resort", "Travel & Nature", "Tropical resort pool", "1520250497591-112f2f40a3f4"),
  img("resort-deck", "Travel & Nature", "Resort deck and loungers", "1566073771259-6a8506099945"),
  img("beach-sunset", "Travel & Nature", "Beach at sunset", "1507525428034-b723cf961d3e"),
  img("lake-mountains", "Travel & Nature", "Lake house below mountains", "1470770841072-f978cf4d019e"),
  img("sea-of-clouds", "Travel & Nature", "Mountains above the clouds", "1506905925346-21bda4d32df4"),
  img("forest-path", "Travel & Nature", "Sunlit forest path", "1441974231531-c6227db76b6e"),
  img("waterfall", "Travel & Nature", "Waterfall in the rainforest", "1433086966358-54859d0ed716"),
  img("golden-flowers", "Travel & Nature", "Golden flowers, blue sky", "1490750967868-88aa4486c946"),
  img("wildflowers", "Travel & Nature", "Wildflower meadow", "1465146344425-f00d5f5c8f07"),
  img("ocean-wave", "Travel & Nature", "Ocean wave at dusk", "1559827260-dc66d52bef19"),
  img("night-sky", "Travel & Nature", "Milky Way over mountains", "1519681393784-d120267933ba"),

  img("hospital-reception", "Health & Legal", "Clean hospital reception", "1519494026892-80bbd2d6fd0d"),
  img("doctor", "Health & Legal", "Doctor with stethoscope", "1576091160399-112ba8d25d1d"),
  img("lady-justice", "Health & Legal", "Lady Justice statue", "1589829545856-d10d557cf95f"),
  img("law-library", "Health & Legal", "Law library shelves", "1505664194779-8beaceb93744"),

  img("plant-minimal", "Minimal", "Single plant on white", "1501004318641-b39e6451bec6"),
  img("yellow-headphones", "Minimal", "Headphones on yellow", "1505740420928-5e560c06d30e"),
];

export const IMAGE_CATEGORIES: ImageCategory[] = Array.from(
  new Set(IMAGE_LIBRARY.map((i) => i.category))
);

/** Shorthand for templates: photo("kl-skyline") → "/images/library/kl-skyline.jpg" */
export const photo = (id: string) => `/images/library/${id}.jpg`;
