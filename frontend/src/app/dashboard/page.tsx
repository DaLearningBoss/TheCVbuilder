"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";

export default function DashboardPage() {
  const { user, isLoading, logout } = useAuth();
  const router = useRouter();

  // Redirect unauthenticated users to login
  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login");
    }
  }, [user, isLoading, router]);

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </main>
    );
  }

  if (!user) return null; // Redirecting to login

  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-8">
      <Card className="w-full max-w-lg">
        <CardHeader>
          <CardTitle className="text-2xl">Dashboard</CardTitle>
          <CardDescription>
            Welcome, {user.full_name || user.email}!
          </CardDescription>
        </CardHeader>

        <CardContent className="space-y-4">
          <div className="rounded-lg border p-4 space-y-2 text-sm">
            <p>
              <span className="font-medium">Email:</span> {user.email}
            </p>
            {user.full_name && (
              <p>
                <span className="font-medium">Name:</span> {user.full_name}
              </p>
            )}
            <p>
              <span className="font-medium">Member since:</span>{" "}
              {new Date(user.created_at).toLocaleDateString()}
            </p>
          </div>

          <p className="text-sm text-muted-foreground">
            This is a placeholder dashboard. Your CV builder workspace will
            appear here in a future update.
          </p>

          <Button variant="outline" onClick={logout} className="w-full">
            Log out
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
