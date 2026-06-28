import { useEffect, useState } from 'react';
import { useRiderStore } from '../store/riderStore';
import { locationApi } from '../lib/api';
import type { LocationSnapshot } from '../types/location';

export function useRiderLocation(riderId: string | null) {
  const { location, setLocation } = useRiderStore();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!riderId) return;
    setIsLoading(true);
    locationApi
      .getLatest(riderId)
      .then((res) => {
        setLocation(res.data);
        setError(null);
      })
      .catch(() => {
        setError('Could not fetch rider location');
      })
      .finally(() => setIsLoading(false));
  }, [riderId, setLocation]);

  return { location: location as LocationSnapshot | null, isLoading, error };
}
