import { Card } from '@/components/ui/card';

interface MetricItem {
  label: string;
  value: number | null;
  suffix?: string;
  description?: string;
}

interface CounterProps {
  metrics: MetricItem[];
}

export function Counter({ metrics }: CounterProps) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {metrics.map((item) => (
        <Card key={item.label} className="text-center">
          <div className="font-display text-3xl font-bold tracking-tight text-text">
            {item.value !== null ? (
              <>
                {item.value}
                {item.suffix}
              </>
            ) : (
              <span className="text-lg text-text-muted">Temporarily unavailable</span>
            )}
          </div>
          <div className="mt-1 text-xs font-semibold uppercase tracking-wider text-primary">
            {item.label}
          </div>
          {item.description && (
            <div className="mt-1 text-xs text-text-muted">{item.description}</div>
          )}
        </Card>
      ))}
    </div>
  );
}

