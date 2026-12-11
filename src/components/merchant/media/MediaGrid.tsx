"use client";

import Image from "next/image";
import { skipOptimizer } from "@/lib/media/optimizer";
import { useState, type DragEvent } from "react";
import { cn } from "@/lib/utils/cn";
import { useT } from "@/i18n/client";

export interface GridImage {
  mediaId: string;
  url: string;
  alt: string;
  width: number;
  height: number;
  blurDataURL?: string;
}

/** Moves an item from one index to another; pure, so reorders are predictable and testable. */
export function moveItem<T>(items: readonly T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= items.length || to >= items.length) {
    return [...items];
  }
  const next = [...items];
  const [moved] = next.splice(from, 1);
  if (moved !== undefined) next.splice(to, 0, moved);
  return next;
}

const ROLE_LABELS = ["Main", "Hover"];

/** The four photos every product should have, in order. */
export const PHOTO_SLOTS = [
  { title: "Main photo", hint: "Front, on a plain background" },
  { title: "Back or hover", hint: "Shown when shoppers hover" },
  { title: "Detail", hint: "Fabric, print or trim close up" },
  { title: "Styled", hint: "Worn or styled in a look" },
] as const;

export interface PendingImage {
  id: string;
  previewUrl?: string | undefined;
  fileName: string;
  /** 0–1 while uploading; undefined while it's being processed. */
  progress?: number | undefined;
  /** Why it couldn't be used; the card shows it with a way to remove the photo. */
  error?: string | undefined;
}

/**
 * Ordered images: drag to reorder, or use Move earlier / Move later (every
 * drag has a button equivalent). The first is the main image, the second
 * shows on hover. Reorders are applied optimistically by the parent.
 */
