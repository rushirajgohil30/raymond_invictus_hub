"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

export default function ThankYouRedirect({ seconds = 8 }) {
  const router = useRouter();
  const [remaining, setRemaining] = useState(seconds);

  useEffect(() => {
    const tick = setInterval(() => {
      setRemaining((n) => (n > 0 ? n - 1 : 0));
    }, 1000);

    const redirect = setTimeout(() => {
      router.push("/");
    }, seconds * 1000);

    return () => {
      clearInterval(tick);
      clearTimeout(redirect);
    };
  }, [router, seconds]);

  return (
    <p className="thankyou__redirect" aria-live="polite">
      Redirecting to the home page in {remaining} second
      {remaining === 1 ? "" : "s"}…{" "}
      <a className="thankyou__link" href="/">
        Go now
      </a>
    </p>
  );
}
