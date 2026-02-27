import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

export default function CookieConsent() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    const consent = localStorage.getItem("cookie_consent");
    if (!consent) {
      setVisible(true);
    }
  }, []);

  function accept() {
    localStorage.setItem("cookie_consent", "accepted");
    setVisible(false);
  }

  function decline() {
    localStorage.setItem("cookie_consent", "essential_only");
    setVisible(false);
  }

  if (!visible) return null;

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-[100] bg-card border-t shadow-lg"
      data-testid="cookie-consent-banner"
    >
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <p className="text-sm text-muted-foreground flex-1">
            Χρησιμοποιούμε cookies για τη λειτουργία της ιστοσελίδας και τη βελτίωση
            της εμπειρίας σας. Διαβάστε την{" "}
            <Link href="/privacy" className="underline text-primary">
              Πολιτική Απορρήτου
            </Link>{" "}
            για περισσότερες πληροφορίες.
          </p>
          <div className="flex items-center gap-2 shrink-0">
            <Button
              variant="outline"
              size="sm"
              onClick={decline}
              data-testid="button-cookie-decline"
            >
              Μόνο απαραίτητα
            </Button>
            <Button
              size="sm"
              onClick={accept}
              data-testid="button-cookie-accept"
            >
              Αποδοχή
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
