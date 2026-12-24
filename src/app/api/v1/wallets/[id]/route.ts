import { apiError, apiSuccess, handleApiError } from "@/lib/api-response";
import { getRequiredSession } from "@/lib/auth";
import { updateWalletSchema } from "@/lib/validations";
import { deleteWallet, getWalletById, updateWallet } from "@/services/wallet.service";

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
    const wallet = await getWalletById(session.userId, id);
    return apiSuccess(wallet);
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
    const parsed = updateWalletSchema.parse(body);
    const wallet = await updateWallet(session.userId, id, parsed);
    return apiSuccess(wallet);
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
    const result = await deleteWallet(session.userId, id);
    return apiSuccess(result);
  } catch (error) {
    return handleApiError(error);
  }
}
