import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Search, BookOpen, CreditCard } from "lucide-react";
import { format } from "date-fns";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { BookingWithDetails } from "@shared/schema";

export default function AdminBookingsPage() {
  const { toast } = useToast();
  const [statusFilter, setStatusFilter] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");

  const { data: bookings, isLoading } = useQuery<BookingWithDetails[]>({
    queryKey: ["/api/admin/bookings", statusFilter !== "all" ? `?status=${statusFilter}` : ""],
  });

  const updateMutation = useMutation({
    mutationFn: async ({ bookingId, status }: { bookingId: string; status: string }) => {
      const res = await apiRequest("PUT", `/api/admin/bookings/${bookingId}`, { status });
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Booking updated" });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/bookings"] });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const filtered = bookings?.filter((b) => {
    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    return (
      b.refCode.toLowerCase().includes(term) ||
      b.customer?.fullName?.toLowerCase().includes(term) ||
      b.customer?.email?.toLowerCase().includes(term) ||
      b.child?.childName?.toLowerCase().includes(term)
    );
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Bookings</h1>
        <p className="text-muted-foreground">All bookings across sessions</p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search by name, email, ref code..."
            className="pl-9"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            data-testid="input-search-bookings"
          />
        </div>
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="w-48" data-testid="select-status-filter">
            <SelectValue placeholder="All statuses" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="pending">Pending</SelectItem>
            <SelectItem value="confirmed">Confirmed</SelectItem>
            <SelectItem value="cancelled">Cancelled</SelectItem>
            <SelectItem value="no_show">No Show</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card className="border-card-border">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-4 space-y-3">
              {[1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
            </div>
          ) : filtered && filtered.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Ref</TableHead>
                    <TableHead>Program</TableHead>
                    <TableHead>Child</TableHead>
                    <TableHead>Parent</TableHead>
                    <TableHead>Date</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Payment</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filtered.map((b) => (
                    <TableRow key={b.id} data-testid={`row-booking-${b.id}`}>
                      <TableCell className="font-mono text-xs">{b.refCode}</TableCell>
                      <TableCell>{b.program?.name || "-"}</TableCell>
                      <TableCell>{b.child?.childName || "-"}</TableCell>
                      <TableCell>
                        <div>
                          <span className="font-medium">{b.customer?.fullName}</span>
                          <br />
                          <span className="text-xs text-muted-foreground">{b.customer?.email}</span>
                        </div>
                      </TableCell>
                      <TableCell className="text-sm">
                        {format(new Date(b.session?.startsAt || b.createdAt!), "dd/MM/yy HH:mm")}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            b.status === "confirmed" ? "default" :
                            b.status === "cancelled" || b.status === "no_show" ? "destructive" : "secondary"
                          }
                          className={b.status === "confirmed" ? "bg-success text-success-foreground" : ""}
                        >
                          {b.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className={b.payment?.status === "paid" ? "bg-success text-success-foreground" : ""}>
                          <CreditCard className="h-3 w-3 mr-1" />
                          {b.payment?.status || "-"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {b.status === "confirmed" && (
                          <Button
                            variant="destructive"
                            size="sm"
                            onClick={() => updateMutation.mutate({ bookingId: b.id, status: "cancelled" })}
                            disabled={updateMutation.isPending}
                            data-testid={`button-cancel-booking-${b.id}`}
                          >
                            Cancel
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12">
              <BookOpen className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
              <p className="font-medium">No bookings found</p>
              <p className="text-sm text-muted-foreground">
                {searchTerm ? "Try a different search term" : "Bookings will appear here"}
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
