import { deleteOldOutboxEmails } from "@/shared/email/outbox";
import { isCronRequest } from "@/shared/lib/cron-request";

export async function GET(request: Request) {
  if (!isCronRequest(request)) return new Response(null, { status: 401 });

  await deleteOldOutboxEmails();
  return new Response(null, { status: 204 });
}
