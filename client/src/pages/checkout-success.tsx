import { Link, useSearch } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { CheckCircle2, Calendar, Search, Copy, Check } from "lucide-react";
import { useState } from "react";

export default function CheckoutSuccessPage() {
  const searchString = useSearch();
  const params = new URLSearchParams(searchString);
  const refCode = params.get("ref") || params.get("ref_code") || "";
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText(refCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-16">
      <Card className="border-card-border">
        <CardContent className="p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-success/10 flex items-center justify-center mx-auto mb-6">
            <CheckCircle2 className="h-8 w-8 text-success" />
          </div>

          <h1 className="text-2xl font-bold mb-2" data-testid="text-success-title">
            Η κράτησή σας ολοκληρώθηκε!
          </h1>
          <p className="text-muted-foreground mb-6">
            Θα λάβετε email επιβεβαίωσης στο email σας.
          </p>

          {refCode && (
            <div className="mb-8">
              <p className="text-sm text-muted-foreground mb-2">Κωδικός Κράτησης</p>
              <div className="flex items-center justify-center gap-2">
                <span
                  className="text-3xl font-bold tracking-wider text-primary font-mono"
                  data-testid="text-ref-code"
                >
                  {refCode}
                </span>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={handleCopy}
                  data-testid="button-copy-ref"
                >
                  {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
                </Button>
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Κρατήστε αυτόν τον κωδικό για έλεγχο ή ακύρωση
              </p>
            </div>
          )}

          <div className="space-y-3">
            <Link href="/schedule">
              <Button className="w-full bg-cta text-cta-foreground" data-testid="button-book-another">
                <Calendar className="mr-2 h-4 w-4" />
                Κράτηση Νέου Μαθήματος
              </Button>
            </Link>
            <Link href="/booking">
              <Button variant="outline" className="w-full" data-testid="button-check-booking">
                <Search className="mr-2 h-4 w-4" />
                Έλεγχος Κράτησης
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
