import type { useRegisterSW as UseRegisterSW } from 'virtual:pwa-register/react';

/** Inert stand-in for the virtual module vite-plugin-pwa only provides to dev and build. */
export const useRegisterSW: typeof UseRegisterSW = () => ({
  needRefresh: [false, () => undefined],
  offlineReady: [false, () => undefined],
  updateServiceWorker: () => Promise.resolve(),
});
