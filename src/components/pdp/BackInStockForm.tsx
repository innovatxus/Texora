"use client";

import { useId, useState, type FormEvent } from "react";
import { CheckIcon } from "@/components/icons";
import { Button, Input } from "@/components/primitives";
import { notifyBackInStock } from "@/lib/catalog/pdp-actions";
import { useT } from "@/i18n/client";

/** Shown when a crossed-out size is selected: email me when it's back. */
export function BackInStockForm({
  productId,
  sku,
  size,
}: {
  productId: string;
  sku: string;
  size: string;
}) {
  const t = useT();
  const id = useId();
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [state, setState] = useState<"idle" | "pending" | "done">("idle");

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setState("pending");
    const result = await notifyBackInStock({ email, productId, sku });
    if (result.ok) {
      setState("done");
      return;
    }
    setState("idle");
    setError(result.error.fieldErrors?.email?.[0] ?? result.error.message);
  };

  if (state === "done") {
    return (
      <p role="status" className="flex items-center gap-2 bg-surface-muted p-4 text-sm">
        <CheckIcon /> {t("We'll email you when size {x} is back.", { x: size.replace("x", " × ") })}
      </p>
    );
  }

  return (
    <form onSubmit={onSubmit} noValidate className="bg-surface-muted p-4">
      <p className="text-sm">
        {t("Size {x} is out of stock. Get an email when it's back.", {
          x: size.replace("x", " × "),
        })}
      </p>
      <div className="mt-3 flex items-start gap-2">
        <Input
          id={id}
          label={t("Email address")}
          hideLabel
          type="email"
          autoComplete="email"
          placeholder={t("Email address")}
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          error={error ?? undefined}
          className="flex-1"
        />
        <Button type="submit" loading={state === "pending"}>
          {t("Notify me")}
        </Button>
      </div>
    </form>
  );
}
