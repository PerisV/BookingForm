import { useQuery, useMutation } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Skeleton } from "@/components/ui/skeleton";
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
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Pencil, Trash2, BookOpen, Loader2 } from "lucide-react";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";
import type { Program } from "@shared/schema";

const emptyForm = {
  name: "",
  nameEl: "",
  description: "",
  descriptionEl: "",
  ageRange: "",
  priceCents: "",
  durationMinutes: "60",
  color: "#8B5CF6",
  sortOrder: "0",
};

export default function AdminProgramsPage() {
  const { toast } = useToast();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formData, setFormData] = useState(emptyForm);

  const { data: programs, isLoading } = useQuery<Program[]>({
    queryKey: ["/api/admin/programs"],
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/admin/programs", {
        ...formData,
        priceCents: parseInt(formData.priceCents),
        durationMinutes: parseInt(formData.durationMinutes),
        sortOrder: parseInt(formData.sortOrder),
      });
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Program created successfully" });
      closeDialog();
      queryClient.invalidateQueries({ queryKey: ["/api/admin/programs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/programs"] });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("PATCH", `/api/admin/programs/${editingId}`, {
        ...formData,
        priceCents: parseInt(formData.priceCents),
        durationMinutes: parseInt(formData.durationMinutes),
        sortOrder: parseInt(formData.sortOrder),
      });
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Program updated successfully" });
      closeDialog();
      queryClient.invalidateQueries({ queryKey: ["/api/admin/programs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/programs"] });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await apiRequest("DELETE", `/api/admin/programs/${id}`);
      return res.json();
    },
    onSuccess: () => {
      toast({ title: "Program deactivated" });
      setDeleteId(null);
      queryClient.invalidateQueries({ queryKey: ["/api/admin/programs"] });
      queryClient.invalidateQueries({ queryKey: ["/api/programs"] });
    },
    onError: (error: Error) => {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    },
  });

  function closeDialog() {
    setDialogOpen(false);
    setEditingId(null);
    setFormData(emptyForm);
  }

  function openEdit(program: Program) {
    setEditingId(program.id);
    setFormData({
      name: program.name,
      nameEl: program.nameEl || "",
      description: program.description || "",
      descriptionEl: program.descriptionEl || "",
      ageRange: program.ageRange || "",
      priceCents: String(program.priceCents),
      durationMinutes: String(program.durationMinutes || 60),
      color: program.color || "#8B5CF6",
      sortOrder: String(program.sortOrder || 0),
    });
    setDialogOpen(true);
  }

  function handleSubmit() {
    if (editingId) {
      updateMutation.mutate();
    } else {
      createMutation.mutate();
    }
  }

  const isPending = createMutation.isPending || updateMutation.isPending;
  const isValid = formData.name.trim() && formData.priceCents && parseInt(formData.priceCents) > 0;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold" data-testid="text-programs-title">Programs</h1>
          <p className="text-muted-foreground">Manage course types and pricing</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={(v) => { if (!v) closeDialog(); else setDialogOpen(true); }}>
          <DialogTrigger asChild>
            <Button data-testid="button-create-program" onClick={() => { setEditingId(null); setFormData(emptyForm); }}>
              <Plus className="mr-2 h-4 w-4" />
              New Program
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{editingId ? "Edit Program" : "Create New Program"}</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 pt-2">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Name (EN)</label>
                  <Input
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="e.g. Sensory Tales"
                    data-testid="input-program-name"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Name (GR)</label>
                  <Input
                    value={formData.nameEl}
                    onChange={(e) => setFormData({ ...formData, nameEl: e.target.value })}
                    placeholder="e.g. Αισθητηριακά Παραμύθια"
                    data-testid="input-program-nameEl"
                  />
                </div>
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">Description (EN)</label>
                <Textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={2}
                  data-testid="input-program-description"
                />
              </div>
              <div>
                <label className="text-sm font-medium mb-1.5 block">Description (GR)</label>
                <Textarea
                  value={formData.descriptionEl}
                  onChange={(e) => setFormData({ ...formData, descriptionEl: e.target.value })}
                  rows={2}
                  data-testid="input-program-descriptionEl"
                />
              </div>
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Age Range</label>
                  <Input
                    value={formData.ageRange}
                    onChange={(e) => setFormData({ ...formData, ageRange: e.target.value })}
                    placeholder="e.g. 2-4 ετών"
                    data-testid="input-program-ageRange"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Price (cents)</label>
                  <Input
                    type="number"
                    value={formData.priceCents}
                    onChange={(e) => setFormData({ ...formData, priceCents: e.target.value })}
                    placeholder="1500"
                    data-testid="input-program-price"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Duration (min)</label>
                  <Input
                    type="number"
                    value={formData.durationMinutes}
                    onChange={(e) => setFormData({ ...formData, durationMinutes: e.target.value })}
                    data-testid="input-program-duration"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Color</label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={formData.color}
                      onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                      className="h-9 w-12 rounded border cursor-pointer"
                      data-testid="input-program-color"
                    />
                    <Input
                      value={formData.color}
                      onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                      className="flex-1"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-sm font-medium mb-1.5 block">Sort Order</label>
                  <Input
                    type="number"
                    value={formData.sortOrder}
                    onChange={(e) => setFormData({ ...formData, sortOrder: e.target.value })}
                    data-testid="input-program-sortOrder"
                  />
                </div>
              </div>
              <Button
                className="w-full"
                onClick={handleSubmit}
                disabled={isPending || !isValid}
                data-testid="button-save-program"
              >
                {isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                {editingId ? "Save Changes" : "Create Program"}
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
          ) : programs && programs.length > 0 ? (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Color</TableHead>
                    <TableHead>Name</TableHead>
                    <TableHead>Name (GR)</TableHead>
                    <TableHead>Age Range</TableHead>
                    <TableHead>Price</TableHead>
                    <TableHead>Duration</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {programs.map((p) => (
                    <TableRow key={p.id} data-testid={`row-program-${p.id}`}>
                      <TableCell>
                        <div
                          className="w-6 h-6 rounded-full border"
                          style={{ backgroundColor: p.color || "#888" }}
                        />
                      </TableCell>
                      <TableCell className="font-medium">{p.name}</TableCell>
                      <TableCell>{p.nameEl || "-"}</TableCell>
                      <TableCell>{p.ageRange || "-"}</TableCell>
                      <TableCell>€{((p.priceCents || 0) / 100).toFixed(2)}</TableCell>
                      <TableCell>{p.durationMinutes || 60} min</TableCell>
                      <TableCell>
                        <Badge variant={p.active ? "secondary" : "destructive"}>
                          {p.active ? "Active" : "Inactive"}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => openEdit(p)}
                            data-testid={`button-edit-program-${p.id}`}
                          >
                            <Pencil className="h-4 w-4" />
                          </Button>
                          {p.active && (
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={() => setDeleteId(p.id)}
                              data-testid={`button-delete-program-${p.id}`}
                            >
                              <Trash2 className="h-4 w-4 text-destructive" />
                            </Button>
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
              <BookOpen className="h-10 w-10 mx-auto text-muted-foreground mb-3" />
              <p className="font-medium">No programs yet</p>
              <p className="text-sm text-muted-foreground">Create your first program to get started</p>
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog open={!!deleteId} onOpenChange={(v) => { if (!v) setDeleteId(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Deactivate Program</AlertDialogTitle>
            <AlertDialogDescription>
              This will hide the program from public listings. Existing sessions and bookings will not be affected. You can reactivate it later by editing the program.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel data-testid="button-cancel-delete">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => deleteId && deleteMutation.mutate(deleteId)}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-testid="button-confirm-delete"
            >
              {deleteMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Deactivate
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
