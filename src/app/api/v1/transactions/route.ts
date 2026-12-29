import {
  apiError,
  apiSuccess,
  apiSuccessWithMeta,
  handleApiError,
} from "@/lib/api-response";
import { getRequiredSession } from "@/lib/auth";
import { createTransactionSchema, transactionFilterSchema } from "@/lib/validations";
import { createTransaction, listTransactions } from "@/services/transaction.service";

export async function GET(request: Request) {
  try {
    const session = await getRequiredSession(request);
    if (!session) {
      return apiError("UNAUTHORIZED", "Silakan login terlebih dahulu.", 401);
    }

    const { searchParams } = new URL(request.url);
    const rawParams: Record<string, string | string[]> = {};
    const multiValueKeys = new Set(["walletIds", "categoryIds"]);

    for (const key of new Set(searchParams.keys())) {
      if (multiValueKeys.has(key)) {
        const values = searchParams
          .getAll(key)
          .map((value) => value.trim())
          .filter((value) => value !== "");
        if (values.length > 0) {
          rawParams[key] = values;
        }
      } else {
        const value = searchParams.get(key);
        if (value !== null && value.trim() !== "") {
          rawParams[key] = value;
        }
      }
    }

    const filters = transactionFilterSchema.parse(rawParams);
    const result = await listTransactions(session.userId, filters);
    return apiSuccessWithMeta(result.data, result.meta);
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
    const parsed = createTransactionSchema.parse(body);
    const transaction = await createTransaction(session.userId, parsed);
    return apiSuccess(transaction, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
