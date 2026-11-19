import Image from "next/image";

export default function AboutUs() {
  return (
    <section className="about-us" id="about-us">
      <div className="about-us__content">
        <div className="about-us__heading">
          <p className="about-us__eyebrow">About Us</p>
          <h2 className="about-us__title">About Raymond Realty</h2>
        </div>

        <p className="about-us__text">
          Since 1925, Raymond has been the embodiment of Trust, Quality, and
          Excellence, establishing milestones in fashion, lifestyle, technology,
          and real estate. Inheriting this illustrious legacy, Raymond Realty
          transcends conventional norms, introducing a groundbreaking standard
          of living. Our commitment is evident - to surpass anticipations in
          construction, design, and comfort. A residence by Raymond is more than
          a home; it&rsquo;s a haven of refined contemporary spaces and
          unparalleled amenities. Continually surpassing our own benchmarks, we
          strive to provide an experience like no other.
        </p>

        <div className="about-us__media">
          <Image
            className="about-us__image"
            src="/images/about-us-residence.jpg"
            alt="Luxury residence with a swimming pool"
            fill
            sizes="(max-width: 900px) 100vw, 40vw"
          />
        </div>
      </div>

      <div className="about-us__feature">
        <Image
          className="about-us__image"
          src="/images/about-us-interior.jpg"
          alt="Refined contemporary interior"
          fill
          sizes="(max-width: 900px) 100vw, 45vw"
        />
      </div>
    </section>
  );
}
