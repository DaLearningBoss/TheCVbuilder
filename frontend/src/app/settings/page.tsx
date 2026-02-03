"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "@/lib/auth";
import { createPortalSession, createCheckoutSession } from "@/lib/api";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { LogOut, CreditCard, Crown } from "lucide-react";

export default function SettingsPage() {
  const { user, isLoading, isPro, logout } = useAuth();
  const router = useRouter();
  const [upgrading, setUpgrading] = useState(false);
  const [managingBilling, setManagingBilling] = useState(false);

  useEffect(() => {
    if (!isLoading && !user) {
      router.push("/login");
    }
  }, [user, isLoading, router]);

  async function handleUpgrade(priceType: "monthly" | "yearly") {
    if (upgrading) return;
    setUpgrading(true);
    try {
      const { checkout_url } = await createCheckoutSession(
        priceType,
        `${window.location.origin}/checkout/success`,
        `${window.location.origin}/checkout/cancel`
      );
      window.location.href = checkout_url;
    } catch (error) {
      console.error("Failed to create checkout session:", error);
      setUpgrading(false);
    }
  }

  async function handleManageBilling() {
    if (managingBilling) return;
    setManagingBilling(true);
    try {
      const { portal_url } = await createPortalSession(
        `${window.location.origin}/settings`
      );
      window.location.href = portal_url;
    } catch (error) {
      console.error("Failed to create portal session:", error);
      setManagingBilling(false);
    }
  }

  if (isLoading) {
    return (
      <main className="flex min-h-screen items-center justify-center">
        <p className="text-muted-foreground">Loading...</p>
      </main>
    );
  }

  if (!user) return null;

  const tierValidUntil = user.tier_valid_until
    ? new Date(user.tier_valid_until).toLocaleDateString()
    : null;

  return (
    <main className="min-h-screen p-6 md:p-10">
      <div className="mx-auto max-w-2xl space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-2xl font-bold tracking-tight">Account Settings</h1>
          <Button variant="outline" size="sm" onClick={() => router.push("/dashboard")}>
            Back to Dashboard
          </Button>
        </div>

        {/* Profile Card */}
        <Card>
          <CardHeader>
            <CardTitle>Profile</CardTitle>
            <CardDescription>Your account information</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-1">
              <p className="text-sm font-medium">Email</p>
              <p className="text-sm text-muted-foreground">{user.email}</p>
            </div>
            {user.full_name && (
              <div className="grid gap-1">
                <p className="text-sm font-medium">Name</p>
                <p className="text-sm text-muted-foreground">{user.full_name}</p>
              </div>
            )}
            <Button variant="outline" onClick={logout}>
              <LogOut className="mr-2 h-4 w-4" />
              Log out
            </Button>
          </CardContent>
        </Card>

        {/* Subscription Card */}
        <Card>
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Subscription</CardTitle>
                <CardDescription>Manage your plan and billing</CardDescription>
              </div>
              <Badge variant={isPro ? "default" : "secondary"}>
                {isPro ? (
                  <>
                    <Crown className="mr-1 h-3 w-3" />
                    Pro
                  </>
                ) : (
                  "Free"
                )}
              </Badge>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {isPro ? (
              <>
                <div className="rounded-lg border bg-muted/50 p-4">
                  <p className="text-sm font-medium">Pro Plan</p>
                  <p className="text-sm text-muted-foreground">
                    Status: <span className="capitalize">{user.subscription_status}</span>
                  </p>
                  {tierValidUntil && (
                    <p className="text-sm text-muted-foreground">
                      {user.subscription_status === "canceled"
                        ? `Access until: ${tierValidUntil}`
                        : `Renews: ${tierValidUntil}`}
                    </p>
                  )}
                </div>
                <Button onClick={handleManageBilling} disabled={managingBilling}>
                  <CreditCard className="mr-2 h-4 w-4" />
                  {managingBilling ? "Opening..." : "Manage Billing"}
                </Button>
              </>
            ) : (
              <>
                <div className="rounded-lg border bg-muted/50 p-4">
                  <p className="text-sm font-medium">Free Plan</p>
                  <p className="text-sm text-muted-foreground">
                    1 CV, basic templates, PDF export only
                  </p>
                </div>
                <div className="space-y-2">
                  <p className="text-sm font-medium">Upgrade to Pro</p>
                  <p className="text-sm text-muted-foreground">
                    Unlimited CVs, all templates, DOCX export, AI features
                  </p>
                  <div className="flex gap-2">
                    <Button onClick={() => handleUpgrade("monthly")} disabled={upgrading}>
                      {upgrading ? "Loading..." : "$9/month"}
                    </Button>
                    <Button variant="outline" onClick={() => handleUpgrade("yearly")} disabled={upgrading}>
                      {upgrading ? "Loading..." : "$69/year (save 36%)"}
                    </Button>
                  </div>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
