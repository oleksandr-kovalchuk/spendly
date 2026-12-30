import { notFound } from "next/navigation";

import { getNotFoundMetadata } from "@/views/not-found/not-found-metadata";

// Next 16.5 sometimes keeps this title instead of not-found.tsx's
export function generateMetadata() {
  return getNotFoundMetadata();
}

// Prerendered, so the response keeps status 404
export default function Page() {
  notFound();
}
