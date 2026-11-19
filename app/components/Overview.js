import Image from "next/image";

const panels = [
  {
    title: "Sea-Facing 3 & 4 BHK Residences",
    src: "/images/overview-panel-sea.jpg",
    alt: "Calm sea stretching to the horizon",
  },
  {
    title: "Low-Density Living",
    src: "/images/overview-panel-living.jpg",
    alt: "White contemporary residence by the water",
  },
  {
    title: "360° Panoramic Views",
    src: "/images/overview-panel-skyline.jpg",
    alt: "Open deck with panoramic views",
  },
];

export default function Overview() {
  return (
    <section className="overview" id="overview">
      <div className="overview__inner">
        <div className="overview__heading">
          <p className="overview__eyebrow">Overview</p>
          <h2 className="overview__title">A View That Belongs<br />to Mahim</h2>
        </div>

        <div className="overview__media">
          <Image
            className="overview__image"
            src="/images/overview-skyline.jpg"
            alt="White contemporary residence with a pool"
            fill
            sizes="(max-width: 900px) 100vw, 32vw"
          />
        </div>

        <div className="overview__content">
          <p className="overview__text">
            Set in Mahim, Mumbai, Raymond Realty brings together
            low-density living and a refined expression of contemporary
            architecture. Designed for those who value privacy and perspective,
            the residences open up to unobstructed views of the Mahim Sea, Mithi
            River and the city skyline.
          </p>
          <p className="overview__text">
            The building&rsquo;s distinctive form is engineered to capture
            360&deg; panoramic views, bringing the changing landscape of Mumbai
            into focus from multiple perspectives. A premium development by
            Raymond Realty, created around the quiet luxury of space and
            privacy.
          </p>
        </div>
      </div>

      <div className="overview__panels">
        {panels.map((panel) => (
          <article className="overview__panel" key={panel.title}>
            <Image
              className="overview__panel-image"
              src={panel.src}
              alt={panel.alt}
              fill
              sizes="(max-width: 900px) 100vw, 50vw"
            />
            <div className="overview__panel-scrim" aria-hidden="true" />
            <h3 className="overview__panel-title">
              {panel.title}
              <span className="overview__panel-line" aria-hidden="true" />
            </h3>
          </article>
        ))}
      </div>
    </section>
  );
}
