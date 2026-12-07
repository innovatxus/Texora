"use client";

import { useState } from "react";
import { Button } from "@/components/primitives";
import { translateToArabicAction } from "@/lib/admin/ops-actions";
import { useT } from "@/i18n/client";

/**
 * "Translate to Arabic": the AI translates the shop's content and products
 * that have no Arabic yet. Products go in batches; run it again until none
 * are left. New copy is translated automatically when it's saved.
 */
export function TranslateToArabic() {
  const t = useT();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const run = async () => {
    setPending(true);
    setMessage(null);
    const result = await translateToArabicAction({});
    setPending(false);
    if (!result.ok) {
      setMessage(result.error.message);
      return;
    }
    const { content, products } = result.data;
    setMessage(
      [
        `${content.added} content texts translated.`,
        `${products.translated} products translated`,
        products.remaining > 0
          ? `, ${products.remaining} still to go: run it again.`
          : ", none left.",
        products.failed > 0
          ? ` ${products.failed} couldn't be translated; they'll be tried next time.`
          : "",
      ].join(""),
    );
  };

  return (
    <section className="flex flex-col gap-3 border border-line bg-surface p-4 text-sm">
      <h2 className="font-medium">{t("Arabic")}</h2>
      <p className="text-ink-soft">
        {t(
          "Shoppers who browse in Arabic see the AI's translation of your pages, categories and products. New copy is translated when you save it; this translates anything older that has no Arabic yet.",
        )}
      </p>
      <Button
        type="button"
        variant="secondary"
        onClick={() => void run()}
        loading={pending}
        className="self-start"
      >
        {t("Translate to Arabic")}
      </Button>
      {message && (
        <p role="status" className="text-ink-soft">
          {message}
        </p>
      )}
    </section>
  );
}
