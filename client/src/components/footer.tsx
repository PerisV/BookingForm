import { MapPin, Phone, Instagram, Mail } from "lucide-react";

export default function Footer() {
  return (
    <footer className="border-t bg-card" data-testid="footer">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="flex flex-col items-center md:items-start gap-4">
            <img
              src="/images/genius-logo.png"
              alt="GeniusLab"
              className="h-12 w-auto"
              onError={(e) => {
                (e.target as HTMLImageElement).src =
                  "https://i0.wp.com/geniuslab.gr/wp-content/uploads/2026/01/genius.png";
              }}
            />
            <p className="text-sm text-muted-foreground text-center md:text-left">
              Δημιουργικά εργαστήρια για παιδιά στη Θεσσαλονίκη
            </p>
          </div>

          <div className="flex flex-col items-center md:items-start gap-3">
            <h4 className="font-semibold text-sm uppercase tracking-wider">
              Επικοινωνία
            </h4>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <MapPin className="h-4 w-4 shrink-0" />
              <span>Παπανικολάου 143, Θεσσαλονίκη</span>
            </div>
            <a
              href="tel:+302313045155"
              className="flex items-center gap-2 text-sm text-muted-foreground transition-colors"
              data-testid="link-phone"
            >
              <Phone className="h-4 w-4 shrink-0" />
              <span>2313 045 155</span>
            </a>
            <a
              href="mailto:info@geniuslab.gr"
              className="flex items-center gap-2 text-sm text-muted-foreground transition-colors"
              data-testid="link-email"
            >
              <Mail className="h-4 w-4 shrink-0" />
              <span>info@geniuslab.gr</span>
            </a>
          </div>

          <div className="flex flex-col items-center md:items-start gap-3">
            <h4 className="font-semibold text-sm uppercase tracking-wider">
              Ακολουθήστε μας
            </h4>
            <a
              href="https://instagram.com/geniuslab.gr"
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-2 text-sm text-muted-foreground transition-colors"
              data-testid="link-instagram"
            >
              <Instagram className="h-4 w-4" />
              <span>@geniuslab.gr</span>
            </a>
            <a
              href="/privacy"
              className="text-sm text-muted-foreground transition-colors"
              data-testid="link-privacy"
            >
              Πολιτική Απορρήτου
            </a>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t text-center">
          <p className="text-xs text-muted-foreground">
            &copy; {new Date().getFullYear()} GeniusLab. All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  );
}
