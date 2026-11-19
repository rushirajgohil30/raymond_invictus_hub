"use client";

export default function SideActions() {
  const handleEnquiryClick = (e) => {
    e.preventDefault();
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("open-enquiry-modal"));
    }
  };

  return (
    <aside className="side-actions" aria-label="Quick actions">
      <button
        className="side-actions__button"
        type="button"
        onClick={handleEnquiryClick}
        aria-label="Enquiry Now"
      >
        Enquiry Now
      </button>
      <a
        className="side-actions__button"
        href="#contact-us"
        aria-label="Download Brochure"
      >
        Download Brochure
      </a>
    </aside>
  );
}

