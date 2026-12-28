import { apiError, apiSuccess, handleApiError } from "@/lib/api-response";
import { getRequiredSession } from "@/lib/auth";
import { createTransferSchema } from "@/lib/validations";
import { createTransfer } from "@/services/transaction.service";

export async function POST(request: Request) {
  try {
    const session = await getRequiredSession(request);
    if (!session) {
      return apiError("UNAUTHORIZED", "Silakan login terlebih dahulu.", 401);
    }

    const body: unknown = await request.json();
    const parsed = createTransferSchema.parse(body);
    const result = await createTransfer(session.userId, parsed);
    return apiSuccess(result, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
