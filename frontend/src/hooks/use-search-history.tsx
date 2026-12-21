import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import type { HistoryItem } from '@/components/SearchHistory';
import { useToast } from '@/components/ui/use-toast';
import { useAuth } from '@/hooks/use-auth';
import { historyService } from '@/services/api';

const MAX_HISTORY_ITEMS = 50;

interface SearchHistoryContextValue {
  history: HistoryItem[];
  isLoading: boolean;
  addToHistory: (item: Pick<HistoryItem, 'type' | 'query'>) => Promise<void>;
  clearHistory: () => Promise<void>;
  getRecentByType: (type: HistoryItem['type'], limit?: number) => HistoryItem[];
}

const SearchHistoryContext = createContext<SearchHistoryContextValue | undefined>(undefined);

export function SearchHistoryProvider({ children }: { children: ReactNode }) {
  const { user, isLoading: isAuthLoading } = useAuth();
  const { toast } = useToast();
  const [history, setHistory] = useState<HistoryItem[]>([]);
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    let active = true;
    if (isAuthLoading) return;
    if (!user) {
      setHistory([]);
      setIsLoading(false);
      return;
    }

    setIsLoading(true);
    historyService.getAll()
      .then((items) => {
        if (active) setHistory(items);
      })
      .catch((error: unknown) => {
        console.error('Unable to load account history:', error);
        if (active) {
          toast({
            title: 'History unavailable',
            description: 'Could not load your saved history. Please try again.',
            variant: 'destructive',
          });
        }
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [user, isAuthLoading, toast]);

  const addToHistory = async (item: Pick<HistoryItem, 'type' | 'query'>) => {
    if (!user || !item.query.trim()) return;

    try {
      const savedItem = await historyService.add(item);
      setHistory((previous) => [
        savedItem,
        ...previous.filter((entry) => entry.id !== savedItem.id),
      ].slice(0, MAX_HISTORY_ITEMS));
    } catch (error) {
      console.error('Unable to save account history:', error);
      toast({
        title: 'History not saved',
        description: 'Your activity could not be added to history. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const clearHistory = async () => {
    if (!user) {
      setHistory([]);
      return;
    }

    try {
      await historyService.clear();
      setHistory([]);
    } catch (error) {
      console.error('Unable to clear account history:', error);
      toast({
        title: 'History not cleared',
        description: 'Could not clear your saved history. Please try again.',
        variant: 'destructive',
      });
    }
  };

  const getRecentByType = (type: HistoryItem['type'], limit = 5) =>
    history.filter((item) => item.type === type).slice(0, limit);

  return (
    <SearchHistoryContext.Provider value={{
      history,
      isLoading,
      addToHistory,
      clearHistory,
      getRecentByType,
    }}>
      {children}
    </SearchHistoryContext.Provider>
  );
}

export function useSearchHistoryContext() {
  const context = useContext(SearchHistoryContext);
  if (!context) {
    throw new Error('useSearchHistoryContext must be used within a SearchHistoryProvider');
  }
  return context;
}
