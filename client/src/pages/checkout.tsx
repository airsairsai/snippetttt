import { useEffect, useState } from "react";
import { useParams } from "wouter";
import { useStripe, Elements, PaymentElement, useElements } from '@stripe/react-stripe-js';
import { loadStripe } from '@stripe/stripe-js';
import { Navigation } from "@/components/layout/navigation";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useQuery, useMutation } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import { isUnauthorizedError } from "@/lib/authUtils";

// Make sure to call `loadStripe` outside of a component's render to avoid
// recreating the `Stripe` object on every render.
const stripePromise = import.meta.env.VITE_STRIPE_PUBLIC_KEY 
  ? loadStripe(import.meta.env.VITE_STRIPE_PUBLIC_KEY)
  : null;

const CheckoutForm = ({ caseData }: { caseData: any }) => {
  const stripe = useStripe();
  const elements = useElements();
  const { toast } = useToast();
  const [isProcessing, setIsProcessing] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!stripe || !elements) {
      return;
    }

    setIsProcessing(true);

    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        return_url: `${window.location.origin}/dashboard`,
      },
    });

    if (error) {
      toast({
        title: "Błąd płatności",
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: "Płatność pomyślna",
        description: "Dziękujemy za płatność! Rozpoczynamy pracę nad Twoją sprawą.",
      });
    }

    setIsProcessing(false);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <PaymentElement />
      <Button
        type="submit"
        disabled={!stripe || isProcessing}
        className="w-full"
        data-testid="button-submit-payment"
      >
        {isProcessing ? (
          <>
            <div className="loading-spinner mr-2"></div>
            Przetwarzanie...
          </>
        ) : (
          <>
            <i className="fas fa-credit-card mr-2"></i>
            Zapłać {caseData?.price} zł
          </>
        )}
      </Button>
    </form>
  );
};

