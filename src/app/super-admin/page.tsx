"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { motion } from "framer-motion";
import { ArrowLeft, Loader2, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "sonner";
import { formatAdminDisplayName } from "@/components/common/PhotographySideDecor";
import { ThemeToggle } from "@/components/common/ThemeToggle";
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
import { getErrorMessage, setAuthSession } from "@/lib/api-client";
import { loginSchema, type LoginFormValues } from "@/schemas/auth.schema";

export default function SuperAdminLoginPage() {
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    // TEMPORARY: Pre-filled demo credentials for Super Admin bypass login
    defaultValues: {
      email: "superadmin@lumiere.com",
      password: "SuperAdmin@123",
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setSubmitting(true);
    try {
      const displayName = formatAdminDisplayName({ email: values.email });
      setAuthSession("superadmin-bypass-token", {
        email: values.email,
        name: displayName,
        role: "SUPERADMIN",
      });
      toast.success(`Welcome to Super Admin Control, ${displayName}! 🛡️`);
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
        <ThemeToggle />
      </div>

      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="w-full max-w-md"
      >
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

        <Card className="border-stone-300/80 shadow-md dark:border-stone-800">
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
                <Input
                  id="superadmin-password"
                  type="password"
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
        </Card>
      </motion.div>
    </div>
  );
}
