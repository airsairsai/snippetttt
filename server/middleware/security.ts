import rateLimit from 'express-rate-limit';
import helmet from 'helmet';
import cors from 'cors';
import { Request, Response, NextFunction } from 'express';
import { storage } from '../storage';

// Rate limiting configurations
export const generalLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: {
    error: 'Zbyt wiele żądań z tego adresu IP. Spróbuj ponownie za 15 minut.',
  },
  standardHeaders: true,
  legacyHeaders: false,
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 5, // limit each IP to 5 login attempts per windowMs
  message: {
    error: 'Zbyt wiele prób logowania. Spróbuj ponownie za 15 minut.',
  },
  skipSuccessfulRequests: true,
});

export const uploadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, // 1 hour
  max: 10, // limit each IP to 10 uploads per hour
  message: {
    error: 'Zbyt wiele przesłanych plików. Spróbuj ponownie za godzinę.',
  },
});

// Security headers
export const securityHeaders = helmet({
  contentSecurityPolicy: process.env.NODE_ENV === 'development' ? false : {
    directives: {
      defaultSrc: ["'self'"],
      styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com", "https://cdn.tailwindcss.com"],
      scriptSrc: ["'self'", "'unsafe-inline'", "'unsafe-eval'", "https://js.stripe.com"],
      fontSrc: ["'self'", "https://fonts.gstatic.com"],
      imgSrc: ["'self'", "data:", "https:", "blob:"],
      connectSrc: ["'self'", "https://api.stripe.com", "ws:", "wss:"],
      frameSrc: ["https://js.stripe.com"],
      workerSrc: ["'self'", "blob:"],
    },
  },
  crossOriginEmbedderPolicy: false,
});

// CORS configuration
export const corsOptions = cors({
  origin: (origin, callback) => {
    // In development, allow all origins
    if (process.env.NODE_ENV === 'development') {
      callback(null, true);
      return;
    }
    
    // In production, check allowed origins
    const allowedOrigins = [
      'http://localhost:5000',
      'http://localhost:3000',
      ...(process.env.REPLIT_DOMAINS?.split(',') || []).map(domain => `https://${domain}`),
    ];
    
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error('Nieautoryzowane źródło żądania'));
    }
  },
  credentials: true,
});

// Input validation and sanitization
export const validateInput = (req: Request, res: Response, next: NextFunction) => {
  // Remove any potential XSS attempts from request body
  if (req.body) {
    req.body = sanitizeObject(req.body);
  }
  
  // Log suspicious activity
  const suspiciousPatterns = [
    /<script[^>]*>.*?<\/script>/gi,
    /javascript:/gi,
    /on\w+\s*=/gi,
    /\b(union|select|insert|update|delete|drop|create|alter)\s+/gi,
  ];

  const bodyString = JSON.stringify(req.body || {});
  const hasSuspiciousContent = suspiciousPatterns.some(pattern => pattern.test(bodyString));

  if (hasSuspiciousContent) {
    // Log potential attack
    storage.createSystemLog({
      action: 'suspicious_input_detected',
      resource: 'security',
      details: { 
        path: req.path,
        method: req.method,
        body: req.body,
        suspicious: true 
      },
      ipAddress: req.ip,
      userAgent: req.get('User-Agent'),
      severity: 'warning',
    }).catch(console.error);
  }

  next();
};

function sanitizeObject(obj: any): any {
  if (typeof obj === 'string') {
    return obj
      .replace(/<script[^>]*>.*?<\/script>/gi, '')
      .replace(/javascript:/gi, '')
      .replace(/on\w+\s*=/gi, '')
      .trim();
  }
  
  if (Array.isArray(obj)) {
    return obj.map(sanitizeObject);
  }
  
  if (obj && typeof obj === 'object') {
    const sanitized: any = {};
    for (const [key, value] of Object.entries(obj)) {
      sanitized[key] = sanitizeObject(value);
    }
    return sanitized;
  }
  
  return obj;
}

// Role-based access control middleware
export const requireRole = (requiredRole: string) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const user = req.user as any;
    
    if (!user?.claims?.sub) {
      return res.status(401).json({ message: 'Nieautoryzowany dostęp' });
    }

    const dbUser = await storage.getUser(user.claims.sub);
    if (!dbUser) {
      return res.status(401).json({ message: 'Użytkownik nie został znaleziony' });
    }

    const roleHierarchy = {
      'client': 1,
      'operator': 2,
      'admin': 3,
    };

    const userRole = roleHierarchy[dbUser.role as keyof typeof roleHierarchy] || 0;
    const requiredRoleLevel = roleHierarchy[requiredRole as keyof typeof roleHierarchy] || 0;

    if (userRole < requiredRoleLevel) {
      // Log unauthorized access attempt
      await storage.createSystemLog({
        userId: dbUser.id,
        action: 'unauthorized_access_attempt',
        resource: 'authorization',
        details: { 
          requiredRole,
          userRole: dbUser.role,
          path: req.path,
          method: req.method 
        },
        ipAddress: req.ip,
        userAgent: req.get('User-Agent'),
        severity: 'warning',
      });

      return res.status(403).json({ message: 'Niewystarczające uprawnienia' });
    }

    next();
  };
};

// Audit logging middleware
export const auditLog = (action: string, resource: string) => {
  return async (req: Request, res: Response, next: NextFunction) => {
    const user = req.user as any;
    const userId = user?.claims?.sub;

    // Log the action after response
    res.on('finish', async () => {
      try {
        await storage.createSystemLog({
          userId,
          action,
          resource,
          details: {
            method: req.method,
            path: req.path,
            statusCode: res.statusCode,
            body: req.method !== 'GET' ? req.body : undefined,
          },
          ipAddress: req.ip,
          userAgent: req.get('User-Agent'),
          severity: res.statusCode >= 400 ? 'warning' : 'info',
        });
      } catch (error) {
        console.error('Audit logging failed:', error);
      }
    });

    next();
  };
};
