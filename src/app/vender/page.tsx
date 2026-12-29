import type { Metadata } from "next";
import { Suspense } from "react";
import { NewSale } from "@/components/new-sale";

export const metadata: Metadata = { title: "Registrar venta" };

export default function Page() {
  return <Suspense><NewSale /></Suspense>;
}
