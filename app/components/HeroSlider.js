"use client";

/* eslint-disable @next/next/no-img-element */
import { useEffect, useRef } from "react";
import { getImageProps } from "next/image";
import Splide from "@splidejs/splide";
import "@splidejs/splide/css/core";

// min-width (px) for each size; below 412px the "xs" image is used.
// xl 1351+ | lg 1024-1350 | md 600-1023 | sm 412-599 | xs <412
const SIZE_QUERIES = [
  ["xl", 1351],
  ["lg", 1024],
  ["md", 600],
  ["sm", 412],
];

// Banner background. Uses <picture> so each screen size downloads only its own
// (optimised) file. A size that has no image of its own is dropped, because the
// browser then falls through to the next smaller entry, which is the same file.
function BannerImage({ banner, priority }) {
  const alt = banner.alt || banner.title || "";
  const urls = banner.responsive || {
    xl: banner.image_url,
    lg: banner.image_url,
    md: banner.image_url,
    sm: banner.image_url,
    xs: banner.image_url,
  };
  const common = { alt, fill: true, quality: 90, sizes: "100vw" };

  const { props: imgProps } = getImageProps({
    ...common,
    src: urls.xs,
    priority,
  });
  const { fill: _fill, ...img } = imgProps;

  const order = ["xl", "lg", "md", "sm", "xs"];
  const sources = SIZE_QUERIES.filter(([key]) => urls[key] !== urls[order[order.indexOf(key) + 1]]).map(
    ([key, minWidth]) => ({
      key,
      minWidth,
      props: getImageProps({ ...common, src: urls[key] }).props,
    })
  );

  // Same image everywhere: keep the plain <img>, no <picture> needed.
  if (!sources.length) {
    return <img {...img} className="hero__image" />;
  }

  return (
    <picture>
      {sources.map(({ key, minWidth, props }) => (
        <source key={key} media={`(min-width: ${minWidth}px)`} srcSet={props.srcSet} sizes={props.sizes} />
      ))}
      <img {...img} className="hero__image" />
    </picture>
  );
}

function Slide({ banner, priority }) {
  const Heading = priority ? "h1" : "h2";
  return (
    <>
      <BannerImage banner={banner} priority={priority} />
      <div className="hero__scrim" aria-hidden="true" />

      <div className="hero__content">
        {banner.eyebrow ? <p className="hero__eyebrow">{banner.eyebrow}</p> : null}
        {banner.title ? (
          // Only the first slide is the page's h1.
          <Heading className="hero__title">{banner.title}</Heading>
        ) : null}
        {banner.text ? <p className="hero__text">{banner.text}</p> : null}
        {banner.button_text && banner.button_link ? (
          <a className="button hero__button" href={banner.button_link}>
            {banner.button_text}
          </a>
        ) : null}
      </div>
    </>
  );
}

export default function HeroSlider({ banners }) {
  const rootRef = useRef(null);
  const multiple = banners.length > 1;

  useEffect(() => {
    if (!multiple || !rootRef.current) return undefined;
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const splide = new Splide(rootRef.current, {
      type: "loop",
      autoplay: !reduceMotion,
      interval: 6000,
      speed: 900,
      pauseOnHover: true,
      pauseOnFocus: true,
      arrows: true,
      pagination: true,
      drag: true,
      i18n: { prev: "Previous banner", next: "Next banner" },
    });
    splide.mount();
    return () => splide.destroy();
  }, [multiple]);

  // One banner: plain markup, no slider. Several: Splide slider.
  if (!multiple) {
    return (
      <div className="hero__slides">
        <div className="hero__slide">
          <Slide banner={banners[0]} priority />
        </div>
      </div>
    );
  }

  return (
    <div className="hero__slides">
      <div
        className="splide hero__slider"
        ref={rootRef}
        aria-roledescription="carousel"
        aria-label="Featured banners"
      >
        <div className="splide__track">
          <ul className="splide__list">
            {banners.map((banner, i) => (
              <li className="splide__slide hero__slide" key={banner.id}>
                <Slide banner={banner} priority={i === 0} />
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
