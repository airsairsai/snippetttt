import OpenAI from "openai";
import { LegalCase, Document, AiAnalysis } from "@shared/schema";
import { storage } from "../storage";
import fs from "fs/promises";

// the newest OpenAI model is "gpt-5" which was released August 7, 2025. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || "your-openai-api-key"
});

interface DocumentAnalysisResult {
  documentType: string;
  summary: string;
  keyPoints: string[];
  recommendations: string[];
  urgencyLevel: 'low' | 'medium' | 'high' | 'critical';
  legalDeadlines: Array<{
    description: string;
    date: string;
    importance: string;
  }>;
  potentialActions: string[];
  riskAssessment: {
    level: 'low' | 'medium' | 'high';
    description: string;
  };
  confidence: number;
}

interface ResponseDocumentResult {
  documentContent: string;
  documentType: string;
  suggestedFilename: string;
  additionalNotes: string[];
}

class AiService {
  async analyzeDocument(document: Document, legalCase: LegalCase): Promise<DocumentAnalysisResult> {
    try {
      let content = '';
      
      // Handle different file types
      if (document.mimeType === 'application/pdf') {
        // For PDF files, we'd need a PDF parser, for now we'll handle as text
        content = "PDF document uploaded for analysis";
      } else if (document.mimeType.startsWith('image/')) {
        // For images, use vision capabilities
        const imageBuffer = await fs.readFile(document.encryptedPath);
        const base64Image = imageBuffer.toString('base64');
        
        const visionResponse = await openai.chat.completions.create({
          model: "gpt-5", // the newest OpenAI model is "gpt-5" which was released August 7, 2025
          messages: [
            {
              role: "system",
              content: `Jesteś ekspertem prawnym specjalizującym się w analizie dokumentów prawnych w Polsce. 
                       Analizuj dokumenty według polskiego prawa i procedur sądowych.`
            },
            {
              role: "user",
              content: [
                {
                  type: "text",
                  text: `Przeanalizuj ten dokument prawny. Kontekst sprawy: ${legalCase.description}. 
                        Typ dokumentu: ${legalCase.documentType}. 
                        Rodzaj usługi: ${legalCase.serviceType}.
                        
                        Zwróć szczegółową analizę w formacie JSON z następującymi polami:
                        - documentType: typ dokumentu
                        - summary: krótkie streszczenie
                        - keyPoints: kluczowe punkty (array)
                        - recommendations: rekomendacje działań (array)
                        - urgencyLevel: poziom pilności (low/medium/high/critical)
                        - legalDeadlines: terminy prawne z opisem i datą
                        - potentialActions: możliwe działania prawne
                        - riskAssessment: ocena ryzyka z poziomem i opisem
                        - confidence: poziom pewności analizy (0-1)`
                },
                {
                  type: "image_url",
                  image_url: {
                    url: `data:${document.mimeType};base64,${base64Image}`
                  }
                }
              ],
            },
          ],
          response_format: { type: "json_object" },
          max_tokens: 2000,
        });

        content = visionResponse.choices[0].message.content || '';
      }

      // Parse AI response
      const analysisResult: DocumentAnalysisResult = JSON.parse(content);
      
      // Validate and set defaults
      return {
        documentType: analysisResult.documentType || legalCase.documentType,
        summary: analysisResult.summary || 'Analiza w toku',
        keyPoints: analysisResult.keyPoints || [],
        recommendations: analysisResult.recommendations || [],
        urgencyLevel: analysisResult.urgencyLevel || 'medium',
        legalDeadlines: analysisResult.legalDeadlines || [],
        potentialActions: analysisResult.potentialActions || [],
        riskAssessment: analysisResult.riskAssessment || { level: 'medium', description: 'Wymaga dalszej analizy' },
        confidence: analysisResult.confidence || 0.85,
      };

    } catch (error) {
      console.error('AI Document Analysis failed:', error);
      throw new Error('Nie udało się przeanalizować dokumentu. Spróbuj ponownie.');
    }
  }

  async generateResponseDocument(
    legalCase: LegalCase, 
    analyses: AiAnalysis[], 
    responseType: string
  ): Promise<ResponseDocumentResult> {
    try {
      const analysisData = analyses[0]?.result as DocumentAnalysisResult;
      
      const response = await openai.chat.completions.create({
        model: "gpt-5", // the newest OpenAI model is "gpt-5" which was released August 7, 2025
        messages: [
          {
            role: "system",
            content: `Jesteś doświadczonym prawnikiem w Polsce. Tworzysz profesjonalne pisma prawne 
                     zgodnie z polskim prawem i procedurami sądowymi. Pisma muszą być formalne, 
                     precyzyjne i zawierać wszystkie wymagane elementy prawne.`
          },
          {
            role: "user",
            content: `Na podstawie analizy dokumentu przygotuj ${responseType} dla sprawy:
                     
                     Typ dokumentu: ${legalCase.documentType}
                     Opis sprawy: ${legalCase.description}
                     
                     Analiza AI:
                     - Streszczenie: ${analysisData?.summary}
                     - Kluczowe punkty: ${analysisData?.keyPoints?.join(', ')}
                     - Rekomendacje: ${analysisData?.recommendations?.join(', ')}
                     - Poziom ryzyka: ${analysisData?.riskAssessment?.level}
                     
                     Zwróć odpowiedź w formacie JSON z polami:
                     - documentContent: pełna treść pisma prawnego
                     - documentType: typ generowanego dokumentu
                     - suggestedFilename: proponowana nazwa pliku
                     - additionalNotes: dodatkowe uwagi dla klienta`
          },
        ],
        response_format: { type: "json_object" },
        max_tokens: 3000,
      });

      const result: ResponseDocumentResult = JSON.parse(response.choices[0].message.content || '{}');
      
      return {
        documentContent: result.documentContent || 'Błąd generowania dokumentu',
        documentType: result.documentType || responseType,
        suggestedFilename: result.suggestedFilename || `dokument-${Date.now()}.docx`,
        additionalNotes: result.additionalNotes || [],
      };

    } catch (error) {
      console.error('Document generation failed:', error);
      throw new Error('Nie udało się wygenerować dokumentu odpowiedzi.');
    }
  }

  async generateLegalAdvice(caseId: string): Promise<string> {
    try {
      const legalCase = await storage.getLegalCase(caseId);
      if (!legalCase) {
        throw new Error('Sprawa nie została znaleziona');
      }

      const analyses = await storage.getAiAnalysesByCase(caseId);
      const analysisData = analyses[0]?.result as DocumentAnalysisResult;

      const response = await openai.chat.completions.create({
        model: "gpt-5", // the newest OpenAI model is "gpt-5" which was released August 7, 2025
        messages: [
          {
            role: "system",
            content: "Jesteś ekspertem prawnym udzielającym profesjonalnych porad prawnych zgodnie z polskim prawem."
          },
          {
            role: "user",
            content: `Udziel szczegółowej porady prawnej dla sprawy:
                     
                     Typ dokumentu: ${legalCase.documentType}
                     Opis: ${legalCase.description}
                     Status: ${legalCase.status}
                     
                     Analiza dokumentu: ${analysisData?.summary}
                     Rekomendacje: ${analysisData?.recommendations?.join(', ')}
                     
                     Przygotuj profesjonalną poradę prawną z konkretnymi krokami działania.`
          },
        ],
        max_tokens: 1500,
      });

      return response.choices[0].message.content || 'Nie udało się wygenerować porady prawnej.';

    } catch (error) {
      console.error('Legal advice generation failed:', error);
      throw new Error('Nie udało się wygenerować porady prawnej.');
    }
  }
}

export const aiService = new AiService();
