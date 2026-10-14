import { lazy, Suspense } from "react";
import { ClientOnly } from "@tanstack/react-router";

const TripMap = lazy(() => import("./TripMap"));

export function LazyTripMap(props: { lat: number; lng: number; label: string }) {
  const fallback = <div className="h-64 w-full rounded-xl bg-muted" />;
  return (
    <ClientOnly fallback={fallback}>
      <Suspense fallback={fallback}><TripMap {...props} /></Suspense>
    </ClientOnly>
  );
}
