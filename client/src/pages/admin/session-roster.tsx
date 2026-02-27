import { useQuery, useMutation } from "@tanstack/react-query";
import { useParams, Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  ArrowLeft,
  Calendar,
  Clock,
  Download,
  User,
  CreditCard,
  Phone,
  Mail,
  Loader2,
} from "lucide-react";
import { format } from "date-fns";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { SessionWithProgram, BookingWithDetails } from "@shared/schema";

const statusBadge = (status: string | null) => {
  switch (status) {
    case "confirmed": return { label: "Confirmed", className: "bg-success text-success-foreground" };
    case "pending": return { label: "Pending", className: "" };
    case "cancelled": return { label: "Cancelled", className: "" };
    case "no_show": return { label: "No Show", className: "" };
    default: return { label: status || "Unknown", className: "" };
  }
};

const paymentBadge = (status: string | null) => {
  switch (status) {
    case "paid": return { label: "Paid", className: "bg-success text-success-foreground" };
    case "pending": return { label: "Pending", className: "bg-warning text-warning-foreground" };
    case "refunded": return { label: "Refunded", className: "" };
    case "failed": return { label: "Failed", className: "" };
    default: return { label: status || "-", className: "" };
  }
};

interface RosterData {
  session: SessionWithProgram;
  bookings: BookingWithDetails[];
}

export default function SessionRosterPage() {
  const { id } = useParams<{ id: string }>();
  const { toast } = useToast();

  const { data, isLoading } = useQuery<RosterData>({
    queryKey: ["/api/admin/sessions", id, "roster"],
  });

  const updateBookingMutation = useMutation({
    mutationFn: async ({ bookingId, status }: { bookingId: string; status: string }) => {
      const res = await apiRequest("PUT", `/api/admin/bookings/${bookingId}`, { status });
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Booking updated" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/sessions", id, "roster"] });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const handleExportCSV = () => {
    if (!data) return;
    const headers = ["Child Name", "Parent Name", "Phone", "Email", "Booking Status", "Payment Status", "Ref Code"];
    const rows = data.bookings.map((b) => [
      b.child?.childName || "",
      b.customer?.fullName || "",
      b.customer?.phone || "",
      b.customer?.email || "",
      b.status || "",
      b.payment?.status || "",
      b.refCode,
    ]);
    const csv = [headers, ...rows].map((r) => r.map((c) => `"${c}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `roster-${id}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 w-full" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-12">
        <p className="font-medium">Session not found</p>
      </div>
    );
  }

  const { session, bookings } = data;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-4 flex-wrap">
        <div>
          <Link href="/admin/sessions">
            <Button variant="ghost" size="sm" className="mb-2">
              <ArrowLeft className="mr-1 h-4 w-4" />
              Back to Sessions
            </Button>
          </Link>
          <h1 className="text-2xl font-bold">
            {session.program?.name} - Roster
          </h1>
          <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1 flex-wrap">
            <span className="flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5" />
              {format(new Date(session.startsAt), "dd/MM/yyyy")}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" />
              {format(new Date(session.startsAt), "HH:mm")}
            </span>
            <span>{bookings.length}/{session.capacity} booked</span>
          </div>
        </div>
        <Button variant="outline" onClick={handleExportCSV} data-testid="button-export-csv">
          <Download className="mr-2 h-4 w-4" />
          Export CSV
        </Button>
      </div>

      <Card className="border-card-border">
        <CardContent className="p-0">
          {bookings.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Child</TableHead>
                    <TableHead>Parent</TableHead>
                    <TableHead>Contact</TableHead>
                    <TableHead>Booking</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead>Ref</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {bookings.map((b) => {
                    const bs = statusBadge(b.status);
                    const ps = paymentBadge(b.payment?.status || null);
                    return (
                      <TableRow key={b.id} data-testid={`row-booking-${b.id}`}>
                        <TableCell>
                          <div className="flex items-center gap-1.5">
                            <User className="h-3.5 w-3.5 text-muted-foreground" />
                            <span className="font-medium">{b.child?.childName || "-"}</span>
                          </div>
                        </TableCell>
                        <TableCell>{b.customer?.fullName || "-"}</TableCell>
                        <TableCell>
                          <div className="space-y-0.5 text-sm">
                            <div className="flex items-center gap-1">
                              <Phone className="h-3 w-3 text-muted-foreground" />
                              {b.customer?.phone || "-"}
                            </div>
                            <div className="flex items-center gap-1">
                              <Mail className="h-3 w-3 text-muted-foreground" />
                              {b.customer?.email || "-"}
                            </div>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={b.status === "cancelled" || b.status === "no_show" ? "destructive" : "secondary"}
                            className={bs.className}
                          >
                            {bs.label}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={ps.className}>
                            <CreditCard className="h-3 w-3 mr-1" />
                            {ps.label}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <span className="font-mono text-xs">{b.refCode}</span>
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-1 flex-wrap">
                            {b.status === "confirmed" && (
                              <>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => updateBookingMutation.mutate({ bookingId: b.id, status: "no_show" })}
                                  disabled={updateBookingMutation.isPending}
                                  data-testid={`button-noshow-${b.id}`}
                                >
                                  No Show
                                </Button>
                                <Button
                                  variant="destructive"
                                  size="sm"
                                  onClick={() => updateBookingMutation.mutate({ bookingId: b.id, status: "cancelled" })}
                                  disabled={updateBookingMutation.isPending}
                                  data-testid={`button-cancel-${b.id}`}
                                >
                                  Cancel
                                </Button>
                              </>
                            )}
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12">
              <User className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
              <p className="font-medium">No bookings yet</p>
              <p className="text-sm text-muted-foreground">This session has no bookings</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
