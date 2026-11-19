"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

const amenities = [
  {
    title: "Wellness",
    text: "Gymnasium | Meditation & Yoga Zones",
    src: "/images/amenities-wellness.jpg",
    alt: "Fully equipped gymnasium",
  },
  {
    title: "Recreation",
    text: "Clubhouse | Amphitheatre",
    src: "/images/amenities-recreation.jpg",
    alt: "Elegant contemporary lounge",
  },
  {
    title: "Outdoors",
    text: "Landscaped Gardens | Jogging & Cycling Tracks",
    src: "/images/amenities-outdoors.jpg",
    alt: "Landscaped garden pathway",
  },
  {
    title: "Family",
    text: "Children’s Play Area",
    src: "/images/amenities-family.jpg",
    alt: "Children’s outdoor play area",
  },
  {
    title: "15,000 Sq. Ft. Rooftop Clubhouse",
    text: "A dedicated space for leisure, recreation and social gatherings.",
    src: "/images/amenities-rooftop.jpg",
    alt: "Seating by the water at dusk",
  },
  {
    title: "Swimming Pool",
    text: "A tranquil space to unwind and take in the surroundings.",
    src: "/images/amenities-pool.jpg",
    alt: "Tranquil swimming pool",
  },
];

export default function Amenities() {
  const sectionRef = useRef(null);
  const trackRef = useRef(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const lastIndex = amenities.length - 1;

  useEffect(() => {
    let frame = 0;

    const update = () => {
      frame = 0;
      const section = sectionRef.current;
      const scrollable = section.offsetHeight - window.innerHeight;
      if (scrollable <= 0) return;

      const top = section.getBoundingClientRect().top;
      const progress = Math.min(Math.max(-top / scrollable, 0), 1);
      const position = progress * lastIndex;

      trackRef.current.style.transform = `translateY(${
        (-position * 100) / amenities.length
      }%)`;

      trackRef.current.childNodes.forEach((slide, index) => {
        const distance = index - position;
        const nearness = Math.max(1 - Math.abs(distance), 0);
        slide.style.setProperty("--slide-shift", `${distance * -14}%`);
        slide.style.setProperty("--slide-scale", 0.92 + nearness * 0.08);
        slide.style.setProperty("--slide-opacity", 0.55 + nearness * 0.45);
      });

      setActiveIndex(Math.round(position));
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };

    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [lastIndex]);

  const onPointerMove = (event) => {
    const media = event.currentTarget;
    const { left, top, width, height } = media.getBoundingClientRect();
    media.style.setProperty("--pointer-x", (event.clientX - left) / width - 0.5);
    media.style.setProperty("--pointer-y", (event.clientY - top) / height - 0.5);
  };

  const onPointerLeave = (event) => {
    event.currentTarget.style.setProperty("--pointer-x", 0);
    event.currentTarget.style.setProperty("--pointer-y", 0);
  };

  const goToAmenity = (index) => {
    const section = sectionRef.current;
    const scrollable = section.offsetHeight - window.innerHeight;
    if (scrollable <= 0) return;
    const sectionTop = section.getBoundingClientRect().top + window.scrollY;
    window.scrollTo({
      top: sectionTop + (index / lastIndex) * scrollable,
      behavior: "smooth",
    });
  };

  return (
    <section className="amenities" id="amenities" ref={sectionRef}>
      <div className="amenities__stage">
        <div className="amenities__inner">
          <div
            className="amenities__media"
            onPointerMove={onPointerMove}
            onPointerLeave={onPointerLeave}
          >
            <div className="amenities__track" ref={trackRef}>
              {amenities.map((amenity) => (
                <div className="amenities__slide" key={amenity.title}>
                  <Image
                    className="amenities__image"
                    src={amenity.src}
                    alt={amenity.alt}
                    fill
                    sizes="(max-width: 900px) 100vw, 50vw"
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="amenities__content">
            <p className="amenities__pill">Amenities</p>
            <h2 className="amenities__title">Spaces That Let Life Unfold</h2>
            <p className="amenities__subtitle">
              A curated collection of spaces designed around wellness,
              recreation and leisure.
            </p>

            <ul className="amenities__list">
              {amenities.map((amenity, index) => (
                <li
                  className={`amenities__item${
                    index === activeIndex ? " amenities__item--active" : ""
                  }`}
                  key={amenity.title}
                >
                  <button
                    className="amenities__item-button"
                    type="button"
                    aria-expanded={index === activeIndex}
                    onClick={() => goToAmenity(index)}
                  >
                    {amenity.title}
                  </button>
                  <div className="amenities__item-detail">
                    <p className="amenities__item-text">{amenity.text}</p>
                  </div>
                  <div className="amenities__item-media">
                    <Image
                      className="amenities__image"
                      src={amenity.src}
                      alt={amenity.alt}
                      fill
                      sizes="100vw"
                    />
                  </div>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
