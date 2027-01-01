"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { Camera, Check, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { GoogleAuthButton } from "@/components/common/GoogleAuthButton";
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
import { getErrorMessage } from "@/lib/api-client";
import { cn } from "@/lib/utils";
import { signupSchema, type SignupFormValues } from "@/schemas/auth.schema";
import { authService } from "@/services/auth.service";

export default function RegisterPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [approvalNotice, setApprovalNotice] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<SignupFormValues>({
    resolver: zodResolver(signupSchema),
    defaultValues: {
      name: "",
      email: "",
      password: "",
    },
  });

  const passwordValue = watch("password");

  const passwordChecks = [
    {
      label: "6–20 characters",
      passed: passwordValue.length >= 6 && passwordValue.length <= 20,
    },
    {
      label: "One uppercase letter",
      passed: /[A-Z]/.test(passwordValue),
    },
    {
      label: "One number",
      passed: /\d/.test(passwordValue),
    },
    {
      label: "One special character (@$!%*?&)",
      passed: /[@$!%*?&]/.test(passwordValue),
    },
  ];

  const onSubmit = async (values: SignupFormValues) => {
    setSubmitting(true);
    setApprovalNotice(null);
    try {
      const result = await authService.signupAndAuthenticate(values);
      if (result.authenticated) {
        toast.success(`Welcome, ${result.user.name}!`);
        router.replace(result.redirectTo);
        return;
      }
      setApprovalNotice(result.message);
      if (result.pendingApproval) {
        toast.info(result.message);
      } else {
        toast.success(result.message);
      }
    } catch (error) {
      toast.error(getErrorMessage(error, "Unable to create account"));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12">
      <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
        <AnimatedThemeToggler className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-foreground transition-colors hover:bg-accent hover:text-accent-foreground [&_svg]:h-4 [&_svg]:w-4" />
      </div>

      <div className="w-full max-w-md animate-fade-up">
        <div className="mb-8 flex flex-col items-center text-center">
          <Link href="/" className="mb-3 inline-flex">
            <img
              src="/logo.png"
              alt="Photexa"
              className="h-10 w-10 rounded-xl object-contain"
            />
          </Link>
          <span className="font-serif text-2xl font-medium tracking-tight text-foreground">
            Lumière
          </span>
          <p className="mt-1 text-sm text-muted-foreground">
            Create your photographer studio account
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
              <CardTitle className="font-serif text-xl font-medium">
                Create account
              </CardTitle>
              <CardDescription>
                Start creating and sharing high-resolution wedding galleries.
              </CardDescription>
            </CardHeader>

            <form onSubmit={handleSubmit(onSubmit)} noValidate>
              <CardContent className="space-y-4">
                {approvalNotice ? (
                  <div
                    role="status"
                    className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2.5 text-xs text-amber-900 dark:text-amber-200"
                  >
                    {approvalNotice}
                  </div>
                ) : null}

                <div className="space-y-2">
                  <Label htmlFor="signup-name">Full name</Label>
                  <Input
                    id="signup-name"
                    type="text"
                    autoComplete="name"
                    placeholder="Rohan Kapoor"
                    disabled={submitting}
                    {...register("name")}
                  />
                  {errors.name ? (
                    <p className="text-xs text-destructive">
                      {errors.name.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="signup-email">Email</Label>
                  <Input
                    id="signup-email"
                    type="email"
                    autoComplete="email"
                    placeholder="photographer@studio.com"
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
                  <Label htmlFor="signup-password">Password</Label>
                  <PasswordInput
                    id="signup-password"
                    autoComplete="new-password"
                    placeholder="Create a strong password"
                    disabled={submitting}
                    {...register("password")}
                  />
                  {errors.password ? (
                    <p className="text-xs text-destructive">
                      {errors.password.message}
                    </p>
                  ) : null}

                  <ul className="grid grid-cols-1 gap-1 pt-1 sm:grid-cols-2">
                    {passwordChecks.map((check) => (
                      <li
                        key={check.label}
                        className={cn(
                          "flex items-center gap-1.5 text-[11px] transition-colors",
                          check.passed
                            ? "text-emerald-600 dark:text-emerald-400"
                            : "text-muted-foreground"
                        )}
                      >
                        <Check
                          className={cn(
                            "h-3 w-3 shrink-0",
                            check.passed ? "opacity-100" : "opacity-35"
                          )}
                        />
                        {check.label}
                      </li>
                    ))}
                  </ul>
                </div>
              </CardContent>

              <CardFooter className="flex flex-col gap-4">
                <Button type="submit" className="w-full" disabled={submitting}>
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Creating account...
                    </>
                  ) : (
                    "Create account"
                  )}
                </Button>

                <GoogleAuthButton
                  label="Sign up with Google"
                  disabled={submitting}
                />

                <p className="text-center text-sm text-muted-foreground">
                  Already have an account?{" "}
                  <Link
                    href="/login"
                    className="font-medium text-foreground underline-offset-4 hover:underline"
                  >
                    Sign in
                  </Link>
                </p>
              </CardFooter>
            </form>
          </MagicCard>
        </Card>
      </div>
    </div>
  );
}
