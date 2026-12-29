import type { Metadata } from "next";
import { Suspense } from "react";
import { Inventory } from "@/components/inventory";

export const metadata: Metadata = { title: "Inventario" };

export default function Page() {
  return <Suspense><Inventory /></Suspense>;
}
