import { apiError, apiSuccess, handleApiError } from "@/lib/api-response";
import { getRequiredSession } from "@/lib/auth";
import { createWalletSchema } from "@/lib/validations";
import { createWallet, listWallets } from "@/services/wallet.service";

export async function GET(request: Request) {
  try {
    const session = await getRequiredSession(request);
    if (!session) {
      return apiError("UNAUTHORIZED", "Silakan login terlebih dahulu.", 401);
    }

    const wallets = await listWallets(session.userId);
    return apiSuccess(wallets);
  } catch (error) {
    return handleApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const session = await getRequiredSession(request);
    if (!session) {
      return apiError("UNAUTHORIZED", "Silakan login terlebih dahulu.", 401);
    }

    const body: unknown = await request.json();
    const parsed = createWalletSchema.parse(body);
    const wallet = await createWallet(session.userId, parsed);
    return apiSuccess(wallet, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
