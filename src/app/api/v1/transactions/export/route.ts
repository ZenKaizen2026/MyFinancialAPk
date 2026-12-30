import { apiError, handleApiError } from "@/lib/api-response";
import { getRequiredSession } from "@/lib/auth";
import { buildTransactionsCsv } from "@/lib/csv";
import { transactionFilterSchema } from "@/lib/validations";
import { exportTransactionsForCsv } from "@/services/transaction.service";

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
    const transactions = await exportTransactionsForCsv(session.userId, filters);
    const csvContent = buildTransactionsCsv(transactions);
    const today = new Date().toISOString().slice(0, 10);

    return new Response(csvContent, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": `attachment; filename="myfinancial-transaksi-${today}.csv"`,
        "Cache-Control": "no-store",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    return handleApiError(error);
  }
}
