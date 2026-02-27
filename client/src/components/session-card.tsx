import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Calendar, Clock, MapPin, User, Users } from "lucide-react";
import type { SessionWithProgram } from "@shared/schema";
import { format } from "date-fns";
import { el } from "date-fns/locale";

function SpotsIndicator({ spotsLeft, capacity }: { spotsLeft: number; capacity: number }) {
  const percentage = (spotsLeft / capacity) * 100;
  let variant: "default" | "secondary" | "destructive" = "default";
  let label = "";

  if (spotsLeft === 0) {
    variant = "destructive";
    label = "Πλήρες";
  } else if (spotsLeft <= 3) {
    variant = "secondary";
    label = `${spotsLeft} θέσεις`;
  } else {
    label = `${spotsLeft} θέσεις`;
  }

  return (
    <div className="flex items-center gap-2">
      <Badge
        variant={variant}
        className={
          spotsLeft === 0
            ? ""
            : spotsLeft <= 3
            ? "bg-warning text-warning-foreground"
            : "bg-success text-success-foreground"
        }
        data-testid={`badge-spots-${spotsLeft === 0 ? "full" : "available"}`}
      >
        {label}
      </Badge>
      <div className="flex-1 h-1.5 bg-muted rounded-full max-w-20">
        <div
          className={`h-full rounded-full transition-all ${
            spotsLeft === 0
              ? "bg-destructive"
              : spotsLeft <= 3
              ? "bg-warning"
              : "bg-success"
          }`}
          style={{ width: `${Math.max(100 - percentage, 5)}%` }}
        />
      </div>
    </div>
  );
}

export default function SessionCard({ session }: { session: SessionWithProgram }) {
  const startsAt = new Date(session.startsAt);
  const dayName = format(startsAt, "EEEE", { locale: el });
  const dateStr = format(startsAt, "d MMMM yyyy", { locale: el });
  const timeStr = format(startsAt, "HH:mm");
  const durationMins = session.durationMinutes || 60;

  return (
    <Card
      className="border-card-border bg-card hover-elevate"
      data-testid={`card-session-${session.id}`}
    >
      <CardContent className="p-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 mb-1.5 flex-wrap">
              <h3 className="font-semibold">
                {session.program?.nameEl || session.program?.name}
              </h3>
              {session.program?.ageRange && (
                <Badge variant="outline" className="text-xs">
                  {session.program.ageRange}
                </Badge>
              )}
            </div>

            <div className="flex items-center gap-4 text-sm text-muted-foreground flex-wrap">
              <span className="flex items-center gap-1">
                <Calendar className="h-3.5 w-3.5" />
                <span className="capitalize">{dayName}</span>, {dateStr}
              </span>
              <span className="flex items-center gap-1">
                <Clock className="h-3.5 w-3.5" />
                {timeStr} ({durationMins}')
              </span>
            </div>

            <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1 flex-wrap">
              {session.instructor && (
                <span className="flex items-center gap-1">
                  <User className="h-3.5 w-3.5" />
                  {session.instructor}
                </span>
              )}
              <span className="flex items-center gap-1">
                <MapPin className="h-3.5 w-3.5" />
                {session.location || "Παπανικολάου 143"}
              </span>
            </div>
          </div>

          <div className="flex flex-col items-end gap-2 shrink-0">
            <SpotsIndicator
              spotsLeft={session.spotsLeft}
              capacity={session.capacity}
            />
            <div className="flex items-center gap-2">
              <span className="text-lg font-bold">
                {((session.program?.priceCents || 0) / 100).toFixed(0)}&euro;
              </span>
              <Link href={`/session/${session.id}`}>
                <Button
                  size="sm"
                  className={
                    session.spotsLeft > 0
                      ? "bg-cta text-cta-foreground"
                      : ""
                  }
                  variant={session.spotsLeft > 0 ? "default" : "secondary"}
                  data-testid={`button-book-session-${session.id}`}
                >
                  {session.spotsLeft > 0 ? "Κράτηση" : "Λίστα Αναμονής"}
                </Button>
              </Link>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
