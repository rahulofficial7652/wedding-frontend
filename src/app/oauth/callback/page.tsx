"use client";

import { AlertCircle, Loader2 } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { getErrorMessage, setAuthSession } from "@/lib/api-client";
import { authService } from "@/services/auth.service";

function OAuthCallbackContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    const errorParam = searchParams.get("error");
    const messageParam = searchParams.get("message");

    // 1. Readable message ko priority do (raw ACCOUNT_INACTIVE code se pehle)
    if (errorParam || messageParam) {
      const displayError =
        messageParam ||
        (errorParam === "ACCOUNT_INACTIVE"
          ? "Your account is pending admin approval or suspended."
          : errorParam) ||
        "Google sign-in failed.";
      setErrorMessage(displayError);
      toast.error(displayError, { id: "google-oauth-error" });
      return;
    }

    // 2. Cookie se logged-in user verify karo
    let cancelled = false;
    authService
      .getCurrentUser()
      .then((user) => {
        if (cancelled) return;
        setAuthSession(user);
        toast.success(`Welcome back, ${user.name}!`, {
          id: "google-oauth-success",
        });
        router.replace(authService.getPostAuthRoute(user.role));
      })
      .catch((err) => {
        if (cancelled) return;
        const msg = getErrorMessage(
          err,
          "Google sign-in session not found. Please try again."
        );
        setErrorMessage(msg);
        toast.error(msg, { id: "google-oauth-error" });
      });

    return () => {
      cancelled = true;
    };
  }, [router, searchParams]);

  if (errorMessage) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 py-12 text-center">
        <div className="w-full max-w-md space-y-4 rounded-2xl border border-border bg-card p-6 shadow-sm">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <AlertCircle className="h-5 w-5" />
          </div>
          <h1 className="font-sans text-lg font-semibold text-foreground">
            Google Sign-In Failed
          </h1>
          <p className="text-sm text-muted-foreground">{errorMessage}</p>
          <div className="flex flex-col gap-2 pt-2 sm:flex-row sm:justify-center">
            <Button asChild>
              <Link href="/login">Back to Sign In</Link>
            </Button>
            <Button variant="outline" asChild>
              <Link href="/">Go Home</Link>
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-4 text-center">
      <Loader2 className="h-6 w-6 animate-spin text-foreground" />
      <p className="text-sm text-muted-foreground">
        Completing Google sign-in...
      </p>
    </div>
  );
}

export default function OAuthCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-background px-4 text-center">
          <Loader2 className="h-6 w-6 animate-spin text-foreground" />
          <p className="text-sm text-muted-foreground">
            Completing Google sign-in...
          </p>
        </div>
      }
    >
      <OAuthCallbackContent />
    </Suspense>
  );
}
