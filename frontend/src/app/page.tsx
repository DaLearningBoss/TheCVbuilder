"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/lib/auth";
import { getHealth, type HealthResponse } from "@/lib/api";

export default function Home() {
  const { user, isLoading } = useAuth();
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getHealth()
      .then(setHealth)
      .catch((err) => setError(err.message));
  }, []);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-8">
      <h1 className="text-4xl font-bold tracking-tight">TheCVbuilder</h1>
      <p className="text-lg text-muted-foreground max-w-md text-center">
        Create professional, ATS-optimized CVs and export them as clean PDFs
        — in one session, without friction.
      </p>

      <div className="flex gap-3">
        {isLoading ? (
          <Button size="lg" disabled>
            Loading...
          </Button>
        ) : user ? (
          <Button size="lg" asChild>
            <Link href="/dashboard">Go to Dashboard</Link>
          </Button>
        ) : (
          <>
            <Button size="lg" asChild>
              <Link href="/register">Get Started</Link>
            </Button>
            <Button size="lg" variant="outline" asChild>
              <Link href="/login">Sign In</Link>
            </Button>
          </>
        )}
      </div>

      <div className="mt-8 rounded-lg border p-4 text-sm">
        <h2 className="font-semibold mb-2">System Status</h2>
        {error ? (
          <p className="text-red-500">Backend: {error}</p>
        ) : health ? (
          <div className="space-y-1">
            <p>
              API:{" "}
              <span className="text-green-600 font-medium">
                {health.status}
              </span>
            </p>
            <p>
              Database:{" "}
              <span
                className={
                  health.database === "connected"
                    ? "text-green-600 font-medium"
                    : "text-red-500 font-medium"
                }
              >
                {health.database}
              </span>
            </p>
          </div>
        ) : (
          <p className="text-muted-foreground">Connecting...</p>
        )}
      </div>
    </main>
  );
}
