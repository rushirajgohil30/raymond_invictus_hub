"use client";

import Lenis from "lenis";
import { useEffect } from "react";

const fadeSelector = [
  ".overview__heading",
  ".overview__text",
  ".configurations__heading",
  ".configurations__card",
  ".amenities__content",
  ".location-map__heading",
  ".location-map__content",
  ".about-us__heading",
  ".about-us__text",
  ".footer__brand",
  ".footer__column",
  ".footer__bottom",
  ".footer__disclaimer",
].join(",");

const wipeSelector = [
  ".overview__media",
  ".amenities__media",
  ".amenities__item-media",
  ".overview__panel",
  ".location-map__canvas",
  ".about-us__media",
  ".about-us__feature",
  ".footer__skyline",
].join(",");

export default function Motion() {
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const lenis = new Lenis({ lerp: 0.09, anchors: true });
    let frame = requestAnimationFrame(function raf(time) {
      lenis.raf(time);
      frame = requestAnimationFrame(raf);
    });

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;

          const element = entry.target;
          const index = [...element.parentElement.children].indexOf(element);
          element.style.setProperty(
            "--reveal-delay",
            `${Math.min(index, 3) * 0.12}s`
          );
          element.classList.add("reveal--visible");
          observer.unobserve(element);

          setTimeout(() => {
            element.style.removeProperty("--reveal-delay");
            element.classList.remove(
              "reveal-fade",
              "reveal-wipe",
              "reveal--visible"
            );
          }, 3400);
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );

    const register = (selector, className) => {
      document.querySelectorAll(selector).forEach((element) => {
        element.classList.add(className);
        observer.observe(element);
      });
    };

    register(fadeSelector, "reveal-fade");
    register(wipeSelector, "reveal-wipe");

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      lenis.destroy();
    };
  }, []);

  return null;
}
