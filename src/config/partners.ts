/**
 * Texora's partners: services merchants can use alongside selling on
 * Texora. Each one has a page at /partners/{slug}. Shot Studio's details
 * come from its Google Play and App Store listings (December 2026).
 */
export interface PartnerImage {
  src: string;
  alt: string;
  width: number;
  height: number;
}

export interface Partner {
  slug: string;
  name: string;
  /** What they do, in a few words. */
  service: string;
  /** One sentence for the partners list and the page header. */
  summary: string;
  icon: PartnerImage;
  /** Who publishes the app, as the stores show it. */
  publisher: string;
  /** The partner page, one paragraph each. */
  about: readonly string[];
  screenshots: readonly PartnerImage[];
  /** Everything the app can do, with a line each. */
  tools: ReadonlyArray<{ name: string; text: string }>;
  /** Kinds of business it's made for. */
  categories: readonly string[];
  /** How the partner treats merchants' content. */
  privacy: { title: string; text: string };
  /** Store facts shown in the details list. */
  facts: ReadonlyArray<{ label: string; value: string }>;
  /** Where to get their app; a store is left out until its link is added. */
  apps: { appStore?: string; googlePlay?: string };
  /** What a device needs to install the app, by platform, as the stores state it. */
  requirements: ReadonlyArray<{ platform: string; needs: readonly string[] }>;
}

const SHOT = "/media/partners/shot-studio";
const screenshot = (file: string, alt: string): PartnerImage => ({
  src: `${SHOT}/${file}.webp`,
  alt,
  width: 720,
  height: 1600,
});

export const PARTNERS: readonly Partner[] = [
  {
    slug: "shot-studio",
    name: "Shot Studio",
    service: "AI product photography",
    summary: "Turn phone photos into studio product shots with 23 AI tools.",
    icon: { src: `${SHOT}/icon.webp`, alt: "Shot Studio app icon", width: 256, height: 256 },
    publisher: "Innovatx Technologies",
    about: [
      "Turn ordinary phone photos into professional product images, in seconds.",
      "Shot Studio is an AI photo studio built for people who sell online. Upload a picture, pick one of 23 AI tools, and get a clean, listing-ready image back. No lighting rig, no studio booking, no desktop software, and no design skills needed.",
      "Make your photos in Shot Studio, then add them to your products in the Texora merchant portal. Clear, well-lit photos help shoppers choose with confidence.",
    ],
    screenshots: [
      screenshot("home", "Shot Studio home screen: studio quality, without a studio"),
      screenshot("categories", "Choosing a category, such as fashion or textiles"),
      screenshot("virtual-modeling", "The Virtual Modeling tool with a choice of models"),
      screenshot("fashion-result", "A dress shown on a virtual model"),
    ],
    tools: [
      { name: "Background Remove", text: "Isolate any product on a clean background" },
      { name: "Studio White", text: "Instant white-background shots for marketplaces" },
      { name: "Ghost Mannequin", text: "The invisible-mannequin look for clothing" },
      { name: "Virtual Modeling", text: "Show garments on a model" },
      { name: "Object Erase", text: "Remove clutter and distractions" },
      { name: "Auto Backdrop", text: "Place your product into a new scene" },
      { name: "Room Stage", text: "Furnish and stage an empty room" },
      { name: "Room Declutter", text: "Clear a room without moving anything" },
      { name: "Sky Replace", text: "Swap a dull sky for a bright one" },
      { name: "Twilight Convert", text: "Turn a daytime exterior into a golden-hour shot" },
      { name: "Cast Shadow", text: "Add natural, believable shadows" },
      { name: "Glass Reflection", text: "Control glare on glass and screens" },
      { name: "Reflection Clean", text: "Remove unwanted reflections" },
      { name: "Perspective Fix", text: "Straighten crooked angles" },
      { name: "Wrinkle Smooth", text: "Flatten creases in fabric" },
      { name: "Color Variants", text: "Generate the same product in new colours" },
      { name: "Light and Mood", text: "Restyle the lighting of a shot" },
      { name: "Crowd Blur", text: "Remove bystanders from event photos" },
      { name: "Old Photo Restore", text: "Repair faded and damaged pictures" },
      { name: "Showroom Gen", text: "Build a showroom scene around your product" },
      { name: "Box Mockup", text: "Turn artwork into packaging mockups" },
      { name: "360 Spin", text: "Generate a rotating product view" },
      { name: "PDF Export", text: "Send finished shots straight to a catalogue" },
    ],
    categories: [
      "Fashion and apparel",
      "Textiles",
      "Jewellery",
      "Electronics",
      "Furniture and decor",
      "Beauty and skincare",
      "Food and beverage",
      "Real estate and architecture",
      "Automotive",
      "Antiques",
      "Events and weddings",
      "Cafes and hospitality",
      "Travel",
      "Creators",
    ],
    privacy: {
      title: "Your photos stay yours",
      text: "You keep full ownership of everything you upload, and you own the images Shot Studio generates. Shot Studio never trains its AI models on your uploads unless you switch that on yourself.",
    },
    facts: [
      { label: "Category", value: "Photography" },
      { label: "Price", value: "Free, with in-app purchases" },
      { label: "Content rating", value: "Everyone" },
    ],
    apps: {
      googlePlay: "https://play.google.com/store/apps/details?id=com.iktechsol.shotstudio",
      appStore: "https://apps.apple.com/us/app/shot-studio-ai-photo-editor/id6824968096",
    },
    requirements: [
      {
        platform: "iPhone and iPad",
        needs: ["iOS or iPadOS 15 or later", "About 105 MB of free space"],
      },
      { platform: "Mac", needs: ["macOS 12 or later, on a Mac with an M1 chip or later"] },
      { platform: "Android", needs: ["An Android phone or tablet with Google Play"] },
      { platform: "All devices", needs: ["The app is in English", "Free to download"] },
    ],
  },
];

/** A partner by its page address, or undefined. */
export function partnerBySlug(slug: string): Partner | undefined {
  return PARTNERS.find((p) => p.slug === slug);
}
