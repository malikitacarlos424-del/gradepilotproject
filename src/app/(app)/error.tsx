"use client";
import { Button } from "@/components/ui/button";
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="mx-auto max-w-md py-16 text-center">
      <h1 className="text-lg font-semibold">This page could not load</h1>
      <p className="mb-4 mt-1 text-sm text-muted-foreground">Check your connection and try again. If it keeps happening, log out and back in.</p>
      <Button onClick={reset}>Try again</Button>
    </div>
  );
}
