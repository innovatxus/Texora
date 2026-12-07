"use client";

import { useEffect, useRef, useState } from "react";
import { Button, Input, Select } from "@/components/primitives";
import { NAMED_COLOURS } from "@/config/colour-names";
import { FocalPointPicker } from "@/components/merchant/media/FocalPointPicker";
import { MediaGrid, PhotoSlotsPreview } from "@/components/merchant/media/MediaGrid";
import { Uploader } from "@/components/merchant/media/Uploader";
import { UploadQueue } from "@/components/merchant/media/UploadQueue";
import { MERCHANT_LIMITS } from "@/config/merchant";
import { addColourChanges, suggestAlt } from "@/lib/merchant/editor";
import type { DraftColor, DraftImage } from "@/lib/validation/merchant";
import { onUploadDone, useUploadStore } from "@/stores/uploads";
import type { SectionProps } from "./types";
import { useT } from "@/i18n/client";

const L = MERCHANT_LIMITS.productImage;

/**
 * Photos per colour: 1–12 images (first = main, second = hover), each with
 * alt text the merchant must confirm, a focal point, reordering with button
 * equivalents, "copy from another colour" and an optional short video. The
 * upload queue keeps going while the merchant moves between sections.
 */
export function MediaSection({ data, update, context, errors }: SectionProps) {
  const t = useT();
  const productName = useRef(data.name);
  useEffect(() => {
    productName.current = data.name;
  }, [data.name]);

  // One listener per colour: finished uploads are appended to that colour.
  const codes = data.colors.map((c) => c.code).join(",");
  useEffect(() => {
    const offs = codes
      .split(",")
      .filter(Boolean)
      .map((code) =>
        onUploadDone(`product:${context.productId}:${code}`, (item) => {
          const result = item.result;
          if (!result) return;
          update((current) => ({
            colors: current.colors.map((color) => {
              if (color.code !== code) return color;
              if (result.kind === "video") {
                return {
                  ...color,
                  video: {
                    mediaId: result.media.id,
                    url: result.url,
                    durationSeconds: result.media.durationSeconds ?? 1,
                  },
                };
              }
              if (color.images.length >= L.maxPerColor) return color;
              const image: DraftImage = {
                ...result.image,
                alt: suggestAlt(productName.current, color.name, color.images.length),
                altConfirmed: false,
              };
              return { ...color, images: [...color.images, image] };
            }),
          }));
        }),
      );
    return () => offs.forEach((off) => off());
  }, [codes, context.productId, update]);

  const uploads = useUploadStore((s) => s.items);
  const removeUpload = useUploadStore((s) => s.remove);

  const patchColor = (code: string, patch: (c: DraftColor) => Partial<DraftColor>) =>
    update((current) => ({
      colors: current.colors.map((c) => (c.code === code ? { ...c, ...patch(c) } : c)),
    }));

  if (data.colors.length === 0) {
    return <FirstColour data={data} update={update} />;
  }

  return (
    <div className="flex flex-col gap-10">
      {data.colors.map((color) => {
        const ownerKey = `product:${context.productId}:${color.code}`;
        const others = data.colors.filter((c) => c.code !== color.code && c.images.length > 0);
        const pickerId = `photos-${color.code}`;
        const pending = uploads
          .filter(
            (u) =>
              u.ownerKey === ownerKey &&
              u.kind === "productImage" &&
              (u.status === "checking" ||
                u.status === "uploading" ||
                u.status === "processing" ||
                u.status === "error"),
          )
          .map((u) => ({
            id: u.id,
            previewUrl: u.previewUrl,
            fileName: u.fileName,
            progress: u.status === "processing" ? undefined : u.progress,
            error:
              u.status === "error" ? (u.error ?? t("This photo couldn't be uploaded.")) : undefined,
          }));
        return (
          <section
            key={color.code}
            id={`field-media-${color.code}`}
            tabIndex={-1}
            aria-labelledby={`media-${color.code}`}
            className="flex flex-col gap-4"
          >
            <h3 id={`media-${color.code}`} className="flex items-center gap-3 font-medium">
              <span
                aria-hidden="true"
                className="size-5 border border-line"
                style={{ background: color.swatch }}
              />
              {color.name || t("Unnamed colour")} · {color.images.length}/{L.maxPerColor}{" "}
              {t("photos")}
            </h3>
            {errors[`field-media-${color.code}`] && (
              <p className="text-sm text-sale">{errors[`field-media-${color.code}`]}</p>
            )}

            <MediaGrid
              label={t("{name} photos", { name: color.name })}
              images={color.images}
              pending={pending}
              onDismiss={removeUpload}
              {...(color.images.length < L.maxPerColor ? { pickerId } : {})}
              onReorder={(next) =>
                patchColor(color.code, () => ({
                  images: next.map(
                    (g) => color.images.find((i) => i.mediaId === g.mediaId) as DraftImage,
                  ),
                }))
              }
              onRemove={(mediaId) =>
                patchColor(color.code, (c) => ({
                  images: c.images.filter((i) => i.mediaId !== mediaId),
                }))
              }
            />

            {color.images.length > 0 && (
              <details className="border border-line bg-surface p-3">
                <summary className="min-h-11 cursor-pointer content-center font-medium">
                  {t("Alt text and focal points")}
                  {color.images.some((i) => !i.altConfirmed) && (
                    <span className="ms-2 text-sm font-normal text-sale">
                      {t("{altConfirmed} to check", {
                        altConfirmed: color.images.filter((i) => !i.altConfirmed).length,
                      })}
                    </span>
                  )}
                </summary>
                <ol className="mt-3 flex flex-col gap-6">
                  {color.images.map((image, index) => (
                    <li key={image.mediaId} className="grid gap-4 sm:grid-cols-[12rem_1fr]">
                      <FocalPointPicker
                        src={image.url}
                        width={image.width}
                        height={image.height}
                        value={image.focal ?? { x: 0.5, y: 0.5 }}
                        onChange={(focal) =>
                          patchColor(color.code, (c) => ({
                            images: c.images.map((i) =>
                              i.mediaId === image.mediaId ? { ...i, focal } : i,
                            ),
                          }))
                        }
                        label={t("Focal point, image {value1}", { value1: index + 1 })}
                      />
                      <div className="flex flex-col gap-3">
                        <Input
                          label={t("Alt text, image {value1}", { value1: index + 1 })}
                          maxLength={200}
                          hint={
                            image.altConfirmed
                              ? t("Describes the photo for people using screen readers.")
                              : t("Check this description — confirm or edit it.")
                          }
                          value={image.alt}
                          error={image.alt.trim() ? undefined : "Add a short description"}
                          onChange={(e) =>
                            patchColor(color.code, (c) => ({
                              images: c.images.map((i) =>
                                i.mediaId === image.mediaId
                                  ? { ...i, alt: e.target.value, altConfirmed: true }
                                  : i,
                              ),
                            }))
                          }
                        />
                        <label className="flex min-h-11 items-center gap-2 text-sm">
                          <input
                            type="checkbox"
                            className="size-5 accent-ink"
                            checked={image.altConfirmed}
                            onChange={(e) =>
                              patchColor(color.code, (c) => ({
                                images: c.images.map((i) =>
                                  i.mediaId === image.mediaId
                                    ? { ...i, altConfirmed: e.target.checked }
                                    : i,
                                ),
                              }))
                            }
                          />
                          {t("This description is right")}
                        </label>
                      </div>
                    </li>
                  ))}
                </ol>
              </details>
            )}

            {color.images.length < L.maxPerColor && (
              <Uploader
                kind="productImage"
                shopId={context.shop.id}
                ownerKey={ownerKey}
                inputId={pickerId}
                multiple
                instructions={`Add 1–${L.maxPerColor} photos of ${color.name || "this colour"}. 3:4 portrait works best, up to 15 MB.`}
              />
            )}
            <UploadQueue ownerKey={ownerKey} />

            {others.length > 0 && (
              <Select
                label={t("Copy images from another colour")}
                placeholder={t("Choose a colour")}
                options={others.map((c) => ({
                  value: c.code,
                  label: `${c.name} (${c.images.length})`,
                }))}
                value=""
                onChange={(e) => {
                  const source = data.colors.find((c) => c.code === e.target.value);
                  if (!source) return;
                  patchColor(color.code, (c) => ({
                    images: [
                      ...c.images,
                      ...source.images
                        .filter((i) => !c.images.some((x) => x.mediaId === i.mediaId))
                        .map((i, n) => ({
                          ...i,
                          alt: suggestAlt(data.name, c.name, c.images.length + n),
                          altConfirmed: false,
                        })),
                    ].slice(0, L.maxPerColor),
                  }));
                }}
              />
            )}

            <div className="flex flex-col gap-2">
              <p className="text-sm font-medium">{t("Video (optional, up to 30 seconds)")}</p>
              {color.video ? (
                <div className="flex flex-wrap items-center gap-4">
                  <a
                    href={color.video.url}
                    target="_blank"
                    rel="noreferrer"
                    className="min-h-11 content-center text-sm underline underline-offset-4"
                  >
                    {t("Watch video (")}
                    {Math.round(color.video.durationSeconds)}s)
                    <span className="sr-only">
                      {" "}
                      {t("for")} {color.name}
                      {t(", opens in a new tab")}
                    </span>
                  </a>
                  <button
                    type="button"
                    onClick={() => patchColor(color.code, () => ({ video: undefined }))}
                    className="min-h-11 text-sm underline underline-offset-4"
                  >
                    {t("Remove video")}
                    <span className="sr-only"> {t("for {name}", { name: color.name })}</span>
                  </button>
                </div>
              ) : (
                <Uploader
                  kind="productVideo"
                  shopId={context.shop.id}
                  ownerKey={ownerKey}
                  instructions="MP4 or WebM, up to 30 seconds and 100 MB."
                />
              )}
            </div>
          </section>
        );
      })}
    </div>
  );
}

