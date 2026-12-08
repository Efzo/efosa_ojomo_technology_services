import { z } from "zod";
import { createService, deleteService, updateService } from "@/app/actions/cms";

const requestSchema = z.discriminatedUnion("operation", [
  z.object({ operation: z.literal("create"), service: z.unknown() }),
  z.object({ operation: z.literal("update"), service: z.unknown() }),
  z.object({ operation: z.literal("delete"), id: z.string().min(1) }),
]);

function failure(message: string, status: number) {
  return Response.json({ success: false, message }, { status });
}

export async function POST(request: Request) {
  const url = new URL(request.url);
  const host = request.headers.get("host") ?? url.host;
  if (request.headers.get("origin") !== `${url.protocol}//${host}`) {
    return failure("Open the Service Pages editor directly before saving.", 403);
  }
  if (request.headers.get("content-type")?.split(";")[0]?.trim() !== "application/json") {
    return failure("The service request must be JSON.", 415);
  }
  const parsed = requestSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return failure("The service request is invalid.", 400);

  const input = parsed.data;
  try {
    switch (input.operation) {
      case "create": return Response.json(await createService(input.service));
      case "update": return Response.json(await updateService(input.service));
      case "delete": return Response.json(await deleteService(input.id));
    }
  } catch (error) {
    if (error instanceof Error && error.message === "Unauthorized") {
      return failure("Sign in with an account that has permission to make this change.", 403);
    }
    return failure("The service change could not be confirmed. Check the service list before trying again.", 503);
  }
}
