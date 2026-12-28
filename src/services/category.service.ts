import { prisma } from "@/lib/prisma";
import { ServiceError } from "@/lib/service-error";
import type {
  CreateCategoryInput,
  TransactionTypeValue,
  UpdateCategoryInput,
} from "@/lib/validations";

export interface CategoryDTO {
  id: string;
  name: string;
  type: TransactionTypeValue;
  icon: string | null;
  color: string | null;
  isDefault: boolean;
}

export async function listCategories(
  userId: string,
  type?: TransactionTypeValue,
): Promise<CategoryDTO[]> {
  const categories = await prisma.category.findMany({
    where: {
      userId,
      ...(type ? { type } : {}),
    },
    orderBy: [{ isDefault: "desc" }, { name: "asc" }],
  });

  return categories.map((cat) => ({
    id: cat.id,
    name: cat.name,
    type: cat.type as TransactionTypeValue,
    icon: cat.icon,
    color: cat.color,
    isDefault: cat.isDefault,
  }));
}

export async function createCategory(
  userId: string,
  input: CreateCategoryInput,
): Promise<CategoryDTO> {
  const duplicate = await prisma.category.findFirst({
    where: {
      userId,
      name: input.name,
      type: input.type,
    },
    select: { id: true },
  });

  if (duplicate) {
    throw new ServiceError(
      "CONFLICT",
      "Kategori dengan nama dan tipe tersebut sudah ada.",
      409,
    );
  }

  const category = await prisma.category.create({
    data: {
      userId,
      name: input.name,
      type: input.type,
      icon: input.icon ?? null,
      color: input.color ?? null,
      isDefault: false,
    },
  });

  return {
    id: category.id,
    name: category.name,
    type: category.type as TransactionTypeValue,
    icon: category.icon,
    color: category.color,
    isDefault: category.isDefault,
  };
}

export async function updateCategory(
  userId: string,
  id: string,
  input: UpdateCategoryInput,
): Promise<CategoryDTO> {
  const existing = await prisma.category.findFirst({
    where: { id, userId },
  });

  if (!existing) {
    throw new ServiceError("NOT_FOUND", "Kategori tidak ditemukan.", 404);
  }

  if (input.name !== undefined && input.name !== existing.name) {
    const duplicate = await prisma.category.findFirst({
      where: {
        userId,
        name: input.name,
        type: existing.type,
        NOT: { id: existing.id },
      },
      select: { id: true },
    });

    if (duplicate) {
      throw new ServiceError(
        "CONFLICT",
        "Kategori dengan nama dan tipe tersebut sudah ada.",
        409,
      );
    }
  }

  const updated = await prisma.category.update({
    where: { id: existing.id },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.icon !== undefined ? { icon: input.icon } : {}),
      ...(input.color !== undefined ? { color: input.color } : {}),
    },
  });

  return {
    id: updated.id,
    name: updated.name,
    type: updated.type as TransactionTypeValue,
    icon: updated.icon,
    color: updated.color,
    isDefault: updated.isDefault,
  };
}

export async function deleteCategory(
  userId: string,
  id: string,
): Promise<{ deletedId: string }> {
  const existing = await prisma.category.findFirst({
    where: { id, userId },
    select: { id: true },
  });

  if (!existing) {
    throw new ServiceError("NOT_FOUND", "Kategori tidak ditemukan.", 404);
  }

  const transactionCount = await prisma.transaction.count({
    where: { userId, categoryId: existing.id },
  });

  if (transactionCount > 0) {
    throw new ServiceError(
      "CONFLICT",
      "Kategori tidak dapat dihapus karena masih digunakan pada transaksi.",
      409,
    );
  }

  await prisma.category.delete({
    where: { id: existing.id },
  });

  return { deletedId: existing.id };
}
