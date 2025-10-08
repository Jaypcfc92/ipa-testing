import { useCallback } from 'react';
import createLog from '@/app/lib/server-actions';

export default function usePDFEvents({
  url,
  userId,
}: {
  url: string;
  userId: string;
}) {
  const handleEvent = useCallback(
    async (action: string) => {
      await createLog({ action, url, userId, type: 'pdf', group: '0' });
    },
    [userId, url]
  );

  return {
    handleClick: () => handleEvent('click'),
    handleLoadPage: () => handleEvent('load page'),
  };
}
