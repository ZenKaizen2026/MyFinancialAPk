import { apiError, apiSuccess, handleApiError } from "@/lib/api-response";
import { getRequiredSession } from "@/lib/auth";
import { createCategorySchema, transactionTypeSchema } from "@/lib/validations";
import { createCategory, listCategories } from "@/services/category.service";

export async function GET(request: Request) {
  try {
    const session = await getRequiredSession(request);
    if (!session) {
      return apiError("UNAUTHORIZED", "Silakan login terlebih dahulu.", 401);
    }

    const { searchParams } = new URL(request.url);
    const rawType = searchParams.get("type");
    const type = rawType ? transactionTypeSchema.parse(rawType) : undefined;

    const categories = await listCategories(session.userId, type);
    return apiSuccess(categories);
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
    const parsed = createCategorySchema.parse(body);
    const category = await createCategory(session.userId, parsed);
    return apiSuccess(category, 201);
  } catch (error) {
    return handleApiError(error);
  }
}
