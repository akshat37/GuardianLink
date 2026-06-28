import { CheckCircle } from 'lucide-react';
import { Button } from '../ui/Button';

interface ResolveButtonProps {
  sosId: string;
  onResolve: (id: string) => void;
  isResolving?: boolean;
}

export function ResolveButton({ sosId, onResolve, isResolving = false }: ResolveButtonProps) {
  return (
    <Button
      variant="primary"
      loading={isResolving}
      onClick={() => onResolve(sosId)}
      className="gap-1"
    >
      <CheckCircle size={16} />
      Mark as Resolved
    </Button>
  );
}
