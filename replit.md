# Overview

LegalNexus is a comprehensive AI-powered legal document processing and case management system. The application serves as a digital legal assistant that analyzes legal documents, generates appropriate responses, and manages legal cases through their entire lifecycle. It features multi-role access control (clients, operators, administrators), secure document handling, integrated payment processing via Stripe, and automated AI-driven analysis using OpenAI's GPT models.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture

**Framework**: React 18 with TypeScript, built using Vite for fast development and optimized production builds.

**UI Framework**: Shadcn/UI components built on Radix UI primitives with Tailwind CSS for styling. The design system provides consistent, accessible components with dark/light theme support.

**State Management**: TanStack Query (React Query) handles server state management, caching, and synchronization. Local component state is managed with React hooks.

**Routing**: Wouter provides lightweight client-side routing with role-based route protection.

**Authentication**: Session-based authentication integrated with Replit's OpenID Connect (OIDC) system for secure user management.

## Backend Architecture

**Runtime**: Node.js with Express.js framework providing RESTful API endpoints.

**Database**: PostgreSQL with Drizzle ORM for type-safe database operations. The schema supports users, legal cases, documents, AI analyses, payments, notifications, and audit logs.

**Authentication**: OpenID Connect integration with Replit's auth system, providing secure session management with PostgreSQL session storage.

**File Storage**: Local file system with AES-256 encryption for sensitive document storage. Files are encrypted at rest with configurable storage paths.

**AI Integration**: OpenAI GPT models for document analysis and legal response generation. Includes vision capabilities for image-based document processing.

**Queue System**: Designed for Celery integration for handling long-running tasks like document processing and AI analysis (infrastructure ready).

## Security Architecture

**Rate Limiting**: Implemented with express-rate-limit, featuring different limits for authentication, file uploads, and general API usage.

**Security Headers**: Helmet.js provides comprehensive security headers including CSP, HSTS, and XSS protection.

**Input Validation**: Zod schema validation for all API inputs with sanitization.

**Role-Based Access Control**: Three-tier role system (client, operator, admin) with granular permission checks.

**Audit Logging**: Comprehensive system logs tracking user actions, security events, and system changes.

**Data Encryption**: Documents encrypted at rest, sensitive data handling with proper key management.

## Payment System

**Payment Processor**: Stripe integration for handling subscription billing and one-time payments.

**Service Tiers**: Multiple service levels including basic analysis, extended analysis, response letter generation, and legal consultations.

**Webhook Support**: Stripe webhook handling for real-time payment status updates and subscription management.

# External Dependencies

## Core Infrastructure

- **Neon Database**: PostgreSQL hosting with serverless scaling capabilities
- **Replit Auth**: OpenID Connect authentication provider
- **Stripe**: Payment processing and subscription management

## AI and ML Services

- **OpenAI API**: GPT-5 model for document analysis and legal response generation
- **OpenAI Vision API**: Image processing capabilities for scanned documents and photos

## Development and Deployment

- **Vite**: Frontend build tool and development server
- **Drizzle Kit**: Database migration and schema management
- **ESBuild**: Backend bundling for production deployment

## Communication Services

- **Nodemailer**: Email service integration (SMTP configuration required)
- **SMS Service**: Ready for integration (provider configuration needed)

## Security and Monitoring

- **Helmet.js**: Security headers and protection middleware
- **Express Rate Limit**: API rate limiting and DDoS protection
- **CORS**: Cross-origin resource sharing configuration

## Frontend Libraries

- **Radix UI**: Accessible component primitives
- **TanStack Query**: Server state management
- **React Hook Form**: Form handling and validation
- **Tailwind CSS**: Utility-first CSS framework