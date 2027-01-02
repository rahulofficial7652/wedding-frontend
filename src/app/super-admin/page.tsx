"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { ArrowLeft, Loader2, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { PasswordInput } from "@/components/common/PasswordInput";
import { AnimatedThemeToggler } from "@/components/ui/animated-theme-toggler";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { MagicCard } from "@/components/ui/magic-card";
import { clearAuthSession, getErrorMessage } from "@/lib/api-client";
import { loginSchema, type LoginFormValues } from "@/schemas/auth.schema";
import { authService } from "@/services/auth.service";

export default function SuperAdminLoginPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: "",
      password: "",
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setSubmitting(true);
    try {
      const response = await authService.login(values);
      if (response.role !== "SUPERADMIN") {
        await authService.logout().catch(() => clearAuthSession());
        toast.error("Access denied. Super Admin account required.");
        return;
      }
      toast.success(`Welcome to Super Admin Control, ${response.name}! 🛡️`);
      router.replace("/admin");
    } catch (error) {
      toast.error(getErrorMessage(error, "Super Admin sign in failed"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <div className="absolute left-4 top-4 sm:left-6 sm:top-6">
        <Button variant="ghost" size="sm" asChild>
          <Link href="/">
            <ArrowLeft className="h-4 w-4" />
            Back to home
          </Link>
        </Button>
      </div>
      <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
        <AnimatedThemeToggler className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-foreground transition-colors hover:bg-accent hover:text-accent-foreground [&_svg]:h-4 [&_svg]:w-4" />
      </div>

      <div className="w-full max-w-md animate-fade-up">
        <div className="mb-8 flex flex-col items-center text-center">
          <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-stone-900 text-white shadow-sm dark:bg-rose-600">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <span className="font-sans text-2xl font-bold tracking-tight text-foreground">
            Super Admin Control
          </span>
          <p className="mt-1 text-sm text-muted-foreground">
            Approve studio admins, manage limits, and top-up wallet credits
          </p>
        </div>

        <Card className="overflow-hidden border-none bg-transparent p-0 shadow-lg">
          <MagicCard
            className="rounded-xl"
            gradientSize={240}
            gradientColor="#c084fc"
            gradientOpacity={0.14}
            gradientFrom="#9E7AFF"
            gradientTo="#FE8BBB"
          >
          <CardHeader>
            <CardTitle className="font-sans text-xl font-bold">
              Super Admin Sign In
            </CardTitle>
            <CardDescription>
              Dedicated control portal — separate from regular Studio Admin login.
            </CardDescription>
          </CardHeader>

          <form onSubmit={handleSubmit(onSubmit)} noValidate>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="superadmin-email">Super Admin Email</Label>
                <Input
                  id="superadmin-email"
                  type="email"
                  autoComplete="email"
                  disabled={submitting}
                  {...register("email")}
                />
                {errors.email ? (
                  <p className="text-xs text-destructive">
                    {errors.email.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="superadmin-password">Password</Label>
                <PasswordInput
                  id="superadmin-password"
                  autoComplete="current-password"
                  disabled={submitting}
                  {...register("password")}
                />
                {errors.password ? (
                  <p className="text-xs text-destructive">
                    {errors.password.message}
                  </p>
                ) : null}
              </div>
            </CardContent>

            <CardFooter className="flex flex-col gap-3 pt-2">
              <Button
                type="submit"
                className="w-full bg-stone-900 text-white hover:bg-stone-800 dark:bg-rose-600 dark:hover:bg-rose-700"
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Opening Super Admin...
                  </>
                ) : (
                  <>
                    <ShieldCheck className="h-4 w-4" />
                    Open Super Admin Panel
                  </>
                )}
              </Button>
            </CardFooter>
          </form>
          </MagicCard>
        </Card>
      </div>
    </div>
  );
}
