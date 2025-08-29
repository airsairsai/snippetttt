import { useAuth } from "@/hooks/useAuth";
import { Navigation } from "@/components/layout/navigation";
import { CaseCard } from "@/components/legal/case-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";
import { useEffect } from "react";

export default function OperatorPanel() {
  const { user, isLoading, isAuthenticated } = useAuth();
  const { toast } = useToast();
  const queryClient = useQueryClient();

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

    if (!isLoading && user && user.role !== 'operator' && user.role !== 'admin') {
      toast({
        title: "Brak uprawnień",
        description: "Nie masz uprawnień do panelu operatora.",
        variant: "destructive",
      });
      window.location.href = "/";
      return;
    }
  }, [isAuthenticated, isLoading, user, toast]);

  const { data: allCases, isLoading: casesLoading } = useQuery({
    queryKey: ["/api/cases"],
    retry: false,
  });

  const updateStatusMutation = useMutation({
    mutationFn: async ({ caseId, status }: { caseId: string; status: string }) => {
      const response = await apiRequest("PUT", `/api/cases/${caseId}/status`, { status });
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cases"] });
      toast({
        title: "Status zaktualizowany",
        description: "Status sprawy został pomyślnie zaktualizowany.",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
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
      toast({
        title: "Błąd",
        description: error.message || "Nie udało się zaktualizować statusu sprawy.",
        variant: "destructive",
      });
    },
  });

  const assignCaseMutation = useMutation({
    mutationFn: async (caseId: string) => {
      const response = await apiRequest("PUT", `/api/cases/${caseId}/assign`, {});
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/cases"] });
      toast({
        title: "Sprawa przypisana",
        description: "Sprawa została pomyślnie przypisana do Ciebie.",
      });
    },
    onError: (error) => {
      if (isUnauthorizedError(error)) {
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
      toast({
        title: "Błąd",
        description: error.message || "Nie udało się przypisać sprawy.",
        variant: "destructive",
      });
    },
  });

  const handleStatusChange = (caseId: string, status: string) => {
    updateStatusMutation.mutate({ caseId, status });
  };

  const handleAssignCase = (caseId: string) => {
    assignCaseMutation.mutate(caseId);
  };

  if (isLoading || casesLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="pt-24 flex items-center justify-center">
          <div className="loading-spinner"></div>
        </div>
      </div>
    );
  }

  if (!user || (user.role !== 'operator' && user.role !== 'admin')) {
    return null;
  }

  const cases = allCases || [];
  const pendingCases = cases.filter((c: any) => c.status === 'pending' || c.status === 'paid');
  const myCases = cases.filter((c: any) => c.assignedOperatorId === user.id);
  const urgentCases = cases.filter((c: any) => c.priority === 'urgent' || c.priority === 'high');

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <div className="pt-24 pb-12">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2" data-testid="text-operator-title">Panel operatora</h1>
            <p className="text-muted-foreground">Przetwarzanie dokumentów i obsługa klientów</p>
          </div>

          <div className="grid lg:grid-cols-4 gap-6">
            {/* Sidebar */}
            <div className="lg:col-span-1">
              <Card>
                <CardContent className="p-4">
                  <div className="space-y-2">
                    <Button variant="default" className="w-full justify-start" data-testid="button-tasks">
                      <i className="fas fa-tasks mr-2"></i>
                      Zadania
                    </Button>
                    <Button variant="ghost" className="w-full justify-start" data-testid="button-documents">
                      <i className="fas fa-file-alt mr-2"></i>
                      Dokumenty
                    </Button>
                    <Button variant="ghost" className="w-full justify-start" data-testid="button-clients">
                      <i className="fas fa-users mr-2"></i>
                      Klienci
                    </Button>
                    <Button variant="ghost" className="w-full justify-start" data-testid="button-statistics">
                      <i className="fas fa-chart-bar mr-2"></i>
                      Statystyki
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* Operator Info */}
              <Card className="mt-4">
                <CardContent className="p-4">
                  <div className="text-center">
                    <div className="w-16 h-16 bg-secondary/10 rounded-full flex items-center justify-center mx-auto mb-3">
                      <i className="fas fa-user-cog text-secondary text-xl"></i>
                    </div>
                    <h3 className="font-semibold" data-testid="text-operator-name">
                      {user?.firstName} {user?.lastName}
                    </h3>
                    <p className="text-sm text-muted-foreground" data-testid="text-operator-email">
                      {user?.email}
                    </p>
                    <Badge variant="secondary" className="mt-2">
                      {user.role === 'admin' ? 'Administrator' : 'Operator'}
                    </Badge>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Main Content */}
            <div className="lg:col-span-3">
              {/* Quick Stats */}
              <div className="grid md:grid-cols-4 gap-4 mb-8">
                <Card className={urgentCases.length > 0 ? "border-destructive" : ""}>
                  <CardContent className="p-4 text-center">
                    <i className="fas fa-exclamation-triangle text-2xl text-destructive mb-2"></i>
                    <div className="text-2xl font-bold" data-testid="stat-urgent-cases">
                      {urgentCases.length}
                    </div>
                    <div className="text-sm text-muted-foreground">Pilne zadania</div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4 text-center">
                    <i className="fas fa-clock text-2xl text-warning mb-2"></i>
                    <div className="text-2xl font-bold" data-testid="stat-pending-cases">
                      {pendingCases.length}
                    </div>
                    <div className="text-sm text-muted-foreground">W kolejce</div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4 text-center">
                    <i className="fas fa-user-check text-2xl text-info mb-2"></i>
                    <div className="text-2xl font-bold" data-testid="stat-my-cases">
                      {myCases.length}
                    </div>
                    <div className="text-sm text-muted-foreground">Moje sprawy</div>
                  </CardContent>
                </Card>

                <Card>
                  <CardContent className="p-4 text-center">
                    <i className="fas fa-check-circle text-2xl text-success mb-2"></i>
                    <div className="text-2xl font-bold" data-testid="stat-completed-today">
                      {cases.filter((c: any) => c.status === 'completed' && 
                        new Date(c.completedAt).toDateString() === new Date().toDateString()).length}
                    </div>
                    <div className="text-sm text-muted-foreground">Ukończone dziś</div>
                  </CardContent>
                </Card>
              </div>

              {/* Cases Tabs */}
              <Tabs defaultValue="queue" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="queue" data-testid="tab-queue">
                    Kolejka ({pendingCases.length})
                  </TabsTrigger>
                  <TabsTrigger value="mycases" data-testid="tab-my-cases">
                    Moje sprawy ({myCases.length})
                  </TabsTrigger>
                  <TabsTrigger value="urgent" data-testid="tab-urgent">
                    Pilne ({urgentCases.length})
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="queue" className="mt-6">
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center">
                        <i className="fas fa-list mr-2"></i>
                        Kolejka zadań
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      {pendingCases.length === 0 ? (
                        <div className="text-center py-8">
                          <i className="fas fa-inbox text-4xl text-muted-foreground mb-4"></i>
                          <h3 className="text-lg font-semibold mb-2">Brak zadań w kolejce</h3>
                          <p className="text-muted-foreground">Wszystkie sprawy są przypisane lub ukończone</p>
                        </div>
                      ) : (
                        <div className="space-y-6">
                          {pendingCases.map((legalCase: any) => (
                            <div key={legalCase.id} className="border border-border rounded-lg p-4" data-testid={`queue-case-${legalCase.id}`}>
                              <div className="flex justify-between items-start mb-4">
                                <div>
                                  <h3 className="font-semibold mb-1">{legalCase.title}</h3>
                                  <p className="text-sm text-muted-foreground mb-1">
                                    Typ: {legalCase.serviceType} | Cena: {legalCase.price} zł
                                  </p>
                                  <p className="text-sm text-muted-foreground">
                                    Przesłano: {new Date(legalCase.createdAt).toLocaleString('pl-PL')}
                                  </p>
                                </div>
                                <div className="flex items-center space-x-2">
                                  {legalCase.priority === 'urgent' && (
                                    <Badge variant="destructive">Pilne</Badge>
                                  )}
                                  {legalCase.priority === 'high' && (
                                    <Badge variant="destructive">Wysokie</Badge>
                                  )}
                                  <Badge variant="secondary">{legalCase.status}</Badge>
                                </div>
                              </div>
                              <div className="flex items-center space-x-4">
                                <Button
                                  onClick={() => handleAssignCase(legalCase.id)}
                                  disabled={assignCaseMutation.isPending}
                                  data-testid={`button-assign-${legalCase.id}`}
                                >
                                  {assignCaseMutation.isPending ? (
                                    <div className="loading-spinner mr-2"></div>
                                  ) : (
                                    <i className="fas fa-user-plus mr-2"></i>
                                  )}
                                  Przypisz do mnie
                                </Button>
                                <Button variant="outline" size="sm" data-testid={`button-view-details-${legalCase.id}`}>
                                  <i className="fas fa-eye mr-2"></i>
                                  Szczegóły
                                </Button>
                              </div>
                            </div>
                          ))}
                        </div>
                      )}
                    </CardContent>
                  </Card>
                </TabsContent>

                <TabsContent value="mycases" className="mt-6">
                  {myCases.length === 0 ? (
                    <Card>
                      <CardContent className="p-12 text-center">
                        <i className="fas fa-user-slash text-4xl text-muted-foreground mb-4"></i>
                        <h3 className="text-lg font-semibold mb-2">Brak przypisanych spraw</h3>
                        <p className="text-muted-foreground">
                          Przypisz sobie sprawy z kolejki, aby rozpocząć pracę
                        </p>
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="grid gap-6">
                      {myCases.map((legalCase: any) => (
                        <CaseCard
                          key={legalCase.id}
                          legalCase={legalCase}
                          showActions={true}
                          onStatusChange={handleStatusChange}
                        />
                      ))}
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="urgent" className="mt-6">
                  {urgentCases.length === 0 ? (
                    <Card>
                      <CardContent className="p-12 text-center">
                        <i className="fas fa-check-double text-4xl text-success mb-4"></i>
                        <h3 className="text-lg font-semibold mb-2">Brak pilnych spraw</h3>
                        <p className="text-muted-foreground">
                          Wszystkie pilne sprawy zostały obsłużone
                        </p>
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="grid gap-6">
                      {urgentCases.map((legalCase: any) => (
                        <CaseCard
                          key={legalCase.id}
                          legalCase={legalCase}
                          showActions={true}
                          onStatusChange={handleStatusChange}
                        />
                      ))}
                    </div>
                  )}
                </TabsContent>
              </Tabs>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
