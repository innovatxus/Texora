/**
 * Texora's partners: services merchants can use alongside selling on
 * Texora. Each one has a page at /partners/{slug}.
 */
export interface Partner {
  slug: string;
  name: string;
  /** What they do, in a few words. */
  service: string;
  /** One sentence for the partners list. */
  summary: string;
  /** The partner page, one paragraph each. */
  about: readonly string[];
  /** What merchants can do with them. */
  offers: readonly string[];
  /** Who publishes the app, as the stores show it. */
  publisher: string;
  /** Where to get their app; a store is left out until the app is listed there. */
  apps: { appStore?: string; googlePlay?: string };
}

export const PARTNERS: readonly Partner[] = [
  {
    slug: "shot-studio",
    name: "Shot Studio",
    service: "AI product photography",
    summary: "Studio-quality product photos from your phone, made with AI.",
    about: [
      "Shot Studio is Texora's product photography partner: an AI photo studio app for people who sell online. Take a photo of your product with your phone and turn it into a clean, professional shot ready for your listing.",
      "Clear, well-lit photos help shoppers choose with confidence. Make your photos in Shot Studio, then add them to your products in the Texora merchant portal.",
    ],
    offers: [
      "Background removal and clean studio-white backgrounds",
      "Ghost mannequin and virtual model shots for clothing",
      "Object removal, backdrops and natural shadows",
      "Photos ready to add to your Texora listings",
    ],
    publisher: "Innovatx Technologies",
    apps: {
      googlePlay: "https://play.google.com/store/apps/details?id=com.iktechsol.shotstudio",
    },
  },
];

/** A partner by its page address, or undefined. */
export function partnerBySlug(slug: string): Partner | undefined {
  return PARTNERS.find((p) => p.slug === slug);
}
