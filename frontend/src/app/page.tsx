"use client";

import Link from "next/link";
import { useAuth } from "@/lib/auth";
import { Button } from "@/components/ui/button";
import {
  FileText,
  Sparkles,
  Target,
  Download,
  Check,
  Crown,
  ArrowRight,
} from "lucide-react";

// ---------- Feature Card ----------

function FeatureCard({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof FileText;
  title: string;
  description: string;
}) {
  return (
    <div className="flex flex-col items-center text-center p-6 rounded-xl border bg-card">
      <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 mb-4">
        <Icon className="h-6 w-6 text-primary" />
      </div>
      <h3 className="font-semibold mb-2">{title}</h3>
      <p className="text-sm text-muted-foreground">{description}</p>
    </div>
  );
}

// ---------- Pricing Card ----------

function PricingCard({
  name,
  price,
  period,
  description,
  features,
  cta,
  ctaHref,
  highlighted,
}: {
  name: string;
  price: string;
  period?: string;
  description: string;
  features: string[];
  cta: string;
  ctaHref: string;
  highlighted?: boolean;
}) {
  return (
    <div
      className={`flex flex-col p-6 rounded-xl border ${
        highlighted
          ? "border-primary bg-primary/5 ring-2 ring-primary"
          : "bg-card"
      }`}
    >
      {highlighted && (
        <div className="flex items-center gap-1 text-xs font-semibold text-primary mb-2">
          <Crown className="h-3 w-3" />
          MOST POPULAR
        </div>
      )}
      <h3 className="text-xl font-bold">{name}</h3>
      <div className="mt-2 mb-4">
        <span className="text-3xl font-bold">{price}</span>
        {period && (
          <span className="text-muted-foreground text-sm">/{period}</span>
        )}
      </div>
      <p className="text-sm text-muted-foreground mb-6">{description}</p>
      <ul className="space-y-3 mb-6 flex-1">
        {features.map((feature, i) => (
          <li key={i} className="flex items-start gap-2 text-sm">
            <Check className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <span>{feature}</span>
          </li>
        ))}
      </ul>
      <Button
        asChild
        variant={highlighted ? "default" : "outline"}
        className="w-full"
      >
        <Link href={ctaHref}>{cta}</Link>
      </Button>
    </div>
  );
}

// ---------- CV Mockup ----------

