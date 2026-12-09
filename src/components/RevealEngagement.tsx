"use client";

import { useEffect } from "react";

export default function RevealEngagement() {
  useEffect(() => {
    function revealOffer() {
      const offer = document.getElementById(window.location.hash.slice(1));
      if (!(offer instanceof HTMLDetailsElement) || !offer.hasAttribute("data-engagement-offer")) return;
      offer.open = true;
      offer.scrollIntoView({ block: "start" });
    }
    revealOffer();
    window.addEventListener("hashchange", revealOffer);
    return () => window.removeEventListener("hashchange", revealOffer);
  }, []);
  return null;
}
