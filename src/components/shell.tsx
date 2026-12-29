"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, Package, ReceiptText, ShoppingBag } from "lucide-react";

const links = [
  { href: "/", label: "Resumen", Icon: LayoutDashboard },
  { href: "/inventario", label: "Inventario", Icon: Package },
  { href: "/vender", label: "Vender", Icon: ShoppingBag },
  { href: "/ventas", label: "Ventas", Icon: ReceiptText },
];

export function Shell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  return (
    <div className="md:pl-60">
      <aside className="fixed inset-y-0 left-0 hidden w-60 flex-col bg-bosque px-4 py-8 md:flex">
        <Link href="/" className="mx-auto mb-10 block rounded-lg focus-visible:outline-white">
          <Image src="/logo-lumina.png" alt="Lumina, luz y bienestar" width={720} height={313} priority className="h-auto w-44" />
        </Link>
        <nav aria-label="Principal" className="flex flex-col gap-1">
          {links.map(({ href, label, Icon }) => (
            <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
              className={`flex min-h-12 items-center gap-3 rounded-xl px-4 text-sm font-semibold transition-colors focus-visible:outline-white ${
                path === href ? "bg-salvia text-carbon" : "text-white/85 hover:bg-white/10"}`}>
              <Icon className="size-5" aria-hidden /> {label}
            </Link>
          ))}
        </nav>
      </aside>

      <header className="sticky top-0 z-30 bg-bosque pt-[env(safe-area-inset-top)] md:hidden">
        <Link href="/" className="flex h-16 items-center justify-center focus-visible:outline-white">
          <Image src="/logo-lumina-compacto.png" alt="Lumina, luz y bienestar" width={480} height={156} priority className="h-10 w-auto" />
        </Link>
      </header>

      <main className="mx-auto max-w-6xl px-4 pb-32 pt-6 md:px-8 md:py-10">{children}</main>

      <nav aria-label="Principal" className="fixed inset-x-0 bottom-0 z-30 border-t border-borde bg-white pb-[env(safe-area-inset-bottom)] md:hidden">
        <ul className="grid grid-cols-4">
          {links.map(({ href, label, Icon }) => (
            <li key={href}>
              <Link href={href} aria-current={path === href ? "page" : undefined}
                className={`flex h-16 flex-col items-center justify-center gap-1 text-xs font-semibold ${path === href ? "text-bosque" : "text-tenue"}`}>
                <span className={`rounded-full px-4 py-0.5 ${path === href ? "bg-salvia/60" : ""}`}><Icon className="size-5" aria-hidden /></span>
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
