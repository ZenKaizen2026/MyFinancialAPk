import { apiError, apiSuccess, handleApiError } from "@/lib/api-response";
import { getRequiredSession } from "@/lib/auth";
import { updateTransactionSchema } from "@/lib/validations";
import {
  deleteTransaction,
  getTransactionById,
  updateTransaction,
} from "@/services/transaction.service";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function GET(request: Request, context: RouteContext) {
  try {
    const session = await getRequiredSession(request);
    if (!session) {
      return apiError("UNAUTHORIZED", "Silakan login terlebih dahulu.", 401);
    }

    const { id } = await context.params;
    const transaction = await getTransactionById(session.userId, id);
    return apiSuccess(transaction);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function PATCH(request: Request, context: RouteContext) {
  try {
    const session = await getRequiredSession(request);
    if (!session) {
      return apiError("UNAUTHORIZED", "Silakan login terlebih dahulu.", 401);
    }

    const { id } = await context.params;
    const body: unknown = await request.json();
    const parsed = updateTransactionSchema.parse(body);
    const transaction = await updateTransaction(session.userId, id, parsed);
    return apiSuccess(transaction);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function DELETE(request: Request, context: RouteContext) {
  try {
    const session = await getRequiredSession(request);
    if (!session) {
      return apiError("UNAUTHORIZED", "Silakan login terlebih dahulu.", 401);
    }

    const { id } = await context.params;
    const result = await deleteTransaction(session.userId, id);
    return apiSuccess(result);
  } catch (error) {
    return handleApiError(error);
  }
}
