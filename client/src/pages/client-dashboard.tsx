import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { Navigation } from "@/components/layout/navigation";
import { DocumentUpload } from "@/components/legal/document-upload";
import { CaseCard } from "@/components/legal/case-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { useQuery } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";

export default function ClientDashboard() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [showUploadModal, setShowUploadModal] = useState(false);

  const { data: cases, isLoading: casesLoading } = useQuery({
    queryKey: ["/api/cases"],
    retry: false,
  });

  const { data: notifications } = useQuery({
    queryKey: ["/api/notifications"],
    retry: false,
  });

  const handleCreateCase = (newCase: any) => {
    setShowUploadModal(false);
    toast({
      title: "Sprawa utworzona",
      description: "Nowa sprawa została pomyślnie utworzona.",
    });
    // Navigate to checkout
    window.location.href = `/checkout/${newCase.id}`;
  };

  const activeCases = cases?.filter((c: any) => c.status !== 'completed' && c.status !== 'cancelled') || [];
  const completedCases = cases?.filter((c: any) => c.status === 'completed') || [];
  const unreadNotifications = notifications?.filter((n: any) => !n.readAt) || [];

  if (casesLoading) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="pt-24 flex items-center justify-center">
          <div className="loading-spinner"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <div className="pt-24 pb-12">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2" data-testid="text-dashboard-title">Panel klienta</h1>
            <p className="text-muted-foreground">Zarządzaj swoimi sprawami i dokumentami</p>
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
                    <Button variant="ghost" className="w-full justify-start" data-testid="button-my-cases">
                      <i className="fas fa-folder mr-2"></i>
                      Moje sprawy
                    </Button>
                    <Button variant="ghost" className="w-full justify-start" data-testid="button-documents">
                      <i className="fas fa-file-alt mr-2"></i>
                      Dokumenty
                    </Button>
                    <Button variant="ghost" className="w-full justify-start" data-testid="button-payments">
                      <i className="fas fa-credit-card mr-2"></i>
                      Płatności
                    </Button>
                    <Button variant="ghost" className="w-full justify-start" data-testid="button-settings">
                      <i className="fas fa-cog mr-2"></i>
                      Ustawienia
                    </Button>
                  </div>
                </CardContent>
              </Card>

              {/* User Info */}
              <Card className="mt-4">
                <CardContent className="p-4">
                  <div className="text-center">
                    <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-3">
                      <i className="fas fa-user text-primary text-xl"></i>
                    </div>
                    <h3 className="font-semibold" data-testid="text-user-name">
                      {user?.firstName} {user?.lastName}
                    </h3>
                    <p className="text-sm text-muted-foreground" data-testid="text-user-email">
                      {user?.email}
                    </p>
                    <Badge variant="outline" className="mt-2">Klient</Badge>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Main Content */}
            <div className="lg:col-span-3">
              {/* Quick Actions */}
              <div className="grid md:grid-cols-3 gap-4 mb-8">
                <Dialog open={showUploadModal} onOpenChange={setShowUploadModal}>
                  <DialogTrigger asChild>
                    <Card className="cursor-pointer hover:shadow-md transition-shadow bg-primary text-primary-foreground">
                      <CardContent className="p-6 text-center">
                        <i className="fas fa-plus text-2xl mb-2"></i>
                        <div className="font-semibold">Nowa analiza</div>
                        <div className="text-sm opacity-90">Prześlij dokument</div>
                      </CardContent>
                    </Card>
                  </DialogTrigger>
                  <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>Utwórz nową sprawę</DialogTitle>
                    </DialogHeader>
                    <DocumentUpload onCreateCase={handleCreateCase} />
                  </DialogContent>
                </Dialog>

                <Card data-testid="card-active-cases">
                  <CardContent className="p-6 text-center">
                    <i className="fas fa-clock text-2xl text-warning mb-2"></i>
                    <div className="font-semibold">{activeCases.length}</div>
                    <div className="text-sm text-muted-foreground">W trakcie realizacji</div>
                  </CardContent>
                </Card>

                <Card data-testid="card-completed-cases">
                  <CardContent className="p-6 text-center">
                    <i className="fas fa-check-circle text-2xl text-success mb-2"></i>
                    <div className="font-semibold">{completedCases.length}</div>
                    <div className="text-sm text-muted-foreground">Ukończone sprawy</div>
                  </CardContent>
                </Card>
              </div>

              {/* Notifications */}
              {unreadNotifications.length > 0 && (
                <Card className="mb-6 border-info">
                  <CardHeader>
                    <CardTitle className="flex items-center text-info">
                      <i className="fas fa-bell mr-2"></i>
                      Nowe powiadomienia ({unreadNotifications.length})
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      {unreadNotifications.slice(0, 3).map((notification: any) => (
                        <div key={notification.id} className="p-3 bg-info/5 rounded-lg" data-testid={`notification-${notification.id}`}>
                          <h4 className="font-semibold text-sm">{notification.title}</h4>
                          <p className="text-sm text-muted-foreground">{notification.message}</p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Cases Tabs */}
              <Tabs defaultValue="active" className="w-full">
                <TabsList className="grid w-full grid-cols-2">
                  <TabsTrigger value="active" data-testid="tab-active-cases">
                    Aktywne sprawy ({activeCases.length})
                  </TabsTrigger>
                  <TabsTrigger value="completed" data-testid="tab-completed-cases">
                    Ukończone ({completedCases.length})
                  </TabsTrigger>
                </TabsList>

                <TabsContent value="active" className="mt-6">
                  {activeCases.length === 0 ? (
                    <Card>
                      <CardContent className="p-12 text-center">
                        <i className="fas fa-folder-open text-4xl text-muted-foreground mb-4"></i>
                        <h3 className="text-lg font-semibold mb-2">Brak aktywnych spraw</h3>
                        <p className="text-muted-foreground mb-6">
                          Rozpocznij nową sprawę, przesyłając dokument do analizy
                        </p>
                        <Dialog open={showUploadModal} onOpenChange={setShowUploadModal}>
                          <DialogTrigger asChild>
                            <Button data-testid="button-start-new-case">
                              <i className="fas fa-plus mr-2"></i>
                              Rozpocznij nową sprawę
                            </Button>
                          </DialogTrigger>
                        </Dialog>
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="grid gap-6">
                      {activeCases.map((legalCase: any) => (
                        <CaseCard key={legalCase.id} legalCase={legalCase} />
                      ))}
                    </div>
                  )}
                </TabsContent>

                <TabsContent value="completed" className="mt-6">
                  {completedCases.length === 0 ? (
                    <Card>
                      <CardContent className="p-12 text-center">
                        <i className="fas fa-check-circle text-4xl text-muted-foreground mb-4"></i>
                        <h3 className="text-lg font-semibold mb-2">Brak ukończonych spraw</h3>
                        <p className="text-muted-foreground">
                          Tutaj pojawią się Twoje ukończone sprawy
                        </p>
                      </CardContent>
                    </Card>
                  ) : (
                    <div className="grid gap-6">
                      {completedCases.map((legalCase: any) => (
                        <CaseCard key={legalCase.id} legalCase={legalCase} />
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
