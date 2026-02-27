import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import {
  Search,
  Calendar,
  Clock,
  MapPin,
  User,
  CreditCard,
  Loader2,
  AlertCircle,
  XCircle,
} from "lucide-react";
import { format } from "date-fns";
import { el } from "date-fns/locale";
import { bookingLookupSchema, type BookingLookupData, type BookingWithDetails } from "@shared/schema";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

const statusLabels: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline"; className?: string }> = {
  pending: { label: "Εκκρεμεί", variant: "secondary" },
  confirmed: { label: "Επιβεβαιωμένη", variant: "default", className: "bg-success text-success-foreground" },
  cancelled: { label: "Ακυρωμένη", variant: "destructive" },
  waitlist: { label: "Λίστα Αναμονής", variant: "secondary", className: "bg-warning text-warning-foreground" },
  no_show: { label: "Απουσία", variant: "destructive" },
};

const paymentLabels: Record<string, { label: string; className?: string }> = {
  pending: { label: "Αναμονή πληρωμής" },
  paid: { label: "Πληρώθηκε", className: "bg-success text-success-foreground" },
  refunded: { label: "Επιστράφηκε", className: "bg-warning text-warning-foreground" },
  failed: { label: "Αποτυχία", className: "text-destructive" },
};

export default function BookingLookupPage() {
  const { toast } = useToast();
  const [booking, setBooking] = useState<BookingWithDetails | null>(null);
  const [searched, setSearched] = useState(false);

  const form = useForm<BookingLookupData>({
    resolver: zodResolver(bookingLookupSchema),
    defaultValues: {
      email: "",
      refCode: "",
    },
  });

  const lookupMutation = useMutation({
    mutationFn: async (data: BookingLookupData) => {
      const res = await apiRequest("POST", "/api/booking/lookup", data);
      return res.json();
    },
    onSuccess: (data: BookingWithDetails) => {
      setBooking(data);
      setSearched(true);
    },
    onError: (error: Error) => {
      setBooking(null);
      setSearched(true);
      toast({
        title: "Δεν βρέθηκε κράτηση",
        description: "Ελέγξτε τα στοιχεία και δοκιμάστε ξανά",
        variant: "destructive",
      });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/booking/cancel", {
        email: form.getValues("email"),
        refCode: form.getValues("refCode"),
      });
      return res.json();
    },
    onSuccess: () => {
      toast({
        title: "Η κράτηση ακυρώθηκε",
        description: "Θα λάβετε email επιβεβαίωσης ακύρωσης",
      });
      lookupMutation.mutate(form.getValues());
    },
    onError: (error: Error) => {
      toast({
        title: "Σφάλμα",
        description: error.message.includes(":")
          ? error.message.split(":").slice(1).join(":").trim()
          : error.message,
        variant: "destructive",
      });
    },
  });

  const onSubmit = (data: BookingLookupData) => {
    lookupMutation.mutate(data);
  };

  const canCancel = (): boolean => {
    if (!booking || booking.status !== "confirmed") return false;
    const startsAt = new Date(booking.session.startsAt);
    const hoursUntil = (startsAt.getTime() - Date.now()) / (1000 * 60 * 60);
    return hoursUntil >= 12;
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-10">
      <div className="mb-8">
        <h1 className="text-2xl md:text-3xl font-bold mb-2 flex items-center gap-2">
          <Search className="h-7 w-7 text-primary" />
          Έλεγχος Κράτησης
        </h1>
        <p className="text-muted-foreground">
          Εισάγετε τα στοιχεία σας για να δείτε την κράτησή σας
        </p>
      </div>

      <Card className="border-card-border mb-6">
        <CardContent className="p-5">
          <Form {...form}>
            <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <FormField
                  control={form.control}
                  name="email"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Email</FormLabel>
                      <FormControl>
                        <Input type="email" placeholder="email@example.com" {...field} data-testid="input-lookup-email" />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <FormField
                  control={form.control}
                  name="refCode"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Κωδικός Κράτησης</FormLabel>
                      <FormControl>
                        <Input
                          placeholder="GL-XXXXXX"
                          className="font-mono uppercase"
                          {...field}
                          onChange={(e) => field.onChange(e.target.value.toUpperCase())}
                          data-testid="input-lookup-ref"
                        />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
              </div>
              <Button
                type="submit"
                className="w-full"
                disabled={lookupMutation.isPending}
                data-testid="button-lookup"
              >
                {lookupMutation.isPending ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Search className="mr-2 h-4 w-4" />
                )}
                Αναζήτηση
              </Button>
            </form>
          </Form>
        </CardContent>
      </Card>

      {searched && !booking && (
        <Card className="border-card-border">
          <CardContent className="p-8 text-center">
            <AlertCircle className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-1" data-testid="text-not-found">
              Δεν βρέθηκε κράτηση
            </h3>
            <p className="text-muted-foreground text-sm">
              Ελέγξτε ότι το email και ο κωδικός κράτησης είναι σωστά
            </p>
          </CardContent>
        </Card>
      )}

      {booking && (
        <Card className="border-card-border" data-testid="card-booking-details">
          <CardContent className="p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div>
                <p className="text-sm text-muted-foreground">Κωδικός</p>
                <p className="font-mono text-lg font-bold" data-testid="text-booking-ref">
                  {booking.refCode}
                </p>
              </div>
              <div className="flex items-center gap-2 flex-wrap">
                <Badge
                  variant={statusLabels[booking.status || "pending"]?.variant || "secondary"}
                  className={statusLabels[booking.status || "pending"]?.className}
                  data-testid="badge-booking-status"
                >
                  {statusLabels[booking.status || "pending"]?.label}
                </Badge>
                {booking.payment && (
                  <Badge
                    variant="outline"
                    className={paymentLabels[booking.payment.status || "pending"]?.className}
                    data-testid="badge-payment-status"
                  >
                    <CreditCard className="h-3 w-3 mr-1" />
                    {paymentLabels[booking.payment.status || "pending"]?.label}
                  </Badge>
                )}
              </div>
            </div>

            <div className="border-t pt-4 space-y-3 text-sm">
              <h4 className="font-semibold">
                {booking.program?.nameEl || booking.program?.name}
              </h4>
              <div className="flex items-center gap-2">
                <Calendar className="h-4 w-4 text-muted-foreground" />
                <span className="capitalize">
                  {format(new Date(booking.session.startsAt), "EEEE, d MMMM yyyy", { locale: el })}
                </span>
              </div>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-muted-foreground" />
                <span>{format(new Date(booking.session.startsAt), "HH:mm")}</span>
              </div>
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-muted-foreground" />
                <span>{booking.session.location || "Παπανικολάου 143, Θεσσαλονίκη"}</span>
              </div>
              {booking.child && (
                <div className="flex items-center gap-2">
                  <User className="h-4 w-4 text-muted-foreground" />
                  <span>Παιδί: {booking.child.childName}</span>
                </div>
              )}
            </div>

            {canCancel() && (
              <div className="border-t pt-4">
                <Button
                  variant="destructive"
                  className="w-full"
                  onClick={() => cancelMutation.mutate()}
                  disabled={cancelMutation.isPending}
                  data-testid="button-cancel-booking"
                >
                  {cancelMutation.isPending ? (
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  ) : (
                    <XCircle className="mr-2 h-4 w-4" />
                  )}
                  Ακύρωση Κράτησης
                </Button>
                <p className="text-xs text-muted-foreground text-center mt-2">
                  Η ακύρωση πρέπει να γίνει τουλάχιστον 12 ώρες πριν το μάθημα
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
