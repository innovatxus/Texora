import { describe, expect, it } from "vitest";
import { INDEXNOW_KEY, indexNowBody } from "./indexnow-body";

describe("IndexNow", () => {
  it("announces each page in English and Arabic with the site's key", () => {
    const body = indexNowBody("https://www.texora.io", [
      "/product/linen-shirt",
      "/product/linen-shirt",
    ]);
    expect(body).toEqual({
      host: "www.texora.io",
      key: INDEXNOW_KEY,
      keyLocation: `https://www.texora.io/${INDEXNOW_KEY}.txt`,
      urlList: [
        "https://www.texora.io/product/linen-shirt",
        "https://www.texora.io/ar/product/linen-shirt",
      ],
    });
  });
});
