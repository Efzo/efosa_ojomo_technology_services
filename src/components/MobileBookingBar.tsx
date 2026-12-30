"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

// Phones only: keeps one clear next step in reach while visitors scroll.
// Hidden where booking or contact already fills the screen.
const hiddenOn = ["/book", "/contact"];

export default function MobileBookingBar() {
  const pathname = usePathname();
  if (hiddenOn.some((path) => pathname === path || pathname.startsWith(`${path}/`))) return null;
  return (
    <div className="mobile-booking-bar md:hidden">
      <Link href="/book" className="btn-primary w-full justify-center">Book a 20-minute call<span aria-hidden="true">↗</span></Link>
    </div>
  );
}
