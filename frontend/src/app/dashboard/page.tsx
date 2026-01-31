"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { createCV } from "@/lib/api";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@/components/ui/card";
import { Plus } from "lucide-react";

export default function DashboardPage() {
  const { user, isLoading, logout } = useAuth();
  const router = useRouter();
  const [creating, setCreating] = useState(false);

  // Redirect unauthenticated users to login
  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login");
    }
  }, [user, isLoading, router]);

  async function handleCreateCV() {
    if (creating) return;
    setCreating(true);
    try {
      const cv = await createCV();
      router.push(`/builder/${cv.id}`);
    } catch {
      setCreating(false);
    }
  }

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

          <Button
            onClick={handleCreateCV}
            disabled={creating}
            className="w-full"
          >
            <Plus className="h-4 w-4" />
            {creating ? "Creating..." : "Create New CV"}
          </Button>

          <Button variant="outline" onClick={logout} className="w-full">
            Log out
          </Button>
        </CardContent>
      </Card>
    </main>
  );
}