export function MediaGrid({
  images,
  onReorder,
  onRemove,
  label,
  pending = [],
  pickerId,
  onDismiss,
}: {
  images: readonly GridImage[];
  onReorder: (next: GridImage[]) => void;
  onRemove: (mediaId: string) => void;
  label: string;
  /** Photos still uploading, shown in the next cards with a local preview. */
  pending?: readonly PendingImage[];
  /** The uploader's file input: empty cards open it. Without it, empty cards aren't shown. */
  pickerId?: string;
  /** Removes a photo that couldn't be uploaded. */
  onDismiss?: (id: string) => void;
}) {
  const t = useT();
  const [dragIndex, setDragIndex] = useState<number | null>(null);
  const [announcement, setAnnouncement] = useState("");

  const move = (from: number, to: number) => {
    const next = moveItem(images, from, to);
    onReorder(next);
    setAnnouncement(
      t("Moved to position {value1} of {length}", { value1: to + 1, length: images.length }),
    );
  };

  const onDrop = (event: DragEvent, to: number) => {
    event.preventDefault();
    if (dragIndex !== null) move(dragIndex, to);
    setDragIndex(null);
  };

  const filled = images.length + pending.length;
  const empty = pickerId
    ? PHOTO_SLOTS.slice(Math.min(filled, PHOTO_SLOTS.length)).map((slot, i) => ({
        ...slot,
        position: filled + i + 1,
      }))
    : [];
  if (filled === 0 && empty.length === 0) return null;

  return (
    <div>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
      <ol aria-label={label} className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
        {images.map((image, index) => (
          <li
            key={image.mediaId}
            draggable
            onDragStart={() => setDragIndex(index)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => onDrop(e, index)}
            onDragEnd={() => setDragIndex(null)}
            className={cn(
              "flex flex-col gap-2 border border-line bg-surface p-2",
              dragIndex === index && "opacity-50",
            )}
          >
            <div className="relative aspect-[3/4] overflow-hidden bg-surface-muted">
              <Image
                src={image.url}
                unoptimized={skipOptimizer(image.url)}
                alt={image.alt}
                fill
                sizes="(min-width: 1024px) 15vw, 45vw"
                className="object-cover"
                {...(image.blurDataURL
                  ? { placeholder: "blur" as const, blurDataURL: image.blurDataURL }
                  : {})}
              />
              {t(ROLE_LABELS[index]) && (
                <span className="absolute start-1 top-1 bg-ink px-2 py-0.5 text-xs text-surface">
                  {t(ROLE_LABELS[index])}
                </span>
              )}
            </div>
            <div className="grid grid-cols-3 gap-1 text-xs">
              <button
                type="button"
                disabled={index === 0}
                onClick={() => move(index, index - 1)}
                aria-label={t("Move image {value1} earlier", { value1: index + 1 })}
                className="min-h-11 border border-ink-subtle disabled:border-line disabled:text-ink-subtle"
              >
                {t("Earlier")}
              </button>
              <button
                type="button"
                disabled={index === images.length - 1}
                onClick={() => move(index, index + 1)}
                aria-label={t("Move image {value1} later", { value1: index + 1 })}
                className="min-h-11 border border-ink-subtle disabled:border-line disabled:text-ink-subtle"
              >
                {t("Later")}
              </button>
              <button
                type="button"
                onClick={() => onRemove(image.mediaId)}
                aria-label={t("Remove image {value1}", { value1: index + 1 })}
                className="min-h-11 border border-ink-subtle text-sale"
              >
                {t("Remove")}
              </button>
            </div>
          </li>
        ))}
        {pending.map((item) => (
          <li
            key={item.id}
            className={cn(
              "flex flex-col gap-2 border bg-surface p-2",
              item.error ? "border-sale" : "border-line",
            )}
          >
            <div className="relative aspect-[3/4] overflow-hidden bg-surface-muted">
              {item.previewUrl && (
                // A local blob preview: next/image can't optimise object URLs.
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.previewUrl}
                  alt={`${item.fileName}, ${item.error ? "not uploaded" : "uploading"}`}
                  className={cn("size-full object-cover", item.error ? "opacity-40" : "opacity-70")}
                />
              )}
              <span
                className={cn(
                  "absolute inset-x-0 bottom-0 px-2 py-1 text-xs text-surface",
                  item.error ? "bg-sale" : "bg-ink/80",
                )}
              >
                {item.error
                  ? item.error
                  : item.progress === undefined
                    ? t("Processing…")
                    : t("Uploading {value1}%", { value1: Math.round(item.progress * 100) })}
              </span>
            </div>
            {item.error && onDismiss ? (
              <button
                type="button"
                onClick={() => onDismiss(item.id)}
                className="min-h-11 border border-ink-subtle text-xs"
              >
                {t("Remove")}
                <span className="sr-only"> {item.fileName}</span>
              </button>
            ) : (
              <p className="min-h-11 content-center truncate text-xs text-ink-soft">
                {item.fileName}
              </p>
            )}
          </li>
        ))}
        {empty.map((slot) => (
          <li key={slot.title}>
            <label
              htmlFor={pickerId}
              className="flex aspect-[3/4] cursor-pointer flex-col items-center justify-center gap-1 border-2 border-dashed border-ink-subtle bg-surface p-3 text-center hover:border-ink"
            >
              <span aria-hidden="true" className="text-3xl leading-none text-ink-soft">
                +
              </span>
              <span className="text-sm font-medium">
                {slot.position}. {slot.title}
              </span>
              <span className="text-xs text-ink-soft">{slot.hint}</span>
            </label>
          </li>
        ))}
      </ol>
    </div>
  );
}

/** The four photo cards before there's anywhere to upload to (no colour yet). */
export function PhotoSlotsPreview({ note }: { note: string }) {
  const t = useT();
  return (
    <ol
      aria-label={t("Product photos")}
      className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4"
    >
      {PHOTO_SLOTS.map((slot, index) => (
        <li
          key={slot.title}
          className="flex aspect-[3/4] flex-col items-center justify-center gap-1 border-2 border-dashed border-line bg-surface-muted p-3 text-center"
        >
          <span className="text-sm font-medium">
            {index + 1}. {slot.title}
          </span>
          <span className="text-xs text-ink-soft">{slot.hint}</span>
          <span className="mt-2 text-xs text-ink-soft">{note}</span>
        </li>
      ))}
    </ol>
  );
}
