import type { Metadata } from "next";
import { Suspense } from "react";
import { Sales } from "@/components/sales";

export const metadata: Metadata = { title: "Ventas y cobros" };

export default function Page() {
  return <Suspense><Sales /></Suspense>;
}
