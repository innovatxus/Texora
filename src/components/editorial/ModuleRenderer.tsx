import { Fragment, Suspense, type ReactNode } from "react";
import { getSession } from "@/lib/auth/session";
import type { CmsModule } from "@/lib/cms/modules";
import { getUserProfile } from "@/lib/data/admin-records";
import { CampaignDiptych } from "./CampaignDiptych";
import { CategoryTiles, PromoStrip, SplitFeature, StoryBlock } from "./EditorialBlocks";
import { HeroBanner } from "./HeroBanner";
import { LookbookGrid, ShopTheLook } from "./Lookbook";
import { ProductCarousel } from "./ProductCarousel";

function renderModule(module: CmsModule, index: number): ReactNode {
  switch (module.type) {
    case "hero":
      return <HeroBanner {...module.data} priority={index === 0} />;
    case "promoStrip":
      return <PromoStrip {...module.data} />;
    case "categoryTiles":
      return <CategoryTiles {...module.data} />;
    case "productCarousel":
      return <ProductCarousel {...module.data} />;
    case "splitFeature":
      return <SplitFeature {...module.data} />;
    case "storyBlock":
      return <StoryBlock {...module.data} />;
    case "lookbookGrid":
      return <LookbookGrid {...module.data} />;
    case "shopTheLook":
      return <ShopTheLook {...module.data} />;
    case "campaignDiptych":
      return <CampaignDiptych {...module.data} />;
  }
}

const PUBLIC = new Set(["everyone", "guest"]);

/**
 * Shows member- or tier-targeted modules only to matching visitors. Reads the
 * session, so it streams in behind Suspense and never blocks the static shell.
 */
async function AudienceGate({
  audience,
  children,
}: {
  audience: readonly string[];
  children: ReactNode;
}) {
  const session = await getSession();
  if (!session || session.role === "guest") return null;
  if (audience.includes("member")) return children;
  const tier = (await getUserProfile(session.uid))?.loyalty?.tier;
  return tier && audience.includes(tier) ? children : null;
}

/**
 * Renders a CMS page's modules in order. `slot` places extra content (such
 * as a personalised row) just before the module at that index.
 */
export function ModuleRenderer({
  modules,
  slot,
}: {
  modules: readonly CmsModule[];
  slot?: { index: number; content: ReactNode };
}) {
  return (
    <>
      {modules.map((module, index) => {
        const content = renderModule(module, index);
        const before = slot?.index === index ? slot.content : null;
        if (module.audience.some((a) => PUBLIC.has(a))) {
          return (
            <Fragment key={module.id}>
              {before}
              <div>{content}</div>
            </Fragment>
          );
        }
        return (
          <Fragment key={module.id}>
            {before}
            <Suspense fallback={null}>
              <AudienceGate audience={module.audience}>{content}</AudienceGate>
            </Suspense>
          </Fragment>
        );
      })}
      {slot && slot.index >= modules.length && slot.content}
    </>
  );
}
