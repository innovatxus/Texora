"use client";

import { useState } from "react";
import { Modal } from "@/components/feedback/Modal";
import type { SizeGuide } from "@/config/size-guides";
import { HowToMeasure, SizeGuideTable } from "./SizeGuideContent";
import { useT } from "@/i18n/client";

/** "Size guide" link that opens the measurements table in a modal. */
export function SizeGuideModal({ guide }: { guide: SizeGuide }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="text-sm underline underline-offset-4 hover:text-accent"
      >
        {t("Size guide")}
      </button>
      <Modal
        open={open}
        onOpenChange={setOpen}
        title={t("Size guide")}
        description={t(guide.title)}
        className="max-w-3xl"
      >
        <SizeGuideTable guide={guide} />
        <HowToMeasure />
      </Modal>
    </>
  );
}
