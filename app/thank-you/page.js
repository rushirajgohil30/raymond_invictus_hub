import ThankYouRedirect from "./ThankYouRedirect";
import "./thank-you.css";

export const metadata = {
  title: "Thank You | Raymond Invictus",
  robots: { index: false, follow: false },
};

const REDIRECT_SECONDS = 8;

export default function ThankYouPage() {
  return (
    <main className="thankyou">
      <div className="thankyou__inner">
        <img
          className="thankyou__logo"
          src="/logo/logo-1.png"
          alt="Raymond Invictus"
          width={1824}
          height={248}
        />

        <div className="thankyou__badge" aria-hidden="true">
          <svg
            width="34"
            height="34"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>

        <h1 className="thankyou__title">Thank You!</h1>
        <p className="thankyou__text">
          Your request has been received. Our sales advisory team will get in
          touch with you shortly to coordinate your visit.
        </p>

        <ThankYouRedirect seconds={REDIRECT_SECONDS} />
      </div>
    </main>
  );
}
