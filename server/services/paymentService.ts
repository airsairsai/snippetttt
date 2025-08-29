import Stripe from "stripe";
import { storage } from "../storage";
import { notificationService } from "./notificationService";

const stripe = process.env.STRIPE_SECRET_KEY 
  ? new Stripe(process.env.STRIPE_SECRET_KEY, {
      apiVersion: "2025-08-27.basil",
    })
  : null;

const SERVICE_PRICES = {
  basic_analysis: 49,
  extended_analysis: 79,
  response_letter: 99,
  complaint_letter: 129,
  legal_consultation: 199,
};

class PaymentService {
  async createPaymentIntent(caseId: string, serviceType: string, userId: string): Promise<string> {
    try {
      if (!stripe) {
        throw new Error('Płatności są obecnie niedostępne - brak konfiguracji Stripe');
      }

      const legalCase = await storage.getLegalCase(caseId);
      if (!legalCase) {
        throw new Error('Sprawa nie została znaleziona');
      }

      const amount = SERVICE_PRICES[serviceType as keyof typeof SERVICE_PRICES];
      if (!amount) {
        throw new Error('Nieznany typ usługi');
      }

      // Create payment record
      const payment = await storage.createPayment({
        caseId,
        userId,
        amount: amount.toString(),
        currency: 'pln',
        status: 'pending',
      });

      // Create Stripe payment intent
      const paymentIntent = await stripe.paymentIntents.create({
        amount: amount * 100, // Convert to grosze
        currency: 'pln',
        metadata: {
          caseId,
          paymentId: payment.id,
          serviceType,
        },
        description: `Analiza prawna - ${legalCase.title}`,
      });

      // Update payment with Stripe ID
      await storage.updatePaymentStatus(payment.id, 'pending', paymentIntent.id);

      // Log payment creation
      await storage.createSystemLog({
        userId,
        action: 'payment_intent_created',
        resource: 'payment',
        details: { paymentId: payment.id, amount, caseId },
        severity: 'info',
      });

      return paymentIntent.client_secret!;
    } catch (error) {
      console.error('Payment intent creation failed:', error);
      throw new Error('Nie udało się utworzyć płatności');
    }
  }

  async handlePaymentSuccess(paymentIntentId: string): Promise<void> {
    try {
      if (!stripe) {
        throw new Error('Stripe not configured');
      }
      
      // Retrieve payment intent from Stripe
      const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
      
      const caseId = paymentIntent.metadata.caseId;
      const paymentId = paymentIntent.metadata.paymentId;

      if (!caseId || !paymentId) {
        throw new Error('Missing payment metadata');
      }

      // Update payment status
      await storage.updatePaymentStatus(paymentId, 'succeeded', paymentIntentId);

      // Update case as paid
      const legalCase = await storage.getLegalCase(caseId);
      if (legalCase) {
        await storage.updateLegalCaseStatus(caseId, 'paid');

        // Send confirmation notification
        await notificationService.sendNotification(legalCase.userId, {
          title: 'Płatność potwierdzona',
          message: `Płatność za analizę sprawy "${legalCase.title}" została potwierdzona. Rozpoczynamy pracę nad Twoją sprawą.`,
          type: 'email',
        });

        // Log successful payment
        await storage.createSystemLog({
          userId: legalCase.userId,
          action: 'payment_succeeded',
          resource: 'payment',
          details: { 
            paymentId, 
            caseId, 
            amount: paymentIntent.amount / 100,
            paymentIntentId 
          },
          severity: 'info',
        });
      }
    } catch (error) {
      console.error('Payment success handling failed:', error);
      throw error;
    }
  }

  async handlePaymentFailure(paymentIntentId: string): Promise<void> {
    try {
      if (!stripe) {
        console.error('Stripe not configured for payment failure handling');
        return;
      }
      
      const paymentIntent = await stripe.paymentIntents.retrieve(paymentIntentId);
      
      const caseId = paymentIntent.metadata.caseId;
      const paymentId = paymentIntent.metadata.paymentId;

      if (paymentId) {
        await storage.updatePaymentStatus(paymentId, 'failed');
      }

      if (caseId) {
        const legalCase = await storage.getLegalCase(caseId);
        if (legalCase) {
          await notificationService.sendNotification(legalCase.userId, {
            title: 'Płatność nieudana',
            message: `Płatność za analizę sprawy "${legalCase.title}" nie powiodła się. Spróbuj ponownie lub skontaktuj się z nami.`,
            type: 'email',
          });
        }
      }
    } catch (error) {
      console.error('Payment failure handling failed:', error);
    }
  }

  async createSubscription(userId: string): Promise<string> {
    try {
      if (!stripe) {
        throw new Error('Subskrypcje są obecnie niedostępne - brak konfiguracji Stripe');
      }
      
      const user = await storage.getUser(userId);
      if (!user) {
        throw new Error('Użytkownik nie został znaleziony');
      }

      let customerId = user.stripeCustomerId;

      // Create Stripe customer if doesn't exist
      if (!customerId) {
        const customer = await stripe.customers.create({
          email: user.email || undefined,
          name: `${user.firstName} ${user.lastName}`.trim(),
        });

        customerId = customer.id;
        await storage.updateUserStripeInfo(userId, customerId);
      }

      // Create subscription
      const subscription = await stripe.subscriptions.create({
        customer: customerId,
        items: [{
          price: process.env.STRIPE_SUBSCRIPTION_PRICE_ID || 'price_monthly_plan',
        }],
        payment_behavior: 'default_incomplete',
        expand: ['latest_invoice.payment_intent'],
      });

      await storage.updateUserStripeInfo(userId, customerId, subscription.id);

      const latestInvoice = subscription.latest_invoice as Stripe.Invoice;
      if (!latestInvoice || typeof latestInvoice === 'string') {
        throw new Error('Invalid invoice data from Stripe');
      }
      const paymentIntent = latestInvoice.payment_intent as Stripe.PaymentIntent;

      return paymentIntent.client_secret!;
    } catch (error) {
      console.error('Subscription creation failed:', error);
      throw new Error('Nie udało się utworzyć subskrypcji');
    }
  }

  async handleWebhook(event: Stripe.Event): Promise<void> {
    switch (event.type) {
      case 'payment_intent.succeeded':
        const paymentIntent = event.data.object as Stripe.PaymentIntent;
        await this.handlePaymentSuccess(paymentIntent.id);
        break;
        
      case 'payment_intent.payment_failed':
        const failedPaymentIntent = event.data.object as Stripe.PaymentIntent;
        await this.handlePaymentFailure(failedPaymentIntent.id);
        break;
        
      default:
        console.log(`Unhandled Stripe event type: ${event.type}`);
    }
  }
}

export const paymentService = new PaymentService();
