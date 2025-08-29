import { Navigation } from "@/components/layout/navigation";
import { DocumentUpload } from "@/components/legal/document-upload";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useState } from "react";

export default function Landing() {
  const [showUploadModal, setShowUploadModal] = useState(false);

  const handleCreateCase = (newCase: any) => {
    setShowUploadModal(false);
    // Navigate to checkout
    window.location.href = `/checkout/${newCase.id}`;
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      {/* Hero Section */}
      <section className="relative py-20 lg:py-32 overflow-hidden pt-24">
        <div className="absolute inset-0 gradient-bg opacity-5"></div>
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 relative">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div className="space-y-8">
              <div className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-primary/10 text-primary border border-primary/20">
                <i className="fas fa-shield-alt mr-2"></i>
                Bezpieczna technologia prawna
              </div>
              <h1 className="text-4xl lg:text-6xl font-bold leading-tight">
                Otrzymałeś pismo prawne? 
                <span className="text-primary"> Pomożemy Ci!</span>
              </h1>
              <p className="text-xl text-muted-foreground leading-relaxed">
                Analizujemy dokumenty prawne i przygotowujemy odpowiedzi w ciągu 24 godzin. Profesjonalnie, szybko i w przystępnej cenie.
              </p>
              <div className="flex flex-col sm:flex-row gap-4">
                <Dialog open={showUploadModal} onOpenChange={setShowUploadModal}>
                  <DialogTrigger asChild>
                    <Button className="bg-primary text-primary-foreground px-8 py-4 rounded-lg text-lg font-semibold hover:bg-primary/90 transition-colors brand-shadow" data-testid="button-order-analysis">
                      <i className="fas fa-upload mr-2"></i>
                      Zamów Analizę Teraz
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                    <DialogHeader>
                      <DialogTitle>Prześlij dokument do analizy</DialogTitle>
                    </DialogHeader>
                    <DocumentUpload onCreateCase={handleCreateCase} />
                  </DialogContent>
                </Dialog>
                <Button variant="outline" className="border border-border text-foreground px-8 py-4 rounded-lg text-lg font-semibold hover:bg-accent transition-colors" data-testid="button-examples">
                  Zobacz Przykłady
                </Button>
              </div>
            </div>
            <div className="relative">
              {/* Modern legal illustration */}
              <div className="bg-gradient-to-br from-primary/10 to-destructive/10 rounded-2xl p-8 relative overflow-hidden">
                <div className="absolute top-4 right-4 w-12 h-12 bg-primary/20 rounded-full flex items-center justify-center">
                  <i className="fas fa-gavel text-primary text-xl"></i>
                </div>
                <div className="space-y-6">
                  <div className="bg-card rounded-lg p-4 border border-border">
                    <div className="flex items-center mb-3">
                      <i className="fas fa-file-alt text-primary mr-2"></i>
                      <span className="font-semibold">Dokument przesłany</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div className="bg-primary h-2 rounded-full w-full"></div>
                    </div>
                  </div>
                  <div className="bg-card rounded-lg p-4 border border-border">
                    <div className="flex items-center mb-3">
                      <i className="fas fa-brain text-info mr-2"></i>
                      <span className="font-semibold">Analiza AI</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div className="bg-info h-2 rounded-full w-3/4"></div>
                    </div>
                  </div>
                  <div className="bg-card rounded-lg p-4 border border-border">
                    <div className="flex items-center mb-3">
                      <i className="fas fa-check-circle text-success mr-2"></i>
                      <span className="font-semibold">Pismo gotowe</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-2">
                      <div className="bg-success h-2 rounded-full w-1/2"></div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="py-16 bg-muted/50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-8">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 rounded-full mb-4">
                <i className="fas fa-file-text text-primary text-2xl"></i>
              </div>
              <div className="text-3xl lg:text-4xl font-bold text-foreground" data-testid="stat-documents">2500+</div>
              <div className="text-muted-foreground mt-2">Przeanalizowanych dokumentów</div>
            </div>
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 rounded-full mb-4">
                <i className="fas fa-users text-primary text-2xl"></i>
              </div>
              <div className="text-3xl lg:text-4xl font-bold text-foreground" data-testid="stat-clients">1200+</div>
              <div className="text-muted-foreground mt-2">Zadowolonych klientów</div>
            </div>
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 rounded-full mb-4">
                <i className="fas fa-clock text-primary text-2xl"></i>
              </div>
              <div className="text-3xl lg:text-4xl font-bold text-foreground" data-testid="stat-time">24h</div>
              <div className="text-muted-foreground mt-2">Średni czas realizacji</div>
            </div>
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-16 h-16 bg-primary/10 rounded-full mb-4">
                <i className="fas fa-star text-primary text-2xl"></i>
              </div>
              <div className="text-3xl lg:text-4xl font-bold text-foreground" data-testid="stat-success">98%</div>
              <div className="text-muted-foreground mt-2">Skuteczność naszych pism</div>
            </div>
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section id="services" className="py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold mb-4">Najczęściej Zamawiane Usługi</h2>
            <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
              Sprawdź nasze najpopularniejsze usługi prawne. Każda analiza zawiera szczegółowe omówienie i konkretne wskazówki działania.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              {
                icon: "fa-file-contract",
                popular: true,
                title: "Analiza Nakazu Zapłaty",
                description: "Profesjonalna analiza nakazu zapłaty z propozycjami działań",
                price: 49,
              },
              {
                icon: "fa-shield-alt",
                title: "Odpowiedź na Wezwanie Komornika",
                description: "Analiza wezwania i przygotowanie odpowiedzi",
                price: 79,
              },
              {
                icon: "fa-file-alt",
                title: "Skarga na Czynność Komornika",
                description: "Przygotowanie skargi na czynności komornika",
                price: 99,
              },
              {
                icon: "fa-clock",
                title: "Sprzeciw od Nakazu Zapłaty",
                description: "Szybka reakcja na nakaz zapłaty",
                price: 89,
              },
            ].map((service, index) => (
              <Card key={index} className="hover:shadow-lg transition-shadow" data-testid={`card-service-${index}`}>
                <CardContent className="p-6">
                  <div className="w-12 h-12 bg-primary/10 rounded-lg flex items-center justify-center mb-4">
                    <i className={`fas ${service.icon} text-primary text-xl`}></i>
                  </div>
                  {service.popular && (
                    <div className="text-sm text-primary font-semibold mb-2">Popularne</div>
                  )}
                  <h3 className="text-lg font-semibold mb-2">{service.title}</h3>
                  <p className="text-muted-foreground text-sm mb-4">{service.description}</p>
                  <div className="text-2xl font-bold text-primary mb-4">{service.price} zł</div>
                  <Dialog open={showUploadModal} onOpenChange={setShowUploadModal}>
                    <DialogTrigger asChild>
                      <Button className="w-full" data-testid={`button-order-service-${index}`}>
                        Zamów Analizę
                      </Button>
                    </DialogTrigger>
                  </Dialog>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </section>

      {/* Process Section */}
      <section className="py-20 bg-muted/50">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl lg:text-4xl font-bold mb-4">Jak to działa?</h2>
            <p className="text-xl text-muted-foreground">
              Prosty proces w 5 krokach - od przesłania dokumentu do otrzymania gotowych pism prawnych.
            </p>
          </div>

          <div className="grid md:grid-cols-5 gap-8">
            {[
              {
                step: 1,
                title: "Prześlij dokument",
                description: "Wgraj zdjęcie lub skan dokumentu, który otrzymałeś",
              },
              {
                step: 2,
                title: "Opisz sytuację",
                description: "Powiedz nam o swojej sytuacji i oczekiwaniach",
              },
              {
                step: 3,
                title: "Zapłać za analizę",
                description: "Wybierz metodę płatności i opłać analizę dokumentu",
              },
              {
                step: 4,
                title: "Otrzymaj analizę",
                description: "W ciągu 24h otrzymasz profesjonalną analizę prawną",
              },
              {
                step: 5,
                title: "Zamów pisma",
                description: "Na podstawie analizy zamów potrzebne pisma prawne",
              },
            ].map((step) => (
              <div key={step.step} className="text-center" data-testid={`step-${step.step}`}>
                <div className="w-16 h-16 bg-primary rounded-full flex items-center justify-center text-white text-2xl font-bold mx-auto mb-4">
                  {step.step}
                </div>
                <h3 className="text-lg font-semibold mb-2">{step.title}</h3>
                <p className="text-muted-foreground text-sm">{step.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Security Features */}
      <section className="py-20">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid lg:grid-cols-2 gap-12 items-center">
            <div>
              <div className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-success/10 text-success border border-success/20 mb-6">
                <i className="fas fa-shield-check mr-2"></i>
                Bezpieczeństwo
              </div>
              <h2 className="text-3xl lg:text-4xl font-bold mb-6">
                Łączymy tradycyjną wiedzę prawniczą z nowoczesną technologią
              </h2>
              <p className="text-xl text-muted-foreground mb-8">
                Nasze rozwiązania wykorzystują sztuczną inteligencję do analizy dokumentów prawnych, zachowując przy tym najwyższe standardy profesjonalizmu i dokładności.
              </p>
              
              <div className="space-y-6">
                {[
                  {
                    title: "Szybka analiza dokumentów",
                    description: "AI pomaga w błyskawicznej identyfikacji kluczowych elementów",
                  },
                  {
                    title: "Weryfikacja przez prawników",
                    description: "Każda analiza jest sprawdzana przez doświadczonych prawników",
                  },
                  {
                    title: "Personalizowane rozwiązania",
                    description: "Każde pismo dostosowane do konkretnej sytuacji klienta",
                  },
                ].map((feature, index) => (
                  <div key={index} className="flex items-start" data-testid={`feature-${index}`}>
                    <div className="w-6 h-6 bg-success/10 rounded-full flex items-center justify-center mr-4 mt-1">
                      <i className="fas fa-check text-success text-sm"></i>
                    </div>
                    <div>
                      <h3 className="font-semibold mb-1">{feature.title}</h3>
                      <p className="text-muted-foreground text-sm">{feature.description}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
            
            <div className="relative">
              <div className="bg-gradient-to-br from-primary/5 to-success/5 rounded-2xl p-8 border border-border">
                <div className="grid grid-cols-1 gap-6">
                  {[
                    {
                      icon: "fa-lock",
                      title: "Szyfrowanie SSL/TLS",
                      status: "Aktywne",
                      description: "Pełna ochrona przesyłanych danych",
                    },
                    {
                      icon: "fa-database",
                      title: "Backup danych",
                      status: "Automatyczny",
                      description: "Regularne kopie zapasowe w chmurze",
                    },
                    {
                      icon: "fa-user-shield",
                      title: "RODO Compliance",
                      status: "Zgodne",
                      description: "Pełna zgodność z RODO",
                    },
                  ].map((item, index) => (
                    <div key={index} className="bg-card rounded-lg p-4 border border-border" data-testid={`security-item-${index}`}>
                      <div className="flex items-center justify-between mb-3">
                        <span className="font-semibold flex items-center">
                          <i className={`fas ${item.icon} text-success mr-2`}></i>
                          {item.title}
                        </span>
                        <span className="text-success text-sm">{item.status}</span>
                      </div>
                      <div className="text-muted-foreground text-sm">{item.description}</div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 gradient-bg">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl lg:text-4xl font-bold text-white mb-6">
            Gotowy na Profesjonalną Pomoc?
          </h2>
          <p className="text-xl text-white/90 mb-8 max-w-2xl mx-auto">
            Nie czekaj - każdy dzień zwłoki może mieć znaczenie prawne. Zamów analizę już dziś!
          </p>
          <Dialog open={showUploadModal} onOpenChange={setShowUploadModal}>
            <DialogTrigger asChild>
              <Button className="bg-white text-primary px-8 py-4 rounded-lg text-lg font-semibold hover:bg-white/90 transition-colors brand-shadow" data-testid="button-cta-order">
                <i className="fas fa-download mr-2"></i>
                Zamów Analizę Teraz
              </Button>
            </DialogTrigger>
          </Dialog>
        </div>
      </section>
    </div>
  );
}
