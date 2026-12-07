import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { IntlProvider } from 'react-intl';
import { getMessages } from '@/i18n';
import { UpdatePrompt } from './UpdatePrompt';

const setNeedRefresh = vi.fn();
const updateServiceWorker = vi.fn(() => Promise.resolve());
let needRefresh = false;

vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: () => ({
    needRefresh: [needRefresh, setNeedRefresh],
    offlineReady: [false, vi.fn()],
    updateServiceWorker,
  }),
}));

function renderPrompt() {
  return render(
    <IntlProvider locale="fr" messages={getMessages('fr')}>
      <UpdatePrompt />
    </IntlProvider>,
  );
}

describe('UpdatePrompt', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('renders nothing while no update is waiting', () => {
    needRefresh = false;
    const { container } = renderPrompt();
    expect(container).toBeEmptyDOMElement();
  });

  it('activates the waiting version on reload', async () => {
    needRefresh = true;
    renderPrompt();
    expect(screen.getByRole('status')).toHaveTextContent('Une nouvelle version est disponible.');
    await userEvent.click(screen.getByRole('button', { name: /Mettre à jour/ }));
    expect(updateServiceWorker).toHaveBeenCalledOnce();
  });

  it('hides itself when dismissed', async () => {
    needRefresh = true;
    renderPrompt();
    await userEvent.click(screen.getByRole('button', { name: 'Plus tard' }));
    expect(setNeedRefresh).toHaveBeenCalledWith(false);
  });
});
