import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { XCircle, ArrowLeft } from "lucide-react";

export default function CheckoutCancelPage() {
  return (
    <div className="max-w-lg mx-auto px-4 py-16">
      <Card className="border-card-border">
        <CardContent className="p-8 text-center">
          <div className="w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-6">
            <XCircle className="h-8 w-8 text-destructive" />
          </div>

          <h1 className="text-2xl font-bold mb-2" data-testid="text-cancel-title">
            Η πληρωμή ακυρώθηκε
          </h1>
          <p className="text-muted-foreground mb-8">
            Δεν χρεώθηκε η κάρτα σας. Μπορείτε να δοκιμάσετε ξανά ή να επιλέξετε
            διαφορετικό μάθημα.
          </p>

          <div className="space-y-3">
            <Link href="/schedule">
              <Button className="w-full bg-cta text-cta-foreground" data-testid="button-retry">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Επιστροφή στο Πρόγραμμα
              </Button>
            </Link>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
