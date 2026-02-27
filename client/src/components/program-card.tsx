import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Clock, Users, ArrowRight, BookOpen, Palette, Scissors, Music, FlaskConical, Sparkles } from "lucide-react";
import type { Program } from "@shared/schema";

const programColors: Record<string, string> = {
  "Sensory Tales": "from-violet-500/20 to-purple-500/10",
  "Piccoli Artisti": "from-amber-500/20 to-orange-500/10",
  Atelier: "from-emerald-500/20 to-teal-500/10",
  "Music & Movement": "from-rose-500/20 to-pink-500/10",
  "Little Scientists": "from-sky-500/20 to-blue-500/10",
};

const programIconMap: Record<string, typeof BookOpen> = {
  "Sensory Tales": BookOpen,
  "Piccoli Artisti": Palette,
  Atelier: Scissors,
  "Music & Movement": Music,
  "Little Scientists": FlaskConical,
};

function formatPrice(cents: number): string {
  return (cents / 100).toFixed(0) + "\u20AC";
}

export default function ProgramCard({ program }: { program: Program }) {
  const gradient = programColors[program.name] || "from-primary/10 to-primary/5";
  const IconComponent = programIconMap[program.name] || Sparkles;

  return (
    <Card
      className="group relative border-card-border bg-card"
      data-testid={`card-program-${program.id}`}
    >
      <div
        className={`h-40 bg-gradient-to-br ${gradient} flex items-center justify-center rounded-t-[inherit]`}
      >
        {program.imageUrl ? (
          <img
            src={program.imageUrl}
            alt={program.nameEl || program.name}
            className="h-24 w-24 object-contain"
          />
        ) : (
          <IconComponent
            className="h-20 w-20 opacity-60 group-hover:scale-105 transition-transform duration-300"
            style={{ color: program.color || "currentColor" }}
            strokeWidth={1.2}
          />
        )}
      </div>
      <CardContent className="p-5">
        <div className="flex items-start justify-between gap-2 mb-2">
          <h3 className="font-semibold text-lg leading-tight">
            {program.nameEl || program.name}
          </h3>
          <Badge variant="secondary" className="shrink-0">
            {formatPrice(program.priceCents)}
          </Badge>
        </div>

        {program.ageRange && (
          <div className="flex items-center gap-1 text-sm text-muted-foreground mb-2">
            <Users className="h-3.5 w-3.5" />
            <span>{program.ageRange}</span>
          </div>
        )}

        {program.durationMinutes && (
          <div className="flex items-center gap-1 text-sm text-muted-foreground mb-3">
            <Clock className="h-3.5 w-3.5" />
            <span>{program.durationMinutes} λεπτά</span>
          </div>
        )}

        <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
          {program.descriptionEl || program.description || ""}
        </p>

        <Link href={`/schedule?program=${program.id}`}>
          <Button className="w-full bg-cta text-cta-foreground" size="sm" data-testid={`button-view-schedule-${program.id}`}>
            Δείτε Διαθέσιμες Ημερομηνίες
            <ArrowRight className="h-4 w-4 ml-1" />
          </Button>
        </Link>
      </CardContent>
    </Card>
  );
}
