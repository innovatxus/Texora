import type { Catalogue } from "../translate";
import { admin } from "./admin";
import { analytics } from "./analytics";
import { components } from "./components";
import { cosmetics } from "./cosmetics";
import { data } from "./data";
import { editor } from "./editor";
import { help } from "./help";
import { merchant } from "./merchant";
import { merchantMessages } from "./merchant-messages";
import { messages } from "./messages";
import { pages } from "./pages";
import { shop } from "./shop";

/**
 * Egyptian Arabic for the site, keyed by the English text. Each area keeps
 * its own file; catalogue.test.ts checks every `t("…")` in the shop has an entry.
 */
export const ar: Catalogue = {
  // First, so an existing wording elsewhere wins for shared words.
  ...analytics,
  ...cosmetics,
  ...data,
  ...help,
  ...messages,
  ...merchant,
  ...admin,
  ...merchantMessages,
  ...editor,
  ...components,
  ...shop,
  ...pages,
};
