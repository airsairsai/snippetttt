import { storage } from "../storage";
import { InsertNotification } from "@shared/schema";
import nodemailer from "nodemailer";

// Configure email transporter
const emailTransporter = nodemailer.createTransport({
  host: process.env.SMTP_HOST || 'smtp.gmail.com',
  port: parseInt(process.env.SMTP_PORT || '587'),
  secure: false,
  auth: {
    user: process.env.SMTP_USER || process.env.EMAIL_USER,
    pass: process.env.SMTP_PASS || process.env.EMAIL_PASS,
  },
});

class NotificationService {
  async sendNotification(userId: string, notification: Omit<InsertNotification, 'userId'>): Promise<void> {
    try {
      // Save notification to database
      const savedNotification = await storage.createNotification({
        ...notification,
        userId,
      });

      // Send based on type
      switch (notification.type) {
        case 'email':
          await this.sendEmailNotification(userId, notification.title, notification.message);
          break;
        case 'sms':
          await this.sendSmsNotification(userId, notification.message);
          break;
        default:
          console.log('Push notifications not implemented yet');
      }

      // Mark as sent
      await storage.createSystemLog({
        userId,
        action: 'notification_sent',
        resource: 'notification',
        details: { 
          notificationId: savedNotification.id,
          type: notification.type,
          title: notification.title 
        },
        severity: 'info',
      });

    } catch (error) {
      console.error('Notification sending failed:', error);
      
      await storage.createSystemLog({
        userId,
        action: 'notification_failed',
        resource: 'notification',
        details: { 
          type: notification.type,
          title: notification.title,
          error: error.message 
        },
        severity: 'error',
      });
    }
  }

  private async sendEmailNotification(userId: string, title: string, message: string): Promise<void> {
    const user = await storage.getUser(userId);
    if (!user?.email) {
      throw new Error('User email not found');
    }

    const mailOptions = {
      from: process.env.FROM_EMAIL || 'noreply@legalnexus.pl',
      to: user.email,
      subject: title,
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <div style="background: linear-gradient(135deg, #3b82f6 0%, #ef4444 100%); padding: 20px; border-radius: 8px 8px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 24px;">LegalNexus</h1>
          </div>
          <div style="background: white; padding: 30px; border: 1px solid #e5e7eb; border-radius: 0 0 8px 8px;">
            <h2 style="color: #1f2937; margin-top: 0;">${title}</h2>
            <p style="color: #4b5563; line-height: 1.6;">${message}</p>
            <div style="margin-top: 30px; padding-top: 20px; border-top: 1px solid #e5e7eb;">
              <p style="color: #6b7280; font-size: 14px; margin: 0;">
                Pozdrawiamy,<br>
                Zespół LegalNexus
              </p>
            </div>
          </div>
        </div>
      `,
    };

    await emailTransporter.sendMail(mailOptions);
  }

  private async sendSmsNotification(userId: string, message: string): Promise<void> {
    const user = await storage.getUser(userId);
    if (!user?.phone) {
      throw new Error('User phone not found');
    }

    // TODO: Implement SMS sending using Twilio or similar service
    // This would require TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN
    console.log(`SMS to ${user.phone}: ${message}`);
  }

  async sendWelcomeEmail(userId: string): Promise<void> {
    await this.sendNotification(userId, {
      title: 'Witamy w LegalNexus!',
      message: 'Twoje konto zostało utworzone. Możesz teraz korzystać z naszych usług prawnych.',
      type: 'email',
    });
  }

  async sendCaseUpdateNotification(caseId: string, status: string): Promise<void> {
    const legalCase = await storage.getLegalCase(caseId);
    if (!legalCase) return;

    const statusMessages = {
      'pending': 'Twoja sprawa została zarejestrowana i oczekuje na analizę.',
      'in_progress': 'Rozpoczęliśmy pracę nad Twoją sprawą.',
      'analyzed': 'Analiza dokumentu została ukończona.',
      'completed': 'Twoja sprawa została ukończona. Dokumenty są gotowe do pobrania.',
      'cancelled': 'Twoja sprawa została anulowana.',
    };

    const message = statusMessages[status as keyof typeof statusMessages] || 'Status sprawy został zaktualizowany.';

    await this.sendNotification(legalCase.userId, {
      title: `Aktualizacja sprawy: ${legalCase.title}`,
      message,
      type: 'email',
    });
  }
}

export const notificationService = new NotificationService();
