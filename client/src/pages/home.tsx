import { useAuth } from "@/hooks/useAuth";
import { Navigation } from "@/components/layout/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Link } from "wouter";
import { useQuery } from "@tanstack/react-query";

export default function Home() {
  const { user } = useAuth();
  
  const { data: cases } = useQuery({
    queryKey: ["/api/cases"],
    retry: false,
  });

  const { data: notifications } = useQuery({
    queryKey: ["/api/notifications"],
    retry: false,
  });

  const recentCases = cases?.slice(0, 3) || [];
  const unreadNotifications = notifications?.filter((n: any) => !n.readAt) || [];

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <div className="pt-24 pb-12">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2" data-testid="text-welcome">
              Witaj, {user?.firstName || user?.email}!
            </h1>
            <p className="text-muted-foreground">
              Zarządzaj swoimi sprawami prawnymi w jednym miejscu
            </p>
          </div>

          {/* Quick Actions */}
          <div className="grid md:grid-cols-3 gap-6 mb-8">
            <Card className="hover:shadow-md transition-shadow">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="fas fa-plus text-primary text-xl"></i>
                </div>
                <h3 className="font-semibold mb-2">Nowa sprawa</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Prześlij dokument do analizy
                </p>
                <Button asChild className="w-full" data-testid="button-new-case">
                  <Link href="/dashboard">
                    Rozpocznij
                  </Link>
                </Button>
              </CardContent>
            </Card>

            <Card className="hover:shadow-md transition-shadow">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-info/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="fas fa-folder text-info text-xl"></i>
                </div>
                <h3 className="font-semibold mb-2">Moje sprawy</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  {recentCases.length} aktywnych spraw
                </p>
                <Button variant="outline" asChild className="w-full" data-testid="button-my-cases">
                  <Link href="/dashboard">
                    Zobacz wszystkie
                  </Link>
                </Button>
              </CardContent>
            </Card>

            <Card className="hover:shadow-md transition-shadow">
              <CardContent className="p-6 text-center">
                <div className="w-12 h-12 bg-warning/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <i className="fas fa-bell text-warning text-xl"></i>
                </div>
                <h3 className="font-semibold mb-2">Powiadomienia</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  {unreadNotifications.length} nowych
                </p>
                <Button variant="outline" className="w-full" data-testid="button-notifications">
                  Sprawdź
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Recent Cases */}
          {recentCases.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Ostatnie sprawy</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {recentCases.map((legalCase: any) => (
                    <div key={legalCase.id} className="flex items-center justify-between p-4 border border-border rounded-lg" data-testid={`case-item-${legalCase.id}`}>
                      <div className="flex items-center space-x-4">
                        <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                          <i className="fas fa-file-alt text-primary"></i>
                        </div>
                        <div>
                          <h3 className="font-semibold">{legalCase.title}</h3>
                          <p className="text-sm text-muted-foreground">
                            Status: {legalCase.status}
                          </p>
                        </div>
                      </div>
                      <Button variant="outline" size="sm" asChild data-testid={`button-view-case-${legalCase.id}`}>
                        <Link href={`/cases/${legalCase.id}`}>
                          <i className="fas fa-eye mr-2"></i>
                          Zobacz
                        </Link>
                      </Button>
                    </div>
                  ))}
                </div>
                <div className="mt-4 text-center">
                  <Button variant="outline" asChild data-testid="button-see-all-cases">
                    <Link href="/dashboard">
                      Zobacz wszystkie sprawy
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Role-specific navigation */}
          {(user?.role === 'operator' || user?.role === 'admin') && (
            <div className="mt-8 grid md:grid-cols-2 gap-6">
              <Card className="hover:shadow-md transition-shadow">
                <CardContent className="p-6 text-center">
                  <div className="w-12 h-12 bg-secondary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                    <i className="fas fa-tasks text-secondary text-xl"></i>
                  </div>
                  <h3 className="font-semibold mb-2">Panel operatora</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Przetwarzaj dokumenty i obsługuj klientów
                  </p>
                  <Button asChild className="w-full" data-testid="button-operator-panel">
                    <Link href="/operator">
                      Przejdź do panelu
                    </Link>
                  </Button>
                </CardContent>
              </Card>

              {user?.role === 'admin' && (
                <Card className="hover:shadow-md transition-shadow">
                  <CardContent className="p-6 text-center">
                    <div className="w-12 h-12 bg-destructive/10 rounded-full flex items-center justify-center mx-auto mb-4">
                      <i className="fas fa-shield-alt text-destructive text-xl"></i>
                    </div>
                    <h3 className="font-semibold mb-2">Panel administratora</h3>
                    <p className="text-sm text-muted-foreground mb-4">
                      Zarządzaj systemem i bezpieczeństwem
                    </p>
                    <Button variant="destructive" asChild className="w-full" data-testid="button-admin-panel">
                      <Link href="/admin">
                        Przejdź do panelu
                      </Link>
                    </Button>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
