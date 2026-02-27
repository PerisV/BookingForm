import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { ArrowRight, Sparkles, Heart, Star, BookOpen } from "lucide-react";
import ProgramCard from "@/components/program-card";
import type { Program } from "@shared/schema";

function HeroSection() {
  return (
    <section className="relative overflow-hidden bg-gradient-to-br from-primary/5 via-background to-cta/5" data-testid="section-hero">
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute -top-24 -right-24 w-96 h-96 bg-cta/5 rounded-full blur-3xl" />
        <div className="absolute -bottom-24 -left-24 w-96 h-96 bg-primary/5 rounded-full blur-3xl" />
      </div>
      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 md:py-28">
        <div className="text-center max-w-3xl mx-auto">
          <div className="flex items-center justify-center gap-2 mb-6">
            <img
              src="/images/genius-logo.png"
              alt="GeniusLab"
              className="h-16 md:h-20 w-auto"
              onError={(e) => {
                (e.target as HTMLImageElement).src =
                  "https://i0.wp.com/geniuslab.gr/wp-content/uploads/2026/01/genius.png";
              }}
            />
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold tracking-tight mb-4 leading-tight">
            Δημιουργικά εργαστήρια
            <br />
            <span className="text-primary">για παιδιά</span>
          </h1>
          <p className="text-lg text-muted-foreground mb-8 max-w-2xl mx-auto">
            Ανακαλύψτε τα εκπαιδευτικά μας μαθήματα στη Θεσσαλονίκη.
            Τέχνη, μουσική, αισθητηριακά παιχνίδια και πολλά ακόμα!
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
            <Link href="/schedule">
              <Button size="lg" className="bg-cta text-cta-foreground text-base px-8" data-testid="button-hero-schedule">
                Δείτε το Πρόγραμμα
                <ArrowRight className="ml-2 h-5 w-5" />
              </Button>
            </Link>
            <Link href="/programs">
              <Button size="lg" variant="outline" className="text-base px-8" data-testid="button-hero-programs">
                Τα Μαθήματά μας
              </Button>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function FeatureHighlights() {
  const features = [
    {
      icon: Sparkles,
      title: "Δημιουργικότητα",
      description: "Μαθήματα που εμπνέουν τη φαντασία του παιδιού σας",
    },
    {
      icon: Heart,
      title: "Ασφαλές Περιβάλλον",
      description: "Πιστοποιημένοι εκπαιδευτές σε σύγχρονο χώρο",
    },
    {
      icon: Star,
      title: "Μικρά Τμήματα",
      description: "Έως 8 παιδιά ανά τμήμα για εξατομικευμένη προσοχή",
    },
    {
      icon: BookOpen,
      title: "Εύκολη Κράτηση",
      description: "Online κράτηση και πληρωμή σε λίγα λεπτά",
    },
  ];

  return (
    <section className="py-16 bg-card/50" data-testid="section-features">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {features.map((feature, i) => (
            <div
              key={i}
              className="flex flex-col items-center text-center p-6"
              data-testid={`feature-${i}`}
            >
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center mb-4">
                <feature.icon className="h-6 w-6 text-primary" />
              </div>
              <h3 className="font-semibold mb-1">{feature.title}</h3>
              <p className="text-sm text-muted-foreground">{feature.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function ProgramsGrid() {
  const { data: programs, isLoading } = useQuery<Program[]>({
    queryKey: ["/api/programs"],
  });

  return (
    <section className="py-16" data-testid="section-programs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-10">
          <h2 className="text-2xl md:text-3xl font-bold mb-2">
            Τα Μαθήματά μας
          </h2>
          <p className="text-muted-foreground">
            Επιλέξτε το μάθημα που ταιριάζει στο παιδί σας
          </p>
        </div>

        {isLoading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3].map((i) => (
              <div key={i} className="space-y-4">
                <Skeleton className="h-40 w-full rounded-t-md" />
                <div className="space-y-2 px-1">
                  <Skeleton className="h-5 w-3/4" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-9 w-full" />
                </div>
              </div>
            ))}
          </div>
        ) : programs && programs.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
            {programs.map((program) => (
              <ProgramCard key={program.id} program={program} />
            ))}
          </div>
        ) : (
          <div className="text-center py-12">
            <BookOpen className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-1">
              Δεν υπάρχουν διαθέσιμα μαθήματα
            </h3>
            <p className="text-muted-foreground text-sm">
              Νέα μαθήματα θα ανακοινωθούν σύντομα!
            </p>
          </div>
        )}
      </div>
    </section>
  );
}

export default function HomePage() {
  return (
    <div>
      <HeroSection />
      <FeatureHighlights />
      <ProgramsGrid />
    </div>
  );
}
