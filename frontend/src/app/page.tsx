import { Button } from "@/components/ui/button";

export default function Home() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-6 p-8">
      <h1 className="text-4xl font-bold tracking-tight">
        TheCVbuilder
      </h1>
      <p className="text-lg text-muted-foreground max-w-md text-center">
        Create professional, ATS-optimized CVs and export them as clean PDFs — in one session, without friction.
      </p>
      <Button size="lg">
        Get Started
      </Button>
    </main>
  );
}
