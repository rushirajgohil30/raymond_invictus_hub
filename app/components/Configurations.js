import Image from "next/image";

const residences = [
  {
    title: "3 BHK",
    src: "/images/configurations-3bhk.jpg",
    alt: "Refined contemporary living room",
  },
  {
    title: "4 BHK",
    src: "/images/configurations-4bhk.jpg",
    alt: "Bedroom with full-height windows",
  },
];

export default function Configurations() {
  return (
    <section className="configurations" id="configurations">
      <div className="configurations__inner">
        <div className="configurations__heading">
          <p className="configurations__eyebrow">Configurations</p>
          <h2 className="configurations__title">Residences of Distinction</h2>
          <p className="configurations__text">
            Choose from spacious <strong>3 &amp; 4 BHK residences</strong>,
            created for a refined way of living, with the city and sea unfolding
            beyond.
          </p>
        </div>

        <div className="configurations__cards">
          {residences.map((residence) => (
            <article className="configurations__card" key={residence.title}>
              <Image
                className="configurations__card-image"
                src={residence.src}
                alt={residence.alt}
                fill
                sizes="(max-width: 900px) 100vw, 30vw"
              />
              <div className="configurations__card-scrim" aria-hidden="true" />
              <div className="configurations__card-top">
                <h3 className="configurations__card-title">
                  {residence.title}
                </h3>
                <a className="configurations__card-link" href="#contact-us">
                  View floor plan
                </a>
              </div>
              <a className="configurations__card-price" href="#contact-us">
                Price on Request
              </a>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
