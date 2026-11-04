/**
 * Adds categories that are new in scripts/store/catalog-definitions.ts (such as
 * Sweatshirts & hoodies) to a live project. Creates missing ones only: nothing
 * that already exists is changed.
 *
 *   npm run store:categories
 */
import { loadEnvConfig } from "@next/env";
import { cert, initializeApp } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import { buildCategories } from "./store/structure";

async function main() {
  loadEnvConfig(process.cwd());
  const projectId = process.env.FIREBASE_PROJECT_ID ?? "";
  const raw = process.env.FIREBASE_SERVICE_ACCOUNT;
  if (!projectId || !raw) {
    throw new Error("FIREBASE_PROJECT_ID and FIREBASE_SERVICE_ACCOUNT must be set in .env.local.");
  }
  const account = JSON.parse(Buffer.from(raw, "base64").toString("utf8")) as {
    project_id: string;
    client_email: string;
    private_key: string;
  };
  if (account.project_id !== projectId) {
    throw new Error(`The service account is for ${account.project_id}, not ${projectId}.`);
  }
  initializeApp({
    projectId,
    credential: cert({
      projectId,
      clientEmail: account.client_email,
      privateKey: account.private_key,
    }),
  });
  const db = getFirestore();
  const added: string[] = [];
  for (const { id, ...category } of buildCategories()) {
    const ref = db.collection("categories").doc(id);
    try {
      await ref.create(category);
      added.push(id);
    } catch (error) {
      // ALREADY_EXISTS: keep what's there.
      if ((error as { code?: number }).code !== 6) throw error;
    }
  }
  console.log(
    added.length ? `Added: ${added.join(", ")}` : "No new categories: everything is already there.",
  );
}

main()
  .then(() => process.exit(0))
  .catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  });
