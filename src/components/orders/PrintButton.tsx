"use client";

import { Button } from "@/components/primitives";
import { useT } from "@/i18n/client";

/** Opens the browser's print dialog (save as PDF from there). */
export function PrintButton() {
  const t = useT();
  return (
    <Button type="button" variant="secondary" onClick={() => window.print()}>
      {t("Print or save as PDF")}
    </Button>
  );
}
