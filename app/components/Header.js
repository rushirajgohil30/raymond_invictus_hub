"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

const leftLinks = [
  { label: "Overview", href: "#overview" },
  { label: "Configurations", href: "#configurations" },
  { label: "Amenities", href: "#amenities" },
];

const rightLinks = [
  { label: "Location Map", href: "#location-map" },
  { label: "About Us", href: "#about-us" },
  { label: "Contact Us", href: "#contact-us" },
];

export default function Header() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isHidden, setIsHidden] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  useEffect(() => {
    let lastScrollY = window.scrollY;

    const onScroll = () => {
      const scrollY = window.scrollY;
      const delta = scrollY - lastScrollY;

      setIsScrolled(scrollY > 40);

      if (scrollY <= window.innerHeight * 0.5) {
        setIsHidden(false);
      } else if (Math.abs(delta) > 6) {
        setIsHidden(delta > 0);
      }

      if (Math.abs(delta) > 6) lastScrollY = scrollY;
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  const closeMenu = () => setIsMenuOpen(false);
  const isSolid = isScrolled || isMenuOpen;

  const renderLinks = (links) =>
    links.map((link) => (
      <a
        key={link.href}
        className="header__link"
        href={link.href}
        data-label={link.label}
        onClick={closeMenu}
      >
        {link.label}
      </a>
    ));

  return (
    <header
      className={`header${isSolid ? " header--solid" : ""}${
        isHidden && !isMenuOpen ? " header--hidden" : ""
      }`}
    >
      <div className="header__inner">
        <nav className="header__nav header__nav--left" aria-label="Primary">
          {renderLinks(leftLinks)}
        </nav>

        <a className="header__logo" href="#top" aria-label="Raymond Realty, Mahim">
          <Image
            className="header__logo-image"
            src={isSolid ? "/logo/logo-1.png" : "/logo/logo-2.png"}
            alt=""
            width={1824}
            height={248}
            priority
          />
        </a>

        <nav className="header__nav header__nav--right" aria-label="Secondary">
          {renderLinks(rightLinks)}
        </nav>

        <button
          className="header__toggle"
          type="button"
          aria-label={isMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={isMenuOpen}
          onClick={() => setIsMenuOpen((open) => !open)}
        >
          <span className="header__toggle-line" />
          <span className="header__toggle-line" />
        </button>
      </div>

      {isMenuOpen && (
        <nav className="header__menu" aria-label="Mobile">
          {renderLinks([...leftLinks, ...rightLinks])}
        </nav>
      )}
    </header>
  );
}
