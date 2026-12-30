import { SignOutButton } from "@/features/sign-out/sign-out-button";
import { getCurrentUser } from "@/shared/auth/session";

// The 404 page shows this bar to signed-in users too
export async function SessionSignOut() {
  const user = await getCurrentUser();

  return user ? <SignOutButton /> : null;
}
