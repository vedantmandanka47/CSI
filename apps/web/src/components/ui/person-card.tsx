import React from 'react';
import { Card } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';

interface PersonCardProps {
  name: string;
  role: string;
  scope?: string;
  description?: string;
}

export function PersonCard({ name, role, scope, description }: PersonCardProps) {
  return (
    <Card className="space-y-3 text-left">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-mono text-xs font-medium text-text-muted">{role}</span>
        {scope && <Badge>{scope}</Badge>}
      </div>
      <h3 className="font-display text-base font-bold text-text">{name}</h3>
      {description && <p className="text-xs leading-relaxed text-text-muted">{description}</p>}
    </Card>
  );
}
