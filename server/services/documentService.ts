import { storage } from "../storage";
import { aiService } from "./aiService";
import { notificationService } from "./notificationService";
import crypto from "crypto";
import fs from "fs";
import fsPromises from "fs/promises";
import path from "path";
import multer from "multer";
import type { Document as DocumentType } from "@shared/schema";

const UPLOAD_DIR = process.env.UPLOAD_DIR || "./uploads";
const ENCRYPTION_KEY = process.env.ENCRYPTION_KEY || crypto.randomBytes(32).toString('hex');

// Initialize upload directory
fsPromises.mkdir(UPLOAD_DIR, { recursive: true }).catch(console.error);

// Configure multer for file uploads
export const upload = multer({
  storage: multer.diskStorage({
    destination: UPLOAD_DIR,
    filename: (req, file, cb) => {
      const uniqueName = `${Date.now()}-${crypto.randomUUID()}-${file.originalname}`;
      cb(null, uniqueName);
    },
  }),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ['application/pdf', 'image/jpeg', 'image/png', 'image/jpg'];
    if (allowedTypes.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Nieobsługiwany typ pliku. Dozwolone: PDF, JPG, PNG'));
    }
  },
});

class DocumentService {
  private encryptFile(filePath: string, outputPath: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const cipher = crypto.createCipher('aes256', ENCRYPTION_KEY);
      const input = fs.createReadStream(filePath);
      const output = fs.createWriteStream(outputPath);
      
      input.pipe(cipher).pipe(output);
      
      output.on('finish', resolve);
      output.on('error', reject);
    });
  }

  private decryptFile(encryptedPath: string, outputPath: string): Promise<void> {
    return new Promise((resolve, reject) => {
      const decipher = crypto.createDecipher('aes256', ENCRYPTION_KEY);
      const input = fs.createReadStream(encryptedPath);
      const output = fs.createWriteStream(outputPath);
      
      input.pipe(decipher).pipe(output);
      
      output.on('finish', resolve);
      output.on('error', reject);
    });
  }

  async processDocumentUpload(
    caseId: string,
    file: Express.Multer.File,
    userId: string
  ): Promise<Document> {
    try {
      // Encrypt the uploaded file
      const encryptedFileName = `encrypted-${Date.now()}-${crypto.randomUUID()}`;
      const encryptedPath = path.join(UPLOAD_DIR, encryptedFileName);
      
      await this.encryptFile(file.path, encryptedPath);
      
      // Remove original file
      await fs.unlink(file.path);
      
      // Save document metadata to database
      const document = await storage.createDocument({
        caseId,
        fileName: encryptedFileName,
        originalName: file.originalname,
        mimeType: file.mimetype,
        fileSize: file.size,
        encryptedPath,
      });

      // Log the document upload
      await storage.createSystemLog({
        userId,
        action: 'document_upload',
        resource: 'document',
        details: { documentId: document.id, originalName: file.originalname },
        severity: 'info',
      });

      // Start AI analysis asynchronously
      this.startAiAnalysis(caseId, document.id, userId).catch(console.error);

      return document;
    } catch (error) {
      // Clean up on error
      if (file.path) {
        await fs.unlink(file.path).catch(() => {});
      }
      throw error;
    }
  }

  async getDecryptedFile(documentId: string, userId: string): Promise<{ path: string; document: Document }> {
    const document = await storage.getDocument(documentId);
    if (!document) {
      throw new Error('Dokument nie został znaleziony');
    }

    // Verify user has access to this document
    const legalCase = await storage.getLegalCase(document.caseId);
    if (!legalCase || legalCase.userId !== userId) {
      throw new Error('Brak uprawnień do tego dokumentu');
    }

    // Decrypt file to temporary location
    const tempFileName = `temp-${Date.now()}-${document.originalName}`;
    const tempPath = path.join(UPLOAD_DIR, 'temp', tempFileName);
    
    await fs.mkdir(path.dirname(tempPath), { recursive: true });
    await this.decryptFile(document.encryptedPath, tempPath);
    
    // Log file access
    await storage.createSystemLog({
      userId,
      action: 'document_access',
      resource: 'document',
      details: { documentId, originalName: document.originalName },
      severity: 'info',
    });

    return { path: tempPath, document };
  }

  private async startAiAnalysis(caseId: string, documentId: string, userId: string): Promise<void> {
    try {
      // Get the legal case
      const legalCase = await storage.getLegalCase(caseId);
      if (!legalCase) {
        throw new Error('Sprawa nie została znaleziona');
      }

      // Get document for analysis
      const document = await storage.getDocument(documentId);
      if (!document) {
        throw new Error('Dokument nie został znaleziony');
      }

      // Perform AI analysis
      const analysisResult = await aiService.analyzeDocument(document, legalCase);

      // Save analysis to database
      await storage.createAiAnalysis({
        caseId,
        analysisType: 'document_analysis',
        inputData: {
          documentId,
          documentType: legalCase.documentType,
          serviceType: legalCase.serviceType,
        },
        result: analysisResult,
        confidence: analysisResult.confidence || 0.95,
        processingTime: Date.now(),
        modelUsed: 'gpt-5',
      });

      // Update case with AI analysis
      await storage.updateLegalCaseStatus(caseId, 'analyzed');

      // Send notification to user
      await notificationService.sendNotification(userId, {
        title: 'Analiza dokumentu ukończona',
        message: `Analiza dokumentu w sprawie "${legalCase.title}" została ukończona. Możesz teraz przejrzeć wyniki.`,
        type: 'email',
      });

      // Log successful analysis
      await storage.createSystemLog({
        userId,
        action: 'ai_analysis_completed',
        resource: 'legal_case',
        details: { caseId, documentId, analysisType: 'document_analysis' },
        severity: 'info',
      });

    } catch (error) {
      console.error('AI Analysis failed:', error);
      
      // Log the error
      await storage.createSystemLog({
        userId,
        action: 'ai_analysis_failed',
        resource: 'legal_case',
        details: { caseId, documentId, error: error.message },
        severity: 'error',
      });

      // Notify user about the failure
      await notificationService.sendNotification(userId, {
        title: 'Błąd analizy dokumentu',
        message: 'Wystąpił błąd podczas analizy dokumentu. Nasz zespół został powiadomiony.',
        type: 'email',
      });
    }
  }

  async generateResponseDocument(caseId: string, responseType: string, userId: string): Promise<string> {
    const legalCase = await storage.getLegalCase(caseId);
    if (!legalCase) {
      throw new Error('Sprawa nie została znaleziona');
    }

    // Get AI analyses for this case
    const analyses = await storage.getAiAnalysesByCase(caseId);
    
    if (analyses.length === 0) {
      throw new Error('Brak analizy dokumentu. Najpierw prześlij dokument do analizy.');
    }

    // Use AI to generate response document
    const responseDocument = await aiService.generateResponseDocument(legalCase, analyses, responseType);

    // Log document generation
    await storage.createSystemLog({
      userId,
      action: 'response_document_generated',
      resource: 'legal_case',
      details: { caseId, responseType },
      severity: 'info',
    });

    return responseDocument;
  }
}

export const documentService = new DocumentService();
