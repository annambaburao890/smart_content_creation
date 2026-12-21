import { useNavigate } from 'react-router-dom';
import { AppSidebar } from '@/components/Sidebar';
import { SearchHistory } from '@/components/SearchHistory';
import { Button } from '@/components/ui/button';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';
import { useSearchHistoryContext } from '@/hooks/use-search-history';

const History = () => {
  const { history, isLoading, clearHistory } = useSearchHistoryContext();
  const navigate = useNavigate();

  const openHistoryItem = (type: (typeof history)[number]['type']) => {
    if (type === 'chat') navigate('/chat');
    else if (type === 'image' || type === 'search') navigate('/generate-image');
    else navigate('/generate');
  };

  return (
    <SidebarProvider>
      <div className="flex h-screen w-full bg-background">
        <AppSidebar />
        <main className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-12 items-center justify-between border-b px-4">
            <div className="flex items-center gap-2">
              <SidebarTrigger />
              <h1 className="text-lg font-semibold">Your History</h1>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => void clearHistory()}
              disabled={isLoading || history.length === 0}
            >
              Clear history
            </Button>
          </header>
          <section className="mx-auto flex w-full max-w-4xl flex-1 flex-col p-6">
            {isLoading ? (
              <div className="flex flex-1 items-center justify-center text-muted-foreground">Loading your history...</div>
            ) : (
              <SearchHistory
                items={history}
                onItemClick={(item) => openHistoryItem(item.type)}
              />
            )}
          </section>
        </main>
      </div>
    </SidebarProvider>
  );
};

export default History;
