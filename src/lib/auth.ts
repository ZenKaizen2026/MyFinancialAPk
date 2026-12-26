import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { bearer } from "better-auth/plugins";
import { headers } from "next/headers";
import { ensureDefaultCategories } from "@/lib/default-categories";
import { prisma } from "@/lib/prisma";
import { getTrustedOrigins } from "@/lib/security-config";

export const auth = betterAuth({
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  trustedOrigins: getTrustedOrigins(),
  rateLimit: {
    enabled: true,
    window: 60,
    max: 60,
    storage: "memory",
    customRules: {
      "/sign-in/email": {
        window: 60,
        max: 10,
      },
      "/sign-up/email": {
        window: 60,
        max: 5,
      },
    },
  },
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
  },
  plugins: [bearer(), nextCookies()],
  databaseHooks: {
    user: {
      create: {
        after: async (user) => {
          await ensureDefaultCategories(user.id);
        },
      },
    },
  },
});

export type AuthSession = typeof auth.$Infer.Session;
export type AuthUser = AuthSession["user"];

export interface RequiredSessionResult {
  userId: string;
  user: AuthUser;
}

/**
 * Mengambil sesi pengguna yang sedang login dari Request (API Route)
 * atau dari Next.js headers() (Server Component / Server Action).
 * Mengembalikan null jika belum login atau sesi tidak valid.
 */
export async function getRequiredSession(
  request?: Request,
): Promise<RequiredSessionResult | null> {
  const requestHeaders = request ? request.headers : await headers();
  const session = await auth.api.getSession({
    headers: requestHeaders,
  });

  if (!session?.user) {
    return null;
  }

  return {
    userId: session.user.id,
    user: session.user,
  };
}
