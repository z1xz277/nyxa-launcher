/// <reference types="vite/client" />

import type { NyxaApi } from '../../shared/types';

declare global {
  interface Window {
    nyxa: NyxaApi;
  }
}

export {};
