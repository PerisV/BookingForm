import { useQuery } from "@tanstack/react-query";
import { Link } from "wouter";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import {
  CalendarDays,
  Clock,
  Users,
  CreditCard,
  ArrowRight,
  BookOpen,
} from "lucide-react";

interface DashboardStats {
  todaySessions: number;
  pendingBookings: number;
  confirmedThisWeek: number;
  weeklyRevenueCents: number;
  totalCustomers: number;
  totalBookings: number;
}

export default function AdminDashboard() {
  const { data: stats, isLoading } = useQuery<DashboardStats>({
    queryKey: ["/api/admin/dashboard"],
  });

  const cards = [
    {
      title: "Today's Sessions",
      value: stats?.todaySessions ?? 0,
      icon: CalendarDays,
      color: "text-primary",
      bgColor: "bg-primary/10",
    },
    {
      title: "Pending Bookings",
      value: stats?.pendingBookings ?? 0,
      icon: Clock,
      color: "text-cta",
      bgColor: "bg-cta/10",
    },
    {
      title: "Confirmed This Week",
      value: stats?.confirmedThisWeek ?? 0,
      icon: Users,
      color: "text-success",
      bgColor: "bg-success/10",
    },
    {
      title: "Weekly Revenue",
      value: `${((stats?.weeklyRevenueCents ?? 0) / 100).toFixed(2)}\u20AC`,
      icon: CreditCard,
      color: "text-primary",
      bgColor: "bg-primary/10",
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <p className="text-muted-foreground">GeniusLab admin overview</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {cards.map((card, i) => (
          <Card key={i} className="border-card-border" data-testid={`card-stat-${i}`}>
            <CardContent className="p-5">
              {isLoading ? (
                <div className="space-y-2">
                  <Skeleton className="h-4 w-24" />
                  <Skeleton className="h-8 w-16" />
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <span className="text-sm text-muted-foreground">{card.title}</span>
                    <div className={`w-8 h-8 rounded-md ${card.bgColor} flex items-center justify-center`}>
                      <card.icon className={`h-4 w-4 ${card.color}`} />
                    </div>
                  </div>
                  <p className="text-2xl font-bold" data-testid={`text-stat-${i}`}>
                    {card.value}
                  </p>
                </>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Link href="/admin/sessions">
          <Card className="border-card-border hover-elevate cursor-pointer">
            <CardContent className="p-5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <CalendarDays className="h-5 w-5 text-primary" />
                <span className="font-medium">Manage Sessions</span>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </CardContent>
          </Card>
        </Link>
        <Link href="/admin/bookings">
          <Card className="border-card-border hover-elevate cursor-pointer">
            <CardContent className="p-5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <BookOpen className="h-5 w-5 text-cta" />
                <span className="font-medium">View Bookings</span>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </CardContent>
          </Card>
        </Link>
        <Link href="/admin/customers">
          <Card className="border-card-border hover-elevate cursor-pointer">
            <CardContent className="p-5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <Users className="h-5 w-5 text-success" />
                <span className="font-medium">Customers</span>
              </div>
              <ArrowRight className="h-4 w-4 text-muted-foreground" />
            </CardContent>
          </Card>
        </Link>
      </div>
    </div>
  );
}
