import Image from "next/image";

export default function Footer() {
  return (
    <footer className="footer" id="contact-us">
      <div className="footer__inner">
        <a
          className="footer__brand"
          href="#top"
          aria-label="Raymond Realty, Mahim"
        >
          <Image
            className="footer__logo"
            src="/logo/logo-1.png"
            alt=""
            width={1824}
            height={248}
          />
        </a>

        <div className="footer__details">
          <div className="footer__column">
            <h2 className="footer__heading">Contact Us</h2>
            <p className="footer__text">
              <a href="tel:+910000000000">000000000</a>
              <br />
              <a href="mailto:example@gmail.com">example@gmail.com</a>
            </p>
          </div>

          <div className="footer__column">
            <h2 className="footer__heading">Site Address</h2>
            <p className="footer__text">
              Site Address Line 1,
              <br />
              Mahim, Mumbai - 400 016
            </p>
          </div>

          <div className="footer__column">
            <h2 className="footer__heading">Maha Rera No</h2>
            <div className="footer__rera">
              <p className="footer__text">
                PXXXXXXXXXXX
                <br />
                <a
                  href="https://maharerait.mahaonline.gov.in"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  Visit Link
                </a>
              </p>
              <Image
                className="footer__rera-qr"
                src="/images/250px-QR_Code_Example.svg.webp"
                alt="MahaRERA QR code"
                width={56}
                height={56}
              />
            </div>
          </div>
        </div>

        <div className="footer__bottom">
          <p className="footer__copyright">
            &copy; Raymond Realty 2026. All rights reserved.
          </p>
          <div className="footer__legal">
            <a className="footer__legal-link" href="#terms">
              Terms &amp; conditions
            </a>
            <a className="footer__legal-link" href="#privacy-policy">
              Privacy Policy
            </a>
          </div>
        </div>

        <p className="footer__disclaimer">
          <strong>Disclaimer :</strong> Lorem ipsum dolor sit amet consectetur
          adipiscing elit. Leo eu aenean sed diam urna tempor pulvinar. Semper
          vel class aptent taciti sociosqu ad litora. Mus donec rhoncus eros
          lobortis nulla molestie mattis. Blandit quis suspendisse aliquet nisi
          sodales consequat magna. Ac tincidunt nam porta elementum a enim
          euismod.
        </p>
      </div>

      <div className="footer__skyline">
        <Image
          className="footer__skyline-image"
          src="/images/mumbai.jpg"
          alt="Mumbai skyline"
          fill
          sizes="100vw"
        />
      </div>
    </footer>
  );
}
