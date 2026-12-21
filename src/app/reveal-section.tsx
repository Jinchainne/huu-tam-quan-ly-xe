"use client";

import { useEffect, useRef, type ComponentProps } from "react";

export function RevealSection({
  className,
  ...props
}: ComponentProps<"section">) {
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    if (!("IntersectionObserver" in window)) {
      section.dataset.reveal = "visible";
      return;
    }

    section.dataset.reveal = "pending";
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        section.dataset.reveal = "visible";
        observer.unobserve(section);
      },
      { threshold: 0.08, rootMargin: "0px 0px -28px 0px" },
    );
    observer.observe(section);

    return () => observer.disconnect();
  }, []);

  return (
    <section
      {...props}
      ref={sectionRef}
      className={["motion-reveal", className].filter(Boolean).join(" ")}
    />
  );
}
