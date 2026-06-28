import { useState } from 'react';
import { useRiderStore } from '../store/riderStore';
import { sosApi } from '../lib/api';
import toast from 'react-hot-toast';

export function useSosAlerts() {
  const { activeSos, sosHistory, resolveSos } = useRiderStore();
  const [isResolving, setIsResolving] = useState(false);

  const resolveAlert = async (sosId: string) => {
    setIsResolving(true);
    try {
      await sosApi.resolve(sosId);
      resolveSos(sosId);
      toast.success('SOS marked as resolved');
    } catch {
      toast.error('Failed to resolve SOS. Please try again.');
    } finally {
      setIsResolving(false);
    }
  };

  return { activeSos, sosHistory, resolveAlert, isResolving };
}
