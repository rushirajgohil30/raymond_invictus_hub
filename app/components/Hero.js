import Image from "next/image";

export default function Hero() {
  return (
    <section className="hero" id="top">
      <Image
        className="hero__image"
        src="/images/hero.webp"
        alt="Woman on a sea-facing balcony overlooking the Bandra-Worli Sea Link"
        fill
        priority
        quality={90}
        sizes="100vw"
      />
      <div className="hero__scrim" aria-hidden="true" />

      <div className="hero__content">
        <p className="hero__eyebrow">Coming Soon test</p>
        <h1 className="hero__title">
          Sea-facing 3 &amp; 4 BHK residences by Raymond Realty
        </h1>
        <p className="hero__text">
          Set against uninterrupted views of the Mahim Sea, Mithi River and
          Mumbai skyline.
        </p>
        <a className="button hero__button" href="#overview">
          Discover What&rsquo;s Coming
        </a>
      </div>
    </section>
  );
}
