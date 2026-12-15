import { useCallback, useEffect, useState } from 'react';
import { AdminDashboard } from './components/AdminDashboard';
import { Navbar } from './components/Navbar';
import { PublicPortal } from './components/PublicPortal';
import { ReceiptLookupModal } from './components/ReceiptLookupModal';
import type { PortalBootstrapResponse } from './types/portal';

function getInitialMode(): 'public' | 'admin' {
  if (typeof window === 'undefined') return 'public';
  const path = window.location.pathname.toLowerCase();
  const hash = window.location.hash.toLowerCase();
  if (path.startsWith('/admin') || hash === '#admin') {
    return 'admin';
  }
  return 'public';
}

export default function App() {
  const [mode, setMode] = useState<'public' | 'admin'>(getInitialMode);
  const [portalData, setPortalData] = useState<PortalBootstrapResponse | null>(
    null
  );
  const [loading, setLoading] = useState(true);
  const [receiptLookupOpen, setReceiptLookupOpen] = useState(false);

  const loadPortalData = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/portal');
      const data = (await res.json()) as PortalBootstrapResponse;
      setPortalData(data);
    } catch {
      setPortalData({
        configured: false,
        tablesReady: false,
        missingTables: [
          'events',
          'event_age_categories',
          'event_questions',
          'participants',
          'registrations',
        ],
        events: [],
        setupError: 'Unable to reach portal API.',
      });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPortalData();
  }, [loadPortalData]);

  function handleSwitchMode(nextMode: 'public' | 'admin') {
    setMode(nextMode);
    if (typeof window !== 'undefined') {
      const targetUrl = nextMode === 'admin' ? '/admin' : '/';
      window.history.pushState({}, '', targetUrl);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  useEffect(() => {
    function onPopState() {
      setMode(getInitialMode());
    }
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col">
      <Navbar
        mode={mode}
        onSwitchMode={handleSwitchMode}
        onOpenReceiptLookup={() => setReceiptLookupOpen(true)}
      />

      <div className="flex-1">
        {mode === 'public' ? (
          <PublicPortal
            portalData={portalData}
            loading={loading}
            onRefresh={loadPortalData}
            onOpenReceiptLookup={() => setReceiptLookupOpen(true)}
            onGoToAdmin={() => handleSwitchMode('admin')}
          />
        ) : (
          <AdminDashboard
            supabaseConfigured={Boolean(portalData?.configured)}
            onPortalDataChanged={loadPortalData}
          />
        )}
      </div>

      <ReceiptLookupModal
        open={receiptLookupOpen}
        onClose={() => setReceiptLookupOpen(false)}
      />
    </div>
  );
}
