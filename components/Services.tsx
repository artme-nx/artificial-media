"use client";

import { useLayoutEffect, useRef } from "react";
import { gsap } from "@/lib/gsap";
import RevealLines from "@/components/RevealLines";
import { services } from "@/content/site";

export default function Services() {
  const ref = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap.set(el.querySelectorAll("[data-service-row]"), { clearProps: "all" });
      return;
    }

    // Single considered entrance: rows rise as their top border draws in.
    const ctx = gsap.context(() => {
      gsap.from(el.querySelectorAll("[data-service-row]"), {
        y: 32,
        opacity: 0,
        duration: 0.9,
        ease: "expo.out",
        stagger: 0.12,
        scrollTrigger: { trigger: el, start: "top 70%", once: true },
      });
    }, el);
    return () => ctx.revert();
  }, []);

  return (
    <section ref={ref} id="services" className="border-t border-border px-gutter py-section">
      <div className="grid grid-cols-1 gap-y-16 md:grid-cols-12 md:gap-x-8">
        <div className="md:col-span-4">
          <RevealLines
            as="h2"
            className="font-display text-h2 font-bold uppercase leading-[0.92] tracking-display text-foreground md:sticky md:top-32"
            lines={["What", "we do"]}
          />
        </div>

        <ul className="md:col-span-7 md:col-start-6">
          {services.items.map((item, i) => (
            <li
              key={item.name}
              data-service-row
              className="group border-t border-border py-10 transition-colors duration-300 last:border-b hover:border-border-strong"
            >
              <div className="flex items-baseline gap-6">
                <span className="font-mono text-label tracking-label text-accent">
                  {String(i + 1).padStart(2, "0")}
                </span>
                <div>
                  <h3 className="font-display text-h3 font-semibold tracking-tight text-foreground">
                    {item.name}
                  </h3>
                  <p className="mt-4 max-w-xl text-body text-secondary">{item.text}</p>
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
