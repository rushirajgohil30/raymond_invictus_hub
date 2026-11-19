"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function EnquiryModal() {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState({
    name: "",
    phone: "",
    email: "",
    configuration: "",
    visitDate: "",
  });

  useEffect(() => {
    const onOpen = () => {
      setIsOpen(true);
    };

    window.addEventListener("open-enquiry-modal", onOpen);

    const onKeyDown = (e) => {
      if (e.key === "Escape") setIsOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);

    const onGlobalClick = (e) => {
      const trigger = e.target.closest('a[href="#enquiry"], [data-open-enquiry]');
      if (trigger) {
        e.preventDefault();
        onOpen();
      }
    };
    document.addEventListener("click", onGlobalClick);

    return () => {
      window.removeEventListener("open-enquiry-modal", onOpen);
      window.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("click", onGlobalClick);
    };
  }, []);

  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const closeModal = () => setIsOpen(false);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (isSubmitting) return;
    setIsSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/enquiry", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      if (!res.ok) throw new Error("Request failed");
      setFormData({
        name: "",
        phone: "",
        email: "",
        configuration: "",
        visitDate: "",
      });
      setIsOpen(false);
      router.push("/thank-you");
    } catch {
      setError("Something went wrong. Please try again.");
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className={`enquiry-modal${isOpen ? " enquiry-modal--open" : ""}`}
      role="dialog"
      aria-modal="true"
      aria-labelledby="enquiry-modal-title"
    >
      <div className="enquiry-modal__backdrop" onClick={closeModal} />

      <div className="enquiry-modal__card">
        <button
          className="enquiry-modal__close"
          type="button"
          onClick={closeModal}
          aria-label="Close modal"
        >
          <svg
            width="18"
            height="18"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>

        <div className="enquiry-modal__media">
          <Image
            className="enquiry-modal__image"
            src="/images/bandra-worli-sea-link.jpg"
            alt="Bandra-Worli Sea Link bridge in Mumbai"
            fill
            sizes="(max-width: 860px) 100vw, 50vw"
            priority
          />
          <div className="enquiry-modal__media-scrim" />
        </div>

        <div className="enquiry-modal__body">
          <div className="enquiry-modal__eyebrow">
            <span>Enquire Now</span>
          </div>

          <h2 className="enquiry-modal__title" id="enquiry-modal-title">
            Contact Us
          </h2>

          <p className="enquiry-modal__subtitle">
            Plan your visit to experience the residences firsthand. Share your
            details and our team will assist you with your preferred site visit date.
          </p>

          <form className="enquiry-modal__form" onSubmit={handleSubmit}>
              <div className="enquiry-modal__field">
                <label className="enquiry-modal__label" htmlFor="enquiry-name">
                  Name<sup>*</sup>
                </label>
                <input
                  className="enquiry-modal__input"
                  id="enquiry-name"
                  name="name"
                  type="text"
                  required
                  placeholder="John Doe"
                  value={formData.name}
                  onChange={handleChange}
                />
              </div>

              <div className="enquiry-modal__field">
                <label className="enquiry-modal__label" htmlFor="enquiry-phone">
                  Mobile Number<sup>*</sup>
                </label>
                <input
                  className="enquiry-modal__input"
                  id="enquiry-phone"
                  name="phone"
                  type="tel"
                  required
                  placeholder="+91 78965 96325"
                  value={formData.phone}
                  onChange={handleChange}
                />
              </div>

              <div className="enquiry-modal__field">
                <label className="enquiry-modal__label" htmlFor="enquiry-email">
                  Email Address<sup>*</sup>
                </label>
                <input
                  className="enquiry-modal__input"
                  id="enquiry-email"
                  name="email"
                  type="email"
                  required
                  placeholder="johndoe@gmail.com"
                  value={formData.email}
                  onChange={handleChange}
                />
              </div>

              <div className="enquiry-modal__row">
                <div className="enquiry-modal__field">
                  <label
                    className="enquiry-modal__label"
                    htmlFor="enquiry-config"
                  >
                    Preferred Configuration<sup>*</sup>
                  </label>
                  <select
                    className="enquiry-modal__select"
                    id="enquiry-config"
                    name="configuration"
                    required
                    value={formData.configuration}
                    onChange={handleChange}
                  >
                    <option value="" disabled>
                      Select
                    </option>
                    <option value="3bhk">3 BHK Residences</option>
                    <option value="4bhk">4 BHK Residences</option>
                    <option value="duplex">Duplex / Penthouse</option>
                  </select>
                </div>

                <div className="enquiry-modal__field">
                  <label className="enquiry-modal__label" htmlFor="enquiry-date">
                    Preferred Site Visit Date<sup>*</sup>
                  </label>
                  <input
                    className="enquiry-modal__input"
                    id="enquiry-date"
                    name="visitDate"
                    type="date"
                    required
                    value={formData.visitDate}
                    onChange={handleChange}
                  />
                </div>
              </div>

              {error && (
                <p role="alert" style={{ color: "#b3261e", fontSize: "0.85rem" }}>
                  {error}
                </p>
              )}

              <button
                className="enquiry-modal__submit"
                type="submit"
                disabled={isSubmitting}
              >
                {isSubmitting ? "Submitting..." : "Submit"}
              </button>
            </form>
        </div>
      </div>
    </div>
  );
}

