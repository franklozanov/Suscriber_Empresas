import { useState, useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Shuffle, Loader2 } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';

interface ConsecutiveSelectorProps {
  value: string | null;
  onChange: (consecutive: string) => void;
  serviceId?: string;
}

export function ConsecutiveSelector({ value, onChange, serviceId }: ConsecutiveSelectorProps) {
  const [selectedConsecutive, setSelectedConsecutive] = useState<string | null>(value);

  const { data: available, isLoading: loadingAvailable } = useQuery<string[]>({
    queryKey: ['/api/consecutives/available', serviceId],
    queryFn: async () => {
      const url = serviceId 
        ? `/api/consecutives/available?serviceId=${serviceId}`
        : '/api/consecutives/available';
      const response = await fetch(url, { credentials: 'include' });
      if (!response.ok) throw new Error('Failed to fetch available consecutives');
      return response.json();
    },
  });

  const { data: assigned, isLoading: loadingAssigned } = useQuery<string[]>({
    queryKey: ['/api/consecutives/assigned', serviceId],
    queryFn: async () => {
      const url = serviceId 
        ? `/api/consecutives/assigned?serviceId=${serviceId}`
        : '/api/consecutives/assigned';
      const response = await fetch(url, { credentials: 'include' });
      if (!response.ok) throw new Error('Failed to fetch assigned consecutives');
      return response.json();
    },
  });

  const isLoading = loadingAvailable || loadingAssigned;
  const assignedSet = new Set(assigned || []);

  useEffect(() => {
    if (selectedConsecutive) {
      onChange(selectedConsecutive);
    }
  }, [selectedConsecutive, onChange]);

  const handleRandomSelection = () => {
    if (available && available.length > 0) {
      const randomIndex = Math.floor(Math.random() * available.length);
      const randomConsecutive = available[randomIndex];
      setSelectedConsecutive(randomConsecutive);
    }
  };

  const handleSelect = (consecutive: string) => {
    if (!assignedSet.has(consecutive)) {
      setSelectedConsecutive(consecutive);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-8">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  const allConsecutives = [...(available || []), ...(assigned || [])].sort();

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <Label>Seleccionar Consecutivo</Label>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={handleRandomSelection}
          disabled={!available || available.length === 0}
          data-testid="button-random-consecutive"
        >
          <Shuffle className="h-4 w-4 mr-2" />
          Aleatorio
        </Button>
      </div>

      {selectedConsecutive && (
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Seleccionado:</span>
          <Badge variant="default" className="text-base" data-testid="badge-selected-consecutive">
            {selectedConsecutive}
          </Badge>
        </div>
      )}

      <ScrollArea className="h-[200px] rounded-lg border bg-muted/30 p-3">
        <div className="grid grid-cols-5 gap-2">
          {allConsecutives.map((consecutive) => {
            const isAssigned = assignedSet.has(consecutive);
            const isSelected = consecutive === selectedConsecutive;

            return (
              <Button
                key={consecutive}
                type="button"
                variant={isSelected ? 'default' : 'outline'}
                size="sm"
                onClick={() => handleSelect(consecutive)}
                disabled={isAssigned}
                className={`
                  font-mono
                  ${isAssigned ? 'opacity-40 cursor-not-allowed' : 'hover-elevate active-elevate-2'}
                  ${isSelected ? 'ring-2 ring-primary' : ''}
                `}
                data-testid={`button-consecutive-${consecutive}`}
              >
                {consecutive}
              </Button>
            );
          })}
        </div>
      </ScrollArea>
    </div>
  );
}
