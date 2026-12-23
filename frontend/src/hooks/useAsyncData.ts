import { useCallback, useEffect, useState } from 'react';
import type { Dispatch, SetStateAction } from 'react';

export interface AsyncDataResult<T> {
  data: T | null;
  setData: Dispatch<SetStateAction<T | null>>;
  isLoading: boolean;
  error: string | null;
  retry: () => void;
}

export function useAsyncData<T>(
  fetcher: () => Promise<T>,
  reloadKey?: string | number,
): AsyncDataResult<T> {
  const [data, setData] = useState<T | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

  const retry = useCallback(() => {
    setIsLoading(true);
    setError(null);
    setReloadToken((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let isCancelled = false;

    void (async () => {
      try {
        const result = await fetcher();
        if (!isCancelled) {
          setData(result);
          setIsLoading(false);
        }
      } catch (err) {
        if (!isCancelled) {
          const message =
            err instanceof Error
              ? err.message
              : 'Ocurrió un error al cargar los datos.';
          setError(message);
          setIsLoading(false);
        }
      }
    })();

    return () => {
      isCancelled = true;
    };
  }, [fetcher, reloadToken, reloadKey]);

  return { data, setData, isLoading, error, retry };
}
