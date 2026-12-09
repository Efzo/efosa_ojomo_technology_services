"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import ThemeToggle from "@/components/ThemeToggle";
import type { NavigationItem } from "@/lib/site-settings";
const defaultItems: NavigationItem[] = [
  { label: "Services", href: "/services" }, { label: "Portfolio", href: "/case-studies" },
  { label: "Engagements & Pricing", href: "/engagements" }, { label: "About", href: "/about" },
  { label: "Insights", href: "/blog" }, { label: "Videos", href: "/videos" }, { label: "Contact", href: "/contact" },
];
export default function Navbar({ items = defaultItems }: { items?: NavigationItem[] }) {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const desktopMenu = items.length <= 7 && items.reduce((length, item) => length + item.label.length, 0) <= 82;
  useEffect(() => {
    const scroll = () => setScrolled(window.scrollY > 20);
    scroll();
    window.addEventListener("scroll", scroll, { passive: true });
    return () => window.removeEventListener("scroll", scroll);
  }, []);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (event.target instanceof Node && !navRef.current?.contains(event.target)) setOpen(false); };
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  const active = (href: string) => pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));
  return <nav ref={navRef} aria-label="Main navigation" data-scrolled={scrolled} data-menu-open={open} onKeyDown={(event) => { if (event.key === "Escape" && open) { setOpen(false); menuRef.current?.focus(); } }} className={`site-navigation fixed top-0 z-50 w-full transition-[padding] duration-200 ${scrolled ? "py-2" : "py-4"}`}><div className="site-navigation-inner mx-auto max-w-7xl px-4 sm:px-6">
    <div className="site-nav-surface glass-panel flex items-center justify-between gap-4 px-4 py-3 lg:px-5">
      <Link href="/" onClick={() => setOpen(false)} aria-label="Efosa Ojomo, Product & Technology Consulting home" className="site-wordmark flex min-w-0 items-center gap-3 text-lg font-semibold tracking-tight">
        <Image src="/logo_pack/logo-symbol-transparent.png" alt="" width={292} height={174} sizes="(max-width: 962px) 52px, (min-width: 1408px) 76px, 5.4vw" loading="eager" className="site-wordmark-symbol h-auto w-10 shrink-0 object-contain" />
        <span className="flex flex-col gap-1"><span className="site-wordmark-name leading-normal">Efosa Ojomo</span><span className="site-wordmark-description text-[10px] font-medium leading-tight text-slate-muted">Product &amp; Technology Consulting</span></span>
      </Link>
      <div className={desktopMenu ? "site-navigation-links hidden items-center gap-5 text-sm xl:flex" : "hidden"}>{items.map((item) => <Link key={`${item.label}-${item.href}`} href={item.href} aria-current={active(item.href) ? "page" : undefined} className={`inline-flex min-h-11 items-center transition-colors hover:text-platinum ${active(item.href) ? "text-platinum" : "text-slate-muted"}`}>{item.label}</Link>)}</div>
      <div className="flex shrink-0 items-center gap-2"><ThemeToggle /><Link href="/book" className="site-navigation-cta btn-primary hidden text-sm sm:inline-flex">Book a Discovery Call</Link><button ref={menuRef} type="button" aria-expanded={open} aria-controls="public-navigation-menu" aria-label={open ? "Close navigation" : "Open navigation"} onClick={() => setOpen(!open)} className={`site-menu-toggle flex h-11 w-11 items-center justify-center rounded-xl border border-glass ${desktopMenu ? "xl:hidden" : ""}`}>{open ? <X aria-hidden="true" size={20} /> : <Menu aria-hidden="true" size={20} />}</button></div>
    </div>
    {open && <div id="public-navigation-menu" className={`site-nav-surface glass-panel mt-2 grid max-h-[calc(100dvh-7rem)] gap-1 overflow-y-auto p-3 ${desktopMenu ? "xl:hidden" : ""}`}>{items.map((item) => <Link key={`${item.label}-${item.href}`} onClick={() => setOpen(false)} href={item.href} aria-current={active(item.href) ? "page" : undefined} className={`rounded-lg px-3 py-3 text-sm hover:bg-white/5 ${active(item.href) ? "text-electric" : "text-slate-muted"}`}>{item.label}</Link>)}<Link onClick={() => setOpen(false)} href="/book" className="btn-primary mt-2 sm:hidden">Book a Discovery Call</Link></div>}
  </div></nav>;
}
