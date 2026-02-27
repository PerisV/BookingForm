import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Calendar, Users, Loader2, MoreHorizontal, Pencil, CalendarClock, Trash2, ClipboardList } from "lucide-react";
import { format } from "date-fns";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Program, SessionWithProgram } from "@shared/schema";

type FormMode = "create" | "edit" | "postpone";

const defaultForm = {
  programId: "",
  startsAt: "",
  capacity: "8",
  instructor: "",
  location: "Παπανικολάου 143, Θεσσαλονίκη",
};

export default function AdminSessionsPage() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [formMode, setFormMode] = useState<FormMode>("create");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [cancelId, setCancelId] = useState<string | null>(null);
  const [cancelBookingCount, setCancelBookingCount] = useState(0);
  const [formData, setFormData] = useState(defaultForm);

  const { data: programs } = useQuery<Program[]>({
    queryKey: ["/api/programs"],
  });

  const { data: sessions, isLoading } = useQuery<SessionWithProgram[]>({
    queryKey: ["/api/admin/sessions"],
  });

  function closeDialog() {
    setDialogOpen(false);
    setEditingId(null);
    setFormMode("create");
    setFormData(defaultForm);
  }

  function openCreate() {
    setFormMode("create");
    setEditingId(null);
    setFormData(defaultForm);
    setDialogOpen(true);
  }

  function openEdit(s: SessionWithProgram) {
    setFormMode("edit");
    setEditingId(s.id);
    setFormData({
      programId: s.programId,
      startsAt: format(new Date(s.startsAt), "yyyy-MM-dd'T'HH:mm"),
      capacity: String(s.capacity),
      instructor: s.instructor || "",
      location: s.location || "Παπανικολάου 143, Θεσσαλονίκη",
    });
    setDialogOpen(true);
  }

  function openPostpone(s: SessionWithProgram) {
    setFormMode("postpone");
    setEditingId(s.id);
    setFormData({
      programId: s.programId,
      startsAt: "",
      capacity: String(s.capacity),
      instructor: s.instructor || "",
      location: s.location || "Παπανικολάου 143, Θεσσαλονίκη",
    });
    setDialogOpen(true);
  }

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/admin/sessions", {
        programId: formData.programId,
        startsAt: new Date(formData.startsAt).toISOString(),
        capacity: parseInt(formData.capacity),
        instructor: formData.instructor || null,
        location: formData.location,
      });
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Session created successfully" });
      closeDialog();
      queryClient.invalidateQueries({ queryKey: ["/api/admin/sessions"] });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      const payload: Record<string, any> = {};
      if (formMode === "edit") {
        payload.programId = formData.programId;
        payload.startsAt = new Date(formData.startsAt).toISOString();
        payload.capacity = parseInt(formData.capacity);
        payload.instructor = formData.instructor || null;
        payload.location = formData.location;
      } else {
        payload.startsAt = new Date(formData.startsAt).toISOString();
      }
      const res = await apiRequest("PATCH", `/api/admin/sessions/${editingId}`, payload);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: formMode === "postpone" ? "Session postponed" : "Session updated" });
      closeDialog();
      queryClient.invalidateQueries({ queryKey: ["/api/admin/sessions"] });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const cancelMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/admin/sessions/${id}`);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Session cancelled", description: "All bookings have been cancelled and marked for refund." });
      setCancelId(null);
      queryClient.invalidateQueries({ queryKey: ["/api/admin/sessions"] });
      queryClient.invalidateQueries({ queryKey: ["/api/admin/bookings"] });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  function handleSubmit() {
    if (formMode === "create") {
      createMutation.mutate();
    } else {
      updateMutation.mutate();
    }
  }

  const isPending = createMutation.isPending || updateMutation.isPending;
  const isValid = formMode === "postpone"
    ? !!formData.startsAt
    : !!formData.programId && !!formData.startsAt;

  const dialogTitle = formMode === "create"
    ? "Create New Session"
    : formMode === "edit"
    ? "Edit Session"
    : "Postpone Session";

  const submitLabel = formMode === "create"
    ? "Create Session"
    : formMode === "edit"
    ? "Save Changes"
    : "Postpone Session";

  const statusColor = (status: string | null) => {
    switch (status) {
      case "scheduled": return "bg-success text-success-foreground";
      case "cancelled": return "";
      case "completed": return "";
      default: return "";
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold">Sessions</h1>
          <p className="text-muted-foreground">Manage class sessions</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(v) => { if (!v) closeDialog(); else setDialogOpen(true); }}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-session" onClick={openCreate}>
              <Plus className="mr-2 h-4 w-4" />
              New Session
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>{dialogTitle}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              {formMode !== "postpone" && (
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Program</label>
                  <Select value={formData.programId} onValueChange={(v) => setFormData({ ...formData, programId: v })}>
                    <SelectTrigger data-testid="select-session-program">
                      <SelectValue placeholder="Select program" />
                    </SelectTrigger>
                    <SelectContent>
                      {programs?.map((p) => (
                        <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
              <div>
                <label className="text-sm font-medium mb-1.5 block">
                  {formMode === "postpone" ? "New Date & Time" : "Date & Time"}
                </label>
                <Input
                  type="datetime-local"
                  value={formData.startsAt}
                  onChange={(e) => setFormData({ ...formData, startsAt: e.target.value })}
                  data-testid="input-session-date"
                />
              </div>
              {formMode !== "postpone" && (
                <>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium mb-1.5 block">Capacity</label>
                      <Input
                        type="number"
                        value={formData.capacity}
                        onChange={(e) => setFormData({ ...formData, capacity: e.target.value })}
                        data-testid="input-session-capacity"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium mb-1.5 block">Instructor</label>
                      <Input
                        value={formData.instructor}
                        onChange={(e) => setFormData({ ...formData, instructor: e.target.value })}
                        placeholder="Optional"
                        data-testid="input-session-instructor"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="text-sm font-medium mb-1.5 block">Location</label>
                    <Input
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      data-testid="input-session-location"
                    />
                  </div>
                </>
              )}
              <Button
                className="w-full"
                onClick={handleSubmit}
                disabled={isPending || !isValid}
                data-testid="button-save-session"
              >
                {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {submitLabel}
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <Card className="border-card-border">
        <CardContent className="p-0">
          {isLoading ? (
            <div className="p-4 space-y-3">
              {[1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-12 w-full" />
              ))}
            </div>
          ) : sessions && sessions.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Program</TableHead>
                    <TableHead>Date & Time</TableHead>
                    <TableHead>Instructor</TableHead>
                    <TableHead>Capacity</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sessions.map((s) => (
                    <TableRow key={s.id} data-testid={`row-session-${s.id}`} className={s.status === "cancelled" ? "opacity-50" : ""}>
                      <TableCell className="font-medium">
                        {s.program?.name || "Unknown"}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 text-sm">
                          <Calendar className="h-3.5 w-3.5 text-muted-foreground" />
                          {format(new Date(s.startsAt), "dd/MM/yyyy HH:mm")}
                        </div>
                      </TableCell>
                      <TableCell>{s.instructor || "-"}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1 text-sm">
                          <Users className="h-3.5 w-3.5 text-muted-foreground" />
                          {s.totalBookings}/{s.capacity}
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={s.status === "cancelled" ? "destructive" : "secondary"}
                          className={statusColor(s.status)}
                        >
                          {s.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Link href={`/admin/sessions/${s.id}`}>
                            <Button variant="ghost" size="icon" data-testid={`button-roster-${s.id}`} title="View Roster">
                              <ClipboardList className="h-4 w-4" />
                            </Button>
                          </Link>
                          {s.status === "scheduled" && (
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" size="icon" data-testid={`button-actions-${s.id}`}>
                                  <MoreHorizontal className="h-4 w-4" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="end">
                                <DropdownMenuItem onClick={() => openEdit(s)} data-testid={`menu-edit-${s.id}`}>
                                  <Pencil className="h-4 w-4 mr-2" />
                                  Edit Session
                                </DropdownMenuItem>
                                <DropdownMenuItem onClick={() => openPostpone(s)} data-testid={`menu-postpone-${s.id}`}>
                                  <CalendarClock className="h-4 w-4 mr-2" />
                                  Postpone
                                </DropdownMenuItem>
                                <DropdownMenuSeparator />
                                <DropdownMenuItem
                                  className="text-destructive focus:text-destructive"
                                  onClick={() => { setCancelId(s.id); setCancelBookingCount(s.totalBookings); }}
                                  data-testid={`menu-cancel-${s.id}`}
                                >
                                  <Trash2 className="h-4 w-4 mr-2" />
                                  Cancel Session
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          )}
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          ) : (
            <div className="text-center py-12">
              <Calendar className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
              <p className="font-medium">No sessions yet</p>
              <p className="text-sm text-muted-foreground">Create your first session to get started</p>
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={!!cancelId} onOpenChange={(v) => { if (!v) setCancelId(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Cancel Session</AlertDialogTitle>
            <AlertDialogDescription>
              This will cancel the session and all associated bookings
              {cancelBookingCount > 0
                ? ` (${cancelBookingCount} active booking${cancelBookingCount > 1 ? "s" : ""} will be cancelled and marked for refund)`
                : ""
              }. This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-dismiss">Keep Session</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => cancelId && cancelMutation.mutate(cancelId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-cancel-session"
            >
              {cancelMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Cancel Session
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
