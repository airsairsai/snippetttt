import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { LegalCase } from "@shared/schema";

interface CaseCardProps {
  legalCase: LegalCase;
  showActions?: boolean;
  onStatusChange?: (caseId: string, status: string) => void;
}

export function CaseCard({ legalCase, showActions = false, onStatusChange }: CaseCardProps) {
  const getStatusBadge = (status: string) => {
    const variants = {
      pending: { variant: "secondary" as const, icon: "fa-clock", label: "Oczekuje" },
      in_progress: { variant: "default" as const, icon: "fa-spinner", label: "W trakcie" },
      analyzed: { variant: "outline" as const, icon: "fa-check-circle", label: "Przeanalizowane" },
      paid: { variant: "outline" as const, icon: "fa-credit-card", label: "Opłacone" },
      completed: { variant: "default" as const, icon: "fa-check", label: "Ukończone" },
      cancelled: { variant: "destructive" as const, icon: "fa-times", label: "Anulowane" },
    };

    const config = variants[status as keyof typeof variants] || variants.pending;
    
    return (
      <Badge variant={config.variant} className="flex items-center">
        <i className={`fas ${config.icon} mr-1`}></i>
        {config.label}
      </Badge>
    );
  };

  const getPriorityBadge = (priority: string) => {
    const variants = {
      low: { variant: "outline" as const, label: "Niska" },
      normal: { variant: "secondary" as const, label: "Normalna" },
      high: { variant: "default" as const, label: "Wysoka" },
      urgent: { variant: "destructive" as const, label: "Pilna" },
    };

    const config = variants[priority as keyof typeof variants] || variants.normal;
    
    return <Badge variant={config.variant}>{config.label}</Badge>;
  };

  const getDocumentTypeIcon = (type: string) => {
    const icons = {
      payment_order: "fa-file-invoice",
      bailiff_notice: "fa-gavel",
      court_summons: "fa-balance-scale",
      contract: "fa-handshake",
      invoice: "fa-receipt",
      other: "fa-file-alt",
    };

    return icons[type as keyof typeof icons] || icons.other;
  };

  const formatDate = (date: Date | string) => {
    return new Date(date).toLocaleDateString('pl-PL', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <Card className="hover:shadow-md transition-shadow" data-testid={`card-case-${legalCase.id}`}>
      <CardHeader className="pb-4">
        <div className="flex items-start justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
              <i className={`fas ${getDocumentTypeIcon(legalCase.documentType)} text-primary`}></i>
            </div>
            <div>
              <CardTitle className="text-lg">{legalCase.title}</CardTitle>
              <p className="text-sm text-muted-foreground">
                Sprawa #{legalCase.id.slice(-8)}
              </p>
            </div>
          </div>
          <div className="flex flex-col items-end space-y-2">
            {getStatusBadge(legalCase.status)}
            {legalCase.priority !== 'normal' && getPriorityBadge(legalCase.priority || 'normal')}
          </div>
        </div>
      </CardHeader>
      
      <CardContent className="pt-0">
        <div className="space-y-4">
          {legalCase.description && (
            <p className="text-sm text-muted-foreground line-clamp-2">
              {legalCase.description}
            </p>
          )}
          
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center space-x-4">
              <span className="text-muted-foreground">
                <i className="fas fa-calendar mr-1"></i>
                {formatDate(legalCase.createdAt)}
              </span>
              {legalCase.price && (
                <span className="font-semibold text-primary">
                  <i className="fas fa-tag mr-1"></i>
                  {legalCase.price} zł
                </span>
              )}
            </div>
            
            {legalCase.completedAt && (
              <span className="text-success text-sm">
                <i className="fas fa-check-circle mr-1"></i>
                Ukończono {formatDate(legalCase.completedAt)}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between pt-2">
            <Button variant="outline" size="sm" asChild>
              <Link href={`/cases/${legalCase.id}`} data-testid={`button-view-case-${legalCase.id}`}>
                <i className="fas fa-eye mr-2"></i>
                Zobacz szczegóły
              </Link>
            </Button>
            
            {showActions && (
              <div className="flex space-x-2">
                {legalCase.status === 'pending' && (
                  <Button
                    size="sm"
                    onClick={() => onStatusChange?.(legalCase.id, 'in_progress')}
                    data-testid={`button-start-case-${legalCase.id}`}
                  >
                    <i className="fas fa-play mr-2"></i>
                    Rozpocznij
                  </Button>
                )}
                
                {legalCase.status === 'in_progress' && (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onStatusChange?.(legalCase.id, 'completed')}
                    data-testid={`button-complete-case-${legalCase.id}`}
                  >
                    <i className="fas fa-check mr-2"></i>
                    Zakończ
                  </Button>
                )}
              </div>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
