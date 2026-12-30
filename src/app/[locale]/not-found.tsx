import { PublicShell } from "@/views/app-shell/public-shell";
import { getNotFoundMetadata } from "@/views/not-found/not-found-metadata";
import { NotFoundPage } from "@/views/not-found/not-found-page";

export function generateMetadata() {
  return getNotFoundMetadata();
}

// Only the root not-found sets its title, so it can't sit in a route group
export default function NotFound() {
  return (
    <PublicShell>
      <NotFoundPage />
    </PublicShell>
  );
}