function CVMockup() {
  return (
    <div className="w-full max-w-[320px] mx-auto rounded-lg border bg-white shadow-2xl overflow-hidden">
      {/* Header */}
      <div className="p-4 border-b">
        <div className="h-3 w-32 bg-gray-800 rounded mb-2" />
        <div className="flex gap-2">
          <div className="h-2 w-20 bg-gray-300 rounded" />
          <div className="h-2 w-16 bg-gray-300 rounded" />
        </div>
      </div>

      {/* Content */}
      <div className="p-4 space-y-4">
        {/* Summary */}
        <div>
          <div className="h-2.5 w-16 bg-primary rounded mb-2" />
          <div className="space-y-1">
            <div className="h-2 w-full bg-gray-200 rounded" />
            <div className="h-2 w-4/5 bg-gray-200 rounded" />
          </div>
        </div>

        {/* Experience */}
        <div>
          <div className="h-2.5 w-20 bg-primary rounded mb-2" />
          <div className="space-y-2">
            <div>
              <div className="h-2 w-24 bg-gray-400 rounded mb-1" />
              <div className="space-y-1 ml-2">
                <div className="h-1.5 w-full bg-gray-200 rounded" />
                <div className="h-1.5 w-5/6 bg-gray-200 rounded" />
              </div>
            </div>
            <div>
              <div className="h-2 w-28 bg-gray-400 rounded mb-1" />
              <div className="space-y-1 ml-2">
                <div className="h-1.5 w-full bg-gray-200 rounded" />
                <div className="h-1.5 w-3/4 bg-gray-200 rounded" />
              </div>
            </div>
          </div>
        </div>

        {/* Skills */}
        <div>
          <div className="h-2.5 w-12 bg-primary rounded mb-2" />
          <div className="flex flex-wrap gap-1">
            <div className="h-4 w-12 bg-gray-200 rounded-full" />
            <div className="h-4 w-16 bg-gray-200 rounded-full" />
            <div className="h-4 w-10 bg-gray-200 rounded-full" />
            <div className="h-4 w-14 bg-gray-200 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  );
}

// ---------- Main Page ----------

export default function LandingPage() {
  const { user, isLoading } = useAuth();

  return (
    <main className="min-h-screen">
      {/* Navigation */}
      <nav className="border-b bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 sticky top-0 z-50">
        <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
          <div className="flex h-16 items-center justify-between">
            <div className="flex items-center gap-2">
              <FileText className="h-6 w-6 text-primary" />
              <span className="font-bold text-lg">TheCVbuilder</span>
            </div>
            <div className="flex items-center gap-3">
              {isLoading ? null : user ? (
                <Button asChild>
                  <Link href="/dashboard">Dashboard</Link>
                </Button>
              ) : (
                <>
                  <Button variant="ghost" asChild>
                    <Link href="/login">Sign In</Link>
                  </Button>
                  <Button asChild>
                    <Link href="/register">Get Started</Link>
                  </Button>
                </>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="py-16 sm:py-24 px-4">
        <div className="mx-auto max-w-6xl">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-6">
              <h1 className="text-4xl sm:text-5xl font-bold tracking-tight">
                Build CVs that get past{" "}
                <span className="text-primary">ATS systems</span>
              </h1>
              <p className="text-lg text-muted-foreground max-w-lg">
                Create professional, ATS-optimized CVs in minutes. Our templates
                are designed to pass automated screening while looking great to
                human recruiters.
              </p>
              <div className="flex flex-wrap gap-3">
                <Button size="lg" asChild>
                  <Link href="/register">
                    Start for Free
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
                <Button size="lg" variant="outline" asChild>
                  <Link href="#pricing">View Pricing</Link>
                </Button>
              </div>
              <p className="text-sm text-muted-foreground">
                No credit card required. Free plan includes 1 CV and PDF export.
              </p>
            </div>
            <div className="hidden lg:block">
              <CVMockup />
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 bg-muted/30 px-4">
        <div className="mx-auto max-w-6xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">
              Everything you need to land interviews
            </h2>
            <p className="text-muted-foreground max-w-2xl mx-auto">
              From smart templates to AI-powered improvements, we&apos;ve got
              the tools to make your CV stand out.
            </p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
            <FeatureCard
              icon={Target}
              title="ATS Optimization"
              description="Templates designed to pass automated screening systems used by 98% of Fortune 500 companies."
            />
            <FeatureCard
              icon={Sparkles}
              title="AI Assistance"
              description="Improve bullet points, analyze job descriptions, and get smart suggestions powered by AI."
            />
            <FeatureCard
              icon={Download}
              title="PDF & DOCX Export"
              description="Export your CV as a pixel-perfect PDF or editable Word document. Works everywhere."
            />
            <FeatureCard
              icon={FileText}
              title="Pro Templates"
              description="Choose from 8+ professionally designed templates across corporate, technical, creative, and executive styles."
            />
          </div>
        </div>
      </section>

      {/* Pricing Section */}
      <section id="pricing" className="py-16 px-4">
        <div className="mx-auto max-w-4xl">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold mb-4">Simple, transparent pricing</h2>
            <p className="text-muted-foreground">
              Start free, upgrade when you need more.
            </p>
          </div>
          <div className="grid md:grid-cols-2 gap-6">
            <PricingCard
              name="Free"
              price="$0"
              description="Perfect for creating your first CV"
              features={[
                "1 CV",
                "4 basic templates",
                "PDF export",
                "Live preview",
                "Autosave",
              ]}
              cta="Get Started"
              ctaHref="/register"
            />
            <PricingCard
              name="Pro"
              price="$9"
              period="month"
              description="For job seekers who need flexibility"
              features={[
                "Unlimited CVs",
                "All 8+ premium templates",
                "PDF & DOCX export",
                "AI bullet improvement",
                "Job description tailoring",
                "Smart CV import",
                "Priority support",
              ]}
              cta="Upgrade to Pro"
              ctaHref="/register"
              highlighted
            />
          </div>
          <p className="text-center text-sm text-muted-foreground mt-6">
            Save 36% with yearly billing ($69/year).{" "}
            <Link href="/register" className="text-primary hover:underline">
              Start your free plan
            </Link>{" "}
            and upgrade anytime.
          </p>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-16 bg-primary text-primary-foreground px-4">
        <div className="mx-auto max-w-4xl text-center">
          <h2 className="text-3xl font-bold mb-4">Ready to land your dream job?</h2>
          <p className="text-primary-foreground/80 mb-8 max-w-lg mx-auto">
            Join thousands of job seekers who&apos;ve created ATS-optimized CVs
            with TheCVbuilder.
          </p>
          <Button size="lg" variant="secondary" asChild>
            <Link href="/register">
              Create Your CV Now
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t py-8 px-4">
        <div className="mx-auto max-w-6xl flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <FileText className="h-5 w-5 text-muted-foreground" />
            <span className="font-semibold">TheCVbuilder</span>
          </div>
          <p className="text-sm text-muted-foreground">
            Build professional CVs that get past ATS systems.
          </p>
        </div>
      </footer>
    </main>
  );
}
