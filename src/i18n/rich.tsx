import { Fragment, type ReactNode } from "react";

/**
 * A translated sentence with elements inside it (a link, bold text), placed
 * where each language puts them: `rich(t("Send it to {email} by {date}."), { email, date })`.
 * t() leaves placeholders it has no value for, so the elements fill them here.
 */
export function rich(text: string, parts: Readonly<Record<string, ReactNode>>): ReactNode {
  return text.split(/(\{\w+\})/g).map((piece, i) => {
    const name = /^\{(\w+)\}$/.exec(piece)?.[1];
    return <Fragment key={i}>{name && name in parts ? parts[name] : piece}</Fragment>;
  });
}
