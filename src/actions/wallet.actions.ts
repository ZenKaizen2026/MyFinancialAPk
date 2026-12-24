"use server";

import { revalidatePath } from "next/cache";
import { actionError, type ActionResult, handleActionError } from "@/actions/action-result";
import { getRequiredSession } from "@/lib/auth";
import { createWalletSchema, updateWalletSchema } from "@/lib/validations";
import {
  createWallet,
  deleteWallet,
  updateWallet,
  type WalletDTO,
} from "@/services/wallet.service";

function revalidateWalletPaths() {
  revalidatePath("/wallets");
  revalidatePath("/dashboard");
  revalidatePath("/transactions");
  revalidatePath("/cashflow");
}

export async function createWalletAction(
  input: unknown,
): Promise<ActionResult<WalletDTO>> {
  try {
    const session = await getRequiredSession();
    if (!session) {
      return actionError("UNAUTHORIZED", "Silakan login terlebih dahulu.");
    }

    const parsed = createWalletSchema.parse(input);
    const wallet = await createWallet(session.userId, parsed);
    revalidateWalletPaths();
    return { ok: true, data: wallet };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function updateWalletAction(
  id: string,
  input: unknown,
): Promise<ActionResult<WalletDTO>> {
  try {
    const session = await getRequiredSession();
    if (!session) {
      return actionError("UNAUTHORIZED", "Silakan login terlebih dahulu.");
    }

    const parsed = updateWalletSchema.parse(input);
    const wallet = await updateWallet(session.userId, id, parsed);
    revalidateWalletPaths();
    return { ok: true, data: wallet };
  } catch (error) {
    return handleActionError(error);
  }
}

export async function deleteWalletAction(
  id: string,
): Promise<ActionResult<{ deletedId: string }>> {
  try {
    const session = await getRequiredSession();
    if (!session) {
      return actionError("UNAUTHORIZED", "Silakan login terlebih dahulu.");
    }

    const result = await deleteWallet(session.userId, id);
    revalidateWalletPaths();
    return { ok: true, data: result };
  } catch (error) {
    return handleActionError(error);
  }
}
