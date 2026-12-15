import { useEffect } from 'react';

export function useDocumentTitle(title) {
  useEffect(() => {
    document.title = title ? `${title} · AI Travel Partner` : 'AI Travel Partner';
  }, [title]);
}
