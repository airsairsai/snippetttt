import type { Express } from "express";
import express from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { setupAuth, isAuthenticated } from "./replitAuth";
import { documentService, upload } from "./services/documentService";
import { aiService, paymentService } from "./services/paymentService";
import { notificationService } from "./services/notificationService";
import {
  generalLimiter,
  authLimiter,
  uploadLimiter,
  securityHeaders,
  corsOptions,
  validateInput,
  requireRole,
  auditLog,
} from "./middleware/security";
import { insertLegalCaseSchema } from "@shared/schema";
import Stripe from "stripe";

const stripe = process.env.STRIPE_SECRET_KEY 
  ? new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2025-08-27.basil",
    })
  : null;

export async function registerRoutes(app: Express): Promise<Server> {
  // Apply security middleware
  if (process.env.NODE_ENV !== 'development') {
    app.use(securityHeaders);
  }
  app.use(corsOptions);
  app.use(generalLimiter);
  app.use(validateInput);

  // Auth middleware
  await setupAuth(app);

  // Auth routes
  app.get('/api/auth/user', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      res.json(user);
    } catch (error) {
      console.error("Error fetching user:", error);
      res.status(500).json({ message: "Failed to fetch user" });
    }
  });

  // Legal case routes
  app.post('/api/cases', 
    isAuthenticated,
    auditLog('create_case', 'legal_case'),
    async (req: any, res) => {
      try {
        const userId = req.user.claims.sub;
        const caseData = insertLegalCaseSchema.parse({
          ...req.body,
          userId,
        });

        const legalCase = await storage.createLegalCase(caseData);
        
        await notificationService.sendNotification(userId, {
          title: 'Nowa sprawa została utworzona',
          message: `Sprawa "${legalCase.title}" została zarejestrowana w systemie.`,
          type: 'email',
        });

        res.json(legalCase);
      } catch (error) {
        console.error('Error creating case:', error);
        res.status(500).json({ message: 'Nie udało się utworzyć sprawy' });
      }
    }
  );

  app.get('/api/cases', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const user = await storage.getUser(userId);
      
      let cases;
      if (user?.role === 'admin') {
        cases = await storage.getAllLegalCases();
      } else if (user?.role === 'operator') {
        cases = await storage.getLegalCasesByOperator(userId);
      } else {
        cases = await storage.getLegalCasesByUser(userId);
      }
      
      res.json(cases);
    } catch (error) {
      console.error('Error fetching cases:', error);
      res.status(500).json({ message: 'Nie udało się pobrać spraw' });
    }
  });

  app.get('/api/cases/:id', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const caseId = req.params.id;
      
      const legalCase = await storage.getLegalCase(caseId);
      if (!legalCase) {
        return res.status(404).json({ message: 'Sprawa nie została znaleziona' });
      }

      // Check access permissions
      const user = await storage.getUser(userId);
      if (user?.role === 'client' && legalCase.userId !== userId) {
        return res.status(403).json({ message: 'Brak uprawnień do tej sprawy' });
      }

      // Get related data
      const documents = await storage.getDocumentsByCase(caseId);
      const analyses = await storage.getAiAnalysesByCase(caseId);
      const payments = await storage.getPaymentsByCase(caseId);

      res.json({
        case: legalCase,
        documents,
        analyses,
        payments,
      });
    } catch (error) {
      console.error('Error fetching case details:', error);
      res.status(500).json({ message: 'Nie udało się pobrać szczegółów sprawy' });
    }
  });

  // Document upload routes
  app.post('/api/cases/:id/documents',
    uploadLimiter,
    isAuthenticated,
    upload.single('document'),
    auditLog('upload_document', 'document'),
    async (req: any, res) => {
      try {
        const userId = req.user.claims.sub;
        const caseId = req.params.id;
        
        if (!req.file) {
          return res.status(400).json({ message: 'Brak pliku do przesłania' });
        }

        // Verify case ownership
        const legalCase = await storage.getLegalCase(caseId);
        if (!legalCase || legalCase.userId !== userId) {
          return res.status(403).json({ message: 'Brak uprawnień do tej sprawy' });
        }

        const document = await documentService.processDocumentUpload(caseId, req.file, userId);
        res.json(document);
      } catch (error) {
        console.error('Error uploading document:', error);
        res.status(500).json({ message: error.message || 'Nie udało się przesłać dokumentu' });
      }
    }
  );

  // Payment routes
  app.post('/api/cases/:id/payment',
    isAuthenticated,
    auditLog('create_payment', 'payment'),
    async (req: any, res) => {
      try {
        const userId = req.user.claims.sub;
        const caseId = req.params.id;
        const { serviceType } = req.body;

        const legalCase = await storage.getLegalCase(caseId);
        if (!legalCase || legalCase.userId !== userId) {
          return res.status(403).json({ message: 'Brak uprawnień do tej sprawy' });
        }

        const clientSecret = await paymentService.createPaymentIntent(caseId, serviceType, userId);
        res.json({ clientSecret });
      } catch (error) {
        console.error('Error creating payment:', error);
        res.status(500).json({ message: error.message || 'Nie udało się utworzyć płatności' });
      }
    }
  );

  // Stripe webhook
  app.post('/api/stripe/webhook',
    express.raw({ type: 'application/json' }),
    async (req, res) => {
      try {
        const sig = req.headers['stripe-signature'] as string;
        const endpointSecret = process.env.STRIPE_WEBHOOK_SECRET;

        let event;
        if (endpointSecret) {
          event = stripe.webhooks.constructEvent(req.body, sig, endpointSecret);
        } else {
          event = req.body;
        }

        await paymentService.handleWebhook(event);
        res.json({ received: true });
      } catch (error) {
        console.error('Stripe webhook error:', error);
        res.status(400).json({ message: 'Webhook error' });
      }
    }
  );

  // Operator routes
  app.put('/api/cases/:id/assign',
    isAuthenticated,
    requireRole('operator'),
    auditLog('assign_case', 'legal_case'),
    async (req: any, res) => {
      try {
        const operatorId = req.user.claims.sub;
        const caseId = req.params.id;

        const updatedCase = await storage.assignOperatorToCase(caseId, operatorId);
        await notificationService.sendCaseUpdateNotification(caseId, 'in_progress');

        res.json(updatedCase);
      } catch (error) {
        console.error('Error assigning case:', error);
        res.status(500).json({ message: 'Nie udało się przypisać sprawy' });
      }
    }
  );

  app.put('/api/cases/:id/status',
    isAuthenticated,
    requireRole('operator'),
    auditLog('update_case_status', 'legal_case'),
    async (req: any, res) => {
      try {
        const operatorId = req.user.claims.sub;
        const caseId = req.params.id;
        const { status } = req.body;

        const updatedCase = await storage.updateLegalCaseStatus(caseId, status, operatorId);
        await notificationService.sendCaseUpdateNotification(caseId, status);

        res.json(updatedCase);
      } catch (error) {
        console.error('Error updating case status:', error);
        res.status(500).json({ message: 'Nie udało się zaktualizować statusu sprawy' });
      }
    }
  );

  // AI routes
  app.post('/api/cases/:id/generate-response',
    isAuthenticated,
    requireRole('operator'),
    auditLog('generate_response', 'ai_service'),
    async (req: any, res) => {
      try {
        const caseId = req.params.id;
        const { responseType } = req.body;
        const userId = req.user.claims.sub;

        const responseDocument = await documentService.generateResponseDocument(caseId, responseType, userId);
        res.json(responseDocument);
      } catch (error) {
        console.error('Error generating response:', error);
        res.status(500).json({ message: error.message || 'Nie udało się wygenerować odpowiedzi' });
      }
    }
  );

  // Admin routes
  app.get('/api/admin/stats',
    isAuthenticated,
    requireRole('admin'),
    async (req, res) => {
      try {
        const stats = await storage.getDashboardStats();
        res.json(stats);
      } catch (error) {
        console.error('Error fetching stats:', error);
        res.status(500).json({ message: 'Nie udało się pobrać statystyk' });
      }
    }
  );

  app.get('/api/admin/logs',
    isAuthenticated,
    requireRole('admin'),
    async (req, res) => {
      try {
        const limit = parseInt(req.query.limit as string) || 100;
        const logs = await storage.getSystemLogs(limit);
        res.json(logs);
      } catch (error) {
        console.error('Error fetching logs:', error);
        res.status(500).json({ message: 'Nie udało się pobrać logów' });
      }
    }
  );

  // Notifications routes
  app.get('/api/notifications', isAuthenticated, async (req: any, res) => {
    try {
      const userId = req.user.claims.sub;
      const unreadOnly = req.query.unread === 'true';
      
      const notifications = await storage.getNotificationsByUser(userId, unreadOnly);
      res.json(notifications);
    } catch (error) {
      console.error('Error fetching notifications:', error);
      res.status(500).json({ message: 'Nie udało się pobrać powiadomień' });
    }
  });

  app.put('/api/notifications/:id/read',
    isAuthenticated,
    async (req: any, res) => {
      try {
        const notificationId = req.params.id;
        const notification = await storage.markNotificationAsRead(notificationId);
        res.json(notification);
      } catch (error) {
        console.error('Error marking notification as read:', error);
        res.status(500).json({ message: 'Nie udało się oznaczyć powiadomienia jako przeczytane' });
      }
    }
  );

  const httpServer = createServer(app);
  return httpServer;
}
