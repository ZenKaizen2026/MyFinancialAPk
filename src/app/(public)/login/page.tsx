"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Lock, Mail } from "lucide-react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { CircularLoader } from "@/components/shared/circular-loader";
import { ThemeToggle } from "@/components/shared/theme-toggle";
import { Button } from "@/components/ui/button";
import { FieldError, Input, Label, PasswordInput } from "@/components/ui/input";
import { signIn } from "@/lib/auth-client";
import { loginFormSchema, type LoginFormValues } from "@/lib/validations";

/**
 * Halaman Login (`/login`) dengan kartu `.surface-acrylic` + React Hook Form + Zod + Better Auth.
 */
export default function LoginPage() {
  const router = useRouter();
  const [serverError, setServerError] = React.useState<string | null>(null);
  const [isRedirecting, setIsRedirecting] = React.useState(false);

  const form = useForm<LoginFormValues>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const showFullLoader = form.formState.isSubmitting || isRedirecting;

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      const result = await signIn.email({
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });

      if (result.error) {
        setServerError(
          result.error.message || "Email atau password tidak sesuai."
        );
        return;
      }

      setIsRedirecting(true);
      toast.success("Selamat datang kembali!", {
        description: `Masuk sebagai ${values.email}`,
      });
      router.push("/dashboard");
      router.refresh();
    } catch {
      setServerError("Gagal terhubung ke server. Coba lagi beberapa saat.");
    }
  };

  return (
    <div className="relative min-h-screen bg-[var(--bg-canvas)] text-[var(--foreground)] flex flex-col justify-center items-center p-4 overflow-x-clip">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[560px] bg-canvas-wash"
      />

      <div className="fixed top-4 right-4 z-20">
        <ThemeToggle />
      </div>

      <div className="relative z-10 w-full max-w-md rounded-[var(--radius-modal)] surface-acrylic p-7 sm:p-8">
        <div className="mb-6 text-center">
          <Link
            href="/"
            className="mx-auto mb-4 flex size-12 items-center justify-center rounded-full bg-[var(--primary)] text-[var(--primary-foreground)] shadow-[var(--shadow-primary-glow)] font-semibold text-base"
          >
            MF
          </Link>
          <h1 className="text-2xl font-semibold tracking-[-0.02em] text-[var(--foreground)]">
            Masuk ke MyFinancial
          </h1>
          <p className="mt-1 text-sm text-[var(--muted-foreground)]">
            Pantau saldo dan arus kas pribadimu dengan tenang.
          </p>
        </div>

        {serverError && (
          <div
            role="alert"
            className="mb-4 rounded-[var(--radius-input)] bg-[var(--expense-bg)] px-3.5 py-2.5 text-xs font-medium text-[var(--expense)]"
          >
            {serverError}
          </div>
        )}

        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          <div>
            <Label htmlFor="login-email">Email</Label>
            <Input
              id="login-email"
              type="email"
              autoComplete="email"
              placeholder="nama@email.com"
              leftIcon={<Mail className="size-4" strokeWidth={1.75} />}
              hasError={Boolean(form.formState.errors.email)}
              {...form.register("email")}
            />
            <FieldError message={form.formState.errors.email?.message} />
          </div>

          <div>
            <Label htmlFor="login-password">Password</Label>
            <PasswordInput
              id="login-password"
              autoComplete="current-password"
              placeholder="Minimal 8 karakter"
              leftIcon={<Lock className="size-4" strokeWidth={1.75} />}
              hasError={Boolean(form.formState.errors.password)}
              {...form.register("password")}
            />
            <FieldError message={form.formState.errors.password?.message} />
          </div>

          <Button
            type="submit"
            variant="primary"
            size="lg"
            disabled={showFullLoader}
            className="w-full mt-2"
          >
            Masuk
          </Button>
        </form>

        <p className="mt-6 text-center text-xs sm:text-sm text-[var(--muted-foreground)]">
          Belum punya akun?{" "}
          <Link
            href="/register"
            className="font-medium text-[var(--primary)] hover:underline"
          >
            Daftar gratis
          </Link>
        </p>
      </div>

      {showFullLoader && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[var(--bg-canvas)]/92 backdrop-blur-md">
          <CircularLoader label="Masuk ke MyFinancial..." />
        </div>
      )}
    </div>
  );
}
