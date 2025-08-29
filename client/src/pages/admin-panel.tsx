import { useAuth } from "@/hooks/useAuth";
import { Navigation } from "@/components/layout/navigation";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { useEffect } from "react";

export default function AdminPanel() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const { toast } = useToast();

  // Redirect if not authenticated or insufficient role
  useEffect(() => {
    if (!isLoading && !isAuthenticated) {
      toast({
        title: "Unauthorized",
        description: "You are logged out. Logging in again...",
        variant: "destructive",
      });
      setTimeout(() => {
        window.location.href = "/api/login";
      }, 500);
      return;
    }

    if (!isLoading && user && user.role !== 'admin') {
      toast({
        title: "Brak uprawnień",
        description: "Nie masz uprawnień do panelu administratora.",
        variant: "destructive",
      });
      window.location.href = "/";
      return;
    }
  }, [isAuthenticated, isLoading, user, toast]);

  const { data: stats, isLoading: statsLoading } = useQuery({
    queryKey: ["/api/admin/stats"],
    retry: false,
  });

  const { data: logs, isLoading: logsLoading } = useQuery({
    queryKey: ["/api/admin/logs"],
    retry: false,
  });

  if (isLoading || statsLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="pt-24 flex items-center justify-center">
          <div className="loading-spinner"></div>
        </div>
      </div>
    );
  }

  if (!user || user.role !== 'admin') {
    return null;
  }

  const systemStatus = {
    database: { status: 'online', connections: '45/100', size: '2.4 GB' },
    security: { status: 'active', level: 'high', lastScan: '2h ago' },
    backup: { status: 'automatic', lastBackup: '2h ago', nextBackup: '22h' },
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <div className="pt-24 pb-12">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2" data-testid="text-admin-title">Panel administratora</h1>
            <p className="text-muted-foreground">Zarządzanie systemem i bezpieczeństwem</p>
          </div>

          <div className="grid lg:grid-cols-4 gap-6">
            {/* Sidebar */}
            <div className="lg:col-span-1">
              <Card>
                <CardContent className="p-4">
                  <div className="space-y-2">
                    <Button variant="default" className="w-full justify-start" data-testid="button-dashboard">
                      <i className="fas fa-tachometer-alt mr-2"></i>
                      Dashboard
                    </Button>
                    <Button variant="ghost" className="w-full justify-start" data-testid="button-users">
                      <i className="fas fa-users-cog mr-2"></i>
                      Użytkownicy
                    </Button>
                    <Button variant="ghost" className="w-full justify-start" data-testid="button-security">
                      <i className="fas fa-shield-alt mr-2"></i>
                      Bezpieczeństwo
                    </Button>
                    <Button variant="ghost" className="w-full justify-start" data-testid="button-database">
                      <i className="fas fa-database mr-2"></i>
                      Baza danych
                    </Button>
                    <Button variant="ghost" className="w-full justify-start" data-testid="button-analytics">
                      <i className="fas fa-chart-line mr-2"></i>
                      Analityka
                    </Button>
                    <Button variant="ghost" className="w-full justify-start" data-testid="button-config">
                      <i className="fas fa-cog mr-2"></i>
                      Konfiguracja
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Admin Info */}
              <Card className="mt-4">
                <CardContent className="p-4">
                  <div className="text-center">
                    <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto mb-3">
                      <i className="fas fa-shield-alt text-destructive text-xl"></i>
                    </div>
                    <h3 className="font-semibold" data-testid="text-admin-name">
                      {user?.firstName} {user?.lastName}
                    </h3>
                    <p className="text-sm text-muted-foreground" data-testid="text-admin-email">
                      {user?.email}
                    </p>
                    <Badge variant="destructive" className="mt-2">Administrator</Badge>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Main Content */}
            <div className="lg:col-span-3 space-y-6">
              {/* System Status */}
              <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">Status systemu</span>
                      <div className="w-3 h-3 bg-success rounded-full" data-testid="indicator-system-status"></div>
                    </div>
                    <div className="text-2xl font-bold text-success">Online</div>
                    <div className="text-sm text-muted-foreground">Uptime: 99.9%</div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">Baza danych</span>
                      <i className="fas fa-database text-primary"></i>
                    </div>
                    <div className="text-2xl font-bold">PostgreSQL</div>
                    <div className="text-sm text-muted-foreground">Połączenia: {systemStatus.database.connections}</div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">Szyfrowanie</span>
                      <i className="fas fa-lock text-success"></i>
                    </div>
                    <div className="text-2xl font-bold">AES-256</div>
                    <div className="text-sm text-muted-foreground">Klucze: Aktywne</div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm font-medium">Backup</span>
                      <i className="fas fa-cloud text-info"></i>
                    </div>
                    <div className="text-2xl font-bold">Auto</div>
                    <div className="text-sm text-muted-foreground">Ostatni: {systemStatus.backup.lastBackup}</div>
                  </CardContent>
                </Card>
              </div>

              {/* Statistics Overview */}
              {stats && (
                <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
                  <Card>
                    <CardContent className="p-4 text-center">
                      <i className="fas fa-folder text-2xl text-primary mb-2"></i>
                      <div className="text-2xl font-bold" data-testid="stat-total-cases">{stats.totalCases}</div>
                      <div className="text-sm text-muted-foreground">Wszystkie sprawy</div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4 text-center">
                      <i className="fas fa-clock text-2xl text-warning mb-2"></i>
                      <div className="text-2xl font-bold" data-testid="stat-active-cases">{stats.activeCases}</div>
                      <div className="text-sm text-muted-foreground">Aktywne sprawy</div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4 text-center">
                      <i className="fas fa-users text-2xl text-info mb-2"></i>
                      <div className="text-2xl font-bold" data-testid="stat-total-users">{stats.totalUsers}</div>
                      <div className="text-sm text-muted-foreground">Użytkownicy</div>
                    </CardContent>
                  </Card>

                  <Card>
                    <CardContent className="p-4 text-center">
                      <i className="fas fa-coins text-2xl text-success mb-2"></i>
                      <div className="text-2xl font-bold" data-testid="stat-total-revenue">{stats.totalRevenue} zł</div>
                      <div className="text-sm text-muted-foreground">Przychody</div>
                    </CardContent>
                  </Card>
                </div>
              )}

              {/* Security Dashboard */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <i className="fas fa-shield-alt mr-2 text-success"></i>
                    Bezpieczeństwo systemu
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-2 gap-6">
                    <div className="space-y-4">
                      <h3 className="font-semibold">Zabezpieczenia aktywne</h3>
                      <div className="space-y-3">
                        {[
                          { name: "SQL Injection Protection", status: "Aktywne" },
                          { name: "XSS Protection", status: "Aktywne" },
                          { name: "CSRF Protection", status: "Aktywne" },
                          { name: "Rate Limiting", status: "Aktywne" },
                        ].map((security, index) => (
                          <div key={index} className="flex items-center justify-between p-3 bg-success/10 rounded-lg" data-testid={`security-item-${index}`}>
                            <span className="flex items-center">
                              <i className="fas fa-check-circle text-success mr-2"></i>
                              {security.name}
                            </span>
                            <span className="text-success text-sm">{security.status}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h3 className="font-semibold">Ostatnie logi bezpieczeństwa</h3>
                      {logsLoading ? (
                        <div className="flex justify-center py-4">
                          <div className="loading-spinner"></div>
                        </div>
                      ) : (
                        <div className="space-y-2 text-sm">
                          {logs?.slice(0, 5).map((log: any, index: number) => (
                            <div key={log.id} className={`flex justify-between items-center p-2 border-l-4 ${
                              log.severity === 'error' ? 'border-destructive bg-destructive/5' :
                              log.severity === 'warning' ? 'border-warning bg-warning/5' :
                              'border-success bg-success/5'
                            }`} data-testid={`log-item-${index}`}>
                              <span>{log.action}</span>
                              <span className="text-muted-foreground">
                                {new Date(log.timestamp).toLocaleString('pl-PL')}
                              </span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Database Configuration */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <i className="fas fa-database mr-2 text-primary"></i>
                    Konfiguracja bazy danych
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid md:grid-cols-3 gap-6">
                    {[
                      {
                        title: "Lokalna (PostgreSQL)",
                        status: "Aktywna",
                        details: { connections: "45/100", size: "2.4 GB" },
                        color: "success",
                        action: "Zarządzaj",
                      },
                      {
                        title: "DigitalOcean Droplet",
                        status: "Standby",
                        details: { region: "Frankfurt", type: "4GB RAM" },
                        color: "warning",
                        action: "Konfiguruj",
                      },
                      {
                        title: "Chmura (AWS RDS)",
                        status: "Nieaktywna",
                        details: { instance: "db.t3.micro", backup: "Automatyczny" },
                        color: "muted",
                        action: "Skonfiguruj",
                      },
                    ].map((db, index) => (
                      <div key={index} className="space-y-3" data-testid={`db-config-${index}`}>
                        <h3 className="font-semibold">{db.title}</h3>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span>Status:</span>
                            <span className={`text-${db.color}`}>{db.status}</span>
                          </div>
                          {Object.entries(db.details).map(([key, value]) => (
                            <div key={key} className="flex justify-between">
                              <span className="capitalize">{key}:</span>
                              <span>{value}</span>
                            </div>
                          ))}
                        </div>
                        <Button
                          variant={db.color === "success" ? "default" : "outline"}
                          className="w-full"
                          size="sm"
                          data-testid={`button-db-action-${index}`}
                        >
                          {db.action}
                        </Button>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
