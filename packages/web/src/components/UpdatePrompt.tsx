import { useIntl } from 'react-intl';
import { RefreshCw, X } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';

const UPDATE_CHECK_INTERVAL_MS = 60 * 60 * 1000;

/**
 * Polls for a new deployment: an installed app is often resumed rather than
 * relaunched, so the browser's own check on navigation is not enough.
 */
function watchForUpdates(registration: ServiceWorkerRegistration): void {
  const check = () => {
    // Fails when offline; the next check will retry.
    registration.update().catch(() => undefined);
  };
  setInterval(check, UPDATE_CHECK_INTERVAL_MS);
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') check();
  });
}

/**
 * Offers to reload once a new version has been downloaded. Configurations are
 * persisted on every change, so reloading loses nothing.
 */
export function UpdatePrompt() {
  const intl = useIntl();
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW: (_url, registration) => {
      if (registration) watchForUpdates(registration);
    },
  });

  if (!needRefresh) return null;

  return (
    <div className="toast toast-end toast-bottom z-50 print:hidden">
      <div role="status" className="alert alert-info shadow-lg">
        <span>{intl.formatMessage({ id: 'update.available' })}</span>
        <button className="btn btn-sm btn-primary gap-1" onClick={() => void updateServiceWorker()}>
          <RefreshCw size={14} />
          {intl.formatMessage({ id: 'update.reload' })}
        </button>
        <button
          className="btn btn-sm btn-ghost btn-circle"
          aria-label={intl.formatMessage({ id: 'update.dismiss' })}
          onClick={() => setNeedRefresh(false)}
        >
          <X size={16} />
        </button>
      </div>
    </div>
  );
}
