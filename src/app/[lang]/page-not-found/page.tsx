import { notFound } from "next/navigation";

/** Where the proxy sends unknown URLs, so they get the branded 404 in their language. */
export default function Page() {
  notFound();
}