export default function Checkout() {
  const { caseId } = useParams();
  const { toast } = useToast();
  const [clientSecret, setClientSecret] = useState("");

  const { data: caseData, isLoading: caseLoading } = useQuery({
    queryKey: ["/api/cases", caseId],
    retry: false,
  });

  const createPaymentMutation = useMutation({
    mutationFn: async (serviceType: string) => {
      const response = await apiRequest("POST", `/api/cases/${caseId}/payment`, {
        serviceType,
      });
      return response.json();
    },
    onSuccess: (data) => {
      setClientSecret(data.clientSecret);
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
        description: error.message || "Nie udało się utworzyć płatności.",
        variant: "destructive",
      });
    },
  });

  useEffect(() => {
    if (caseData?.case && !clientSecret) {
      // Create payment intent when case data is loaded
      createPaymentMutation.mutate(caseData.case.serviceType);
    }
  }, [caseData, clientSecret]);

  if (caseLoading || !caseData) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="pt-24 flex items-center justify-center">
          <div className="loading-spinner"></div>
        </div>
      </div>
    );
  }

  const legalCase = caseData.case;

  if (!clientSecret) {
    return (
      <div className="min-h-screen bg-background">
        <Navigation />
        <div className="pt-24">
          <div className="container mx-auto px-4 sm:px-6 lg:px-8">
            <div className="max-w-2xl mx-auto">
              <Card>
                <CardContent className="p-8 text-center">
                  <div className="loading-spinner mx-auto mb-4"></div>
                  <h3 className="text-lg font-semibold mb-2">Przygotowywanie płatności...</h3>
                  <p className="text-muted-foreground">
                    Proszę czekać, trwa konfiguracja systemu płatności.
                  </p>
                </CardContent>
              </Card>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const getServiceName = (serviceType: string) => {
    const services = {
      basic_analysis: "Analiza podstawowa",
      extended_analysis: "Analiza rozszerzona",
      response_letter: "Przygotowanie odpowiedzi",
      complaint_letter: "Skarga/Sprzeciw",
      legal_consultation: "Konsultacja prawna",
    };
    return services[serviceType as keyof typeof services] || serviceType;
  };

  const getDocumentTypeName = (documentType: string) => {
    const types = {
      payment_order: "Nakaz zapłaty",
      bailiff_notice: "Wezwanie komornika",
      court_summons: "Wezwanie sądowe",
      contract: "Umowa",
      invoice: "Faktura",
      other: "Inny dokument",
    };
    return types[documentType as keyof typeof types] || documentType;
  };

  return (
    <div className="min-h-screen bg-background">
      <Navigation />
      
      <div className="pt-24 pb-12">
        <div className="container mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-4xl mx-auto">
            <div className="mb-8 text-center">
              <h1 className="text-3xl font-bold mb-2" data-testid="text-checkout-title">Finalizacja zamówienia</h1>
              <p className="text-muted-foreground">Dokończ płatność, aby rozpocząć analizę prawną</p>
            </div>

            <div className="grid lg:grid-cols-2 gap-8">
              {/* Order Summary */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <i className="fas fa-file-alt mr-2 text-primary"></i>
                    Podsumowanie zamówienia
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="p-4 bg-muted/50 rounded-lg">
                    <h3 className="font-semibold mb-2" data-testid="text-case-title">{legalCase.title}</h3>
                    <div className="grid grid-cols-2 gap-4 text-sm">
                      <div>
                        <span className="text-muted-foreground">Typ dokumentu:</span>
                        <div className="font-medium">{getDocumentTypeName(legalCase.documentType)}</div>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Rodzaj usługi:</span>
                        <div className="font-medium">{getServiceName(legalCase.serviceType)}</div>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Status:</span>
                        <Badge variant="secondary">{legalCase.status}</Badge>
                      </div>
                      <div>
                        <span className="text-muted-foreground">Data utworzenia:</span>
                        <div className="font-medium">
                          {new Date(legalCase.createdAt).toLocaleDateString('pl-PL')}
                        </div>
                      </div>
                    </div>
                  </div>

                  {legalCase.description && (
                    <div>
                      <h4 className="font-semibold mb-2">Opis sytuacji:</h4>
                      <p className="text-sm text-muted-foreground p-3 bg-muted/30 rounded-lg">
                        {legalCase.description}
                      </p>
                    </div>
                  )}

                  <div className="border-t pt-4">
                    <div className="flex justify-between items-center text-lg font-semibold">
                      <span>Kwota do zapłaty:</span>
                      <span className="text-primary" data-testid="text-total-amount">{legalCase.price} zł</span>
                    </div>
                    <p className="text-sm text-muted-foreground mt-1">
                      Cena zawiera analizę dokumentu i przygotowanie rekomendacji
                    </p>
                  </div>

                  <div className="bg-info/10 p-4 rounded-lg">
                    <div className="flex items-start">
                      <i className="fas fa-info-circle text-info mr-3 mt-0.5"></i>
                      <div className="text-sm">
                        <h4 className="font-semibold text-info mb-1">Co otrzymasz?</h4>
                        <ul className="text-muted-foreground space-y-1">
                          <li>• Profesjonalną analizę dokumentu prawnego</li>
                          <li>• Szczegółowe rekomendacje działań</li>
                          <li>• Identyfikację terminów i procedur</li>
                          <li>• Ocenę ryzyka prawnego</li>
                          {legalCase.serviceType !== 'basic_analysis' && (
                            <li>• Przygotowanie projektów pism prawnych</li>
                          )}
                        </ul>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Payment Form */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <i className="fas fa-credit-card mr-2 text-success"></i>
                    Płatność
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="mb-6">
                    <div className="flex items-center justify-center space-x-4 p-4 bg-muted/50 rounded-lg">
                      <i className="fas fa-shield-alt text-success"></i>
                      <span className="text-sm font-medium">Płatność zabezpieczona przez Stripe</span>
                    </div>
                  </div>

                  <Elements stripe={stripePromise} options={{ clientSecret }}>
                    <CheckoutForm caseData={legalCase} />
                  </Elements>

                  <div className="mt-6 text-center">
                    <div className="flex items-center justify-center space-x-4 text-sm text-muted-foreground">
                      <i className="fas fa-lock"></i>
                      <span>Szyfrowane połączenie SSL</span>
                      <i className="fas fa-shield-check"></i>
                      <span>RODO Compliance</span>
                    </div>
                  </div>

                  <div className="mt-4 p-4 bg-warning/10 rounded-lg">
                    <div className="flex items-start">
                      <i className="fas fa-clock text-warning mr-3 mt-0.5"></i>
                      <div className="text-sm">
                        <h4 className="font-semibold text-warning mb-1">Czas realizacji</h4>
                        <p className="text-muted-foreground">
                          Analiza zostanie wykonana w ciągu 24 godzin od potwierdzenia płatności. 
                          Otrzymasz powiadomienie email o gotowej analizie.
                        </p>
                      </div>
                    </div>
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