/**
 * Photos belong to a colour, so before the first one there's a quick choice
 * of which colour the photos show; the photo cards appear once it's picked.
 */
function FirstColour({ data, update }: Pick<SectionProps, "data" | "update">) {
  const t = useT();
  const [name, setName] = useState("");
  const add = (typed: string) => {
    const changes = addColourChanges(data, typed);
    if (changes) update(changes);
  };
  return (
    <div className="flex flex-col gap-4">
      <PhotoSlotsPreview note={t("Choose the colour first")} />
      <fieldset className="flex flex-col gap-3">
        <legend className="mb-1 text-sm font-medium">{t("Which colour are these photos?")}</legend>
        <ul className="flex flex-wrap gap-2">
          {NAMED_COLOURS.slice(0, 16).map((q) => (
            <li key={q.name}>
              <button
                type="button"
                onClick={() => add(q.name)}
                className="flex min-h-11 items-center gap-2 border border-ink-subtle bg-surface px-3 text-sm hover:border-ink"
              >
                <span
                  aria-hidden="true"
                  className="size-5 border border-ink-subtle"
                  style={{ background: q.hex }}
                />
                <span className="sr-only">{t("Photos in")} </span>
                {q.name}
              </button>
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap items-end gap-3">
          <Input
            label={t("Another colour")}
            placeholder={t("e.g. Dusty Rose")}
            className="min-w-48"
            maxLength={40}
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                add(name);
              }
            }}
          />
          <Button type="button" variant="secondary" onClick={() => add(name)}>
            {t("Use this colour")}
          </Button>
        </div>
        <p className="text-xs text-ink-soft">{t("You can add more colours in Options.")}</p>
      </fieldset>
    </div>
  );
}
