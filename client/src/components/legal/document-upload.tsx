import { useState, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";

interface DocumentUploadProps {
  caseId?: string;
  onUploadComplete?: (document: any) => void;
  onCreateCase?: (caseData: any) => void;
}

export function DocumentUpload({ caseId, onUploadComplete, onCreateCase }: DocumentUploadProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [description, setDescription] = useState("");
  const [serviceType, setServiceType] = useState("basic_analysis");
  const [documentType, setDocumentType] = useState("payment_order");
  const [title, setTitle] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const createCaseMutation = useMutation({
    mutationFn: async (caseData: any) => {
      const response = await apiRequest("POST", "/api/cases", caseData);
      return response.json();
    },
    onSuccess: (newCase) => {
      toast({
        title: "Sprawa utworzona",
        description: "Nowa sprawa została pomyślnie utworzona.",
      });
      onCreateCase?.(newCase);
      queryClient.invalidateQueries({ queryKey: ["/api/cases"] });
    },
    onError: (error) => {
      toast({
        title: "Błąd",
        description: error.message || "Nie udało się utworzyć sprawy.",
        variant: "destructive",
      });
    },
  });

  const uploadMutation = useMutation({
    mutationFn: async ({ caseId, file }: { caseId: string; file: File }) => {
      const formData = new FormData();
      formData.append("document", file);
      
      const response = await fetch(`/api/cases/${caseId}/documents`, {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      if (!response.ok) {
        const error = await response.text();
        throw new Error(error || "Upload failed");
      }

      return response.json();
    },
    onSuccess: (document) => {
      toast({
        title: "Dokument przesłany",
        description: "Dokument został pomyślnie przesłany i rozpoczęła się analiza.",
      });
      onUploadComplete?.(document);
      setSelectedFile(null);
      setDescription("");
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    },
    onError: (error) => {
      toast({
        title: "Błąd przesyłania",
        description: error.message || "Nie udało się przesłać dokumentu.",
        variant: "destructive",
      });
    },
  });

  const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      // Validate file type
      const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
      if (!allowedTypes.includes(file.type)) {
        toast({
          title: "Nieprawidłowy typ pliku",
          description: "Obsługiwane formaty: PDF, JPG, PNG",
          variant: "destructive",
        });
        return;
      }

      // Validate file size (10MB)
      if (file.size > 10 * 1024 * 1024) {
        toast({
          title: "Plik zbyt duży",
          description: "Maksymalny rozmiar pliku to 10MB",
          variant: "destructive",
        });
        return;
      }

      setSelectedFile(file);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedFile) {
      toast({
        title: "Brak pliku",
        description: "Wybierz dokument do przesłania",
        variant: "destructive",
      });
      return;
    }

    if (!caseId && (!title.trim() || !description.trim())) {
      toast({
        title: "Wypełnij wszystkie pola",
        description: "Tytuł i opis sprawy są wymagane",
        variant: "destructive",
      });
      return;
    }

    try {
      let targetCaseId = caseId;

      // Create case if it doesn't exist
      if (!targetCaseId) {
        const newCase = await createCaseMutation.mutateAsync({
          title: title.trim(),
          description: description.trim(),
          documentType,
          serviceType,
          price: getServicePrice(serviceType).toString(),
        });
        targetCaseId = newCase.id;
      }

      // Upload document
      await uploadMutation.mutateAsync({
        caseId: targetCaseId,
        file: selectedFile,
      });

    } catch (error) {
      // Error handling is done in mutation onError callbacks
    }
  };

  const getServicePrice = (type: string): number => {
    const prices = {
      basic_analysis: 49,
      extended_analysis: 79,
      response_letter: 99,
      complaint_letter: 129,
      legal_consultation: 199,
    };
    return prices[type as keyof typeof prices] || 49;
  };

  const serviceOptions = [
    { value: "basic_analysis", label: "Analiza podstawowa - 49 zł", description: "Standardowa analiza dokumentu z podstawowymi wskazówkami" },
    { value: "extended_analysis", label: "Analiza rozszerzona - 79 zł", description: "Szczegółowa analiza z alternatywnymi rozwiązaniami" },
    { value: "response_letter", label: "Przygotowanie odpowiedzi - 99 zł", description: "Kompletny projekt odpowiedzi na dokument" },
    { value: "complaint_letter", label: "Skarga/Sprzeciw - 129 zł", description: "Profesjonalne pismo procesowe" },
    { value: "legal_consultation", label: "Konsultacja prawna - 199 zł", description: "Pełna konsultacja z prawnikiem" },
  ];

  const documentTypeOptions = [
    { value: "payment_order", label: "Nakaz zapłaty" },
    { value: "bailiff_notice", label: "Wezwanie komornika" },
    { value: "court_summons", label: "Wezwanie sądowe" },
    { value: "contract", label: "Umowa" },
    { value: "invoice", label: "Faktura" },
    { value: "other", label: "Inny dokument" },
  ];

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="text-2xl text-center">
          {caseId ? "Prześlij dokument" : "Utwórz nową sprawę"}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit} className="space-y-6">
          {!caseId && (
            <>
              <div>
                <Label htmlFor="title">Tytuł sprawy</Label>
                <input
                  id="title"
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="w-full px-3 py-2 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring mt-2"
                  placeholder="np. Nakaz zapłaty od firmy XYZ"
                  data-testid="input-case-title"
                />
              </div>

              <div>
                <Label htmlFor="document-type">Typ dokumentu</Label>
                <select
                  id="document-type"
                  value={documentType}
                  onChange={(e) => setDocumentType(e.target.value)}
                  className="w-full px-3 py-2 border border-input rounded-md focus:outline-none focus:ring-2 focus:ring-ring mt-2"
                  data-testid="select-document-type"
                >
                  {documentTypeOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </div>
            </>
          )}

          {/* File Upload Area */}
          <div className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-primary transition-colors">
            <i className="fas fa-cloud-upload-alt text-4xl text-muted-foreground mb-4"></i>
            <h4 className="text-lg font-semibold mb-2">
              {selectedFile ? selectedFile.name : "Przeciągnij plik tutaj lub kliknij aby wybrać"}
            </h4>
            <p className="text-muted-foreground mb-4">Obsługiwane formaty: PDF, JPG, PNG (max 10MB)</p>
            <input
              ref={fileInputRef}
              type="file"
              className="hidden"
              accept=".pdf,.jpg,.jpeg,.png"
              onChange={handleFileSelect}
              data-testid="input-file"
            />
            <Button
              type="button"
              variant={selectedFile ? "secondary" : "default"}
              onClick={() => fileInputRef.current?.click()}
              data-testid="button-select-file"
            >
              <i className={`fas ${selectedFile ? "fa-check" : "fa-upload"} mr-2`}></i>
              {selectedFile ? "Plik wybrany" : "Wybierz plik"}
            </Button>
          </div>

          {/* Description */}
          <div>
            <Label htmlFor="description">Opisz swoją sytuację</Label>
            <Textarea
              id="description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-2"
              rows={4}
              placeholder="Opisz krótko swoją sytuację: czy się zgadzasz z treścią pisma, jakie są Twoje oczekiwania, dodatkowe informacje które mogą być istotne..."
              data-testid="textarea-description"
            />
          </div>

          {/* Service Selection */}
          <div>
            <Label>Wybierz rodzaj analizy</Label>
            <div className="grid gap-4 mt-3">
              {serviceOptions.map((option) => (
                <div
                  key={option.value}
                  className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                    serviceType === option.value
                      ? "border-primary bg-primary/5"
                      : "border-border hover:border-primary"
                  }`}
                  onClick={() => setServiceType(option.value)}
                  data-testid={`card-service-${option.value}`}
                >
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-semibold">{option.label}</h4>
                    <input
                      type="radio"
                      name="serviceType"
                      value={option.value}
                      checked={serviceType === option.value}
                      onChange={(e) => setServiceType(e.target.value)}
                      className="text-primary"
                      data-testid={`radio-service-${option.value}`}
                    />
                  </div>
                  <p className="text-sm text-muted-foreground">{option.description}</p>
                  {option.value === "extended_analysis" && (
                    <div className="text-xs text-primary mt-1 font-medium">Rekomendowane</div>
                  )}
                </div>
              ))}
            </div>
          </div>

          <div className="flex space-x-4">
            <Button
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => window.history.back()}
              data-testid="button-cancel"
            >
              Anuluj
            </Button>
            <Button
              type="submit"
              className="flex-1"
              disabled={!selectedFile || createCaseMutation.isPending || uploadMutation.isPending}
              data-testid="button-submit"
            >
              {createCaseMutation.isPending || uploadMutation.isPending ? (
                <div className="loading-spinner mr-2"></div>
              ) : (
                <i className="fas fa-credit-card mr-2"></i>
              )}
              Przejdź do płatności
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
