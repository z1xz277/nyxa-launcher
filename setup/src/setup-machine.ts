export type SetupStage =
  | 'welcome'
  | 'checking'
  | 'downloading'
  | 'verifying'
  | 'ready'
  | 'installing'
  | 'complete'
  | 'error';

export interface SetupState {
  stage: SetupStage;
  message: string;
  progress: number;
  version: string;
}

export type SetupEvent =
  | { type: 'START' }
  | { type: 'DOWNLOAD' }
  | { type: 'VERIFY' }
  | { type: 'READY'; version: string }
  | { type: 'INSTALL' }
  | { type: 'COMPLETE' }
  | { type: 'PROGRESS'; progress: number }
  | { type: 'ERROR'; message: string }
  | { type: 'RETRY' }
  | { type: 'CANCEL' };

export const initialSetupState: SetupState = {
  stage: 'welcome',
  message: 'Get the latest verified Nyxa release from GitHub.',
  progress: 0,
  version: '',
};

const checkingMessage = 'Checking GitHub for the latest verified release…';

export function reduceSetup(state: SetupState, event: SetupEvent): SetupState {
  switch (event.type) {
    case 'START':
      return state.stage === 'welcome' ? { ...state, stage: 'checking', message: checkingMessage } : state;
    case 'DOWNLOAD':
      return state.stage === 'checking' ? { ...state, stage: 'downloading', message: 'Downloading Nyxa…', progress: 0 } : state;
    case 'VERIFY':
      return state.stage === 'downloading' ? { ...state, stage: 'verifying', message: 'Verifying SHA-256 checksum…', progress: 1 } : state;
    case 'READY':
      return state.stage === 'verifying' ? { ...state, stage: 'ready', message: 'Verified and ready to install.', version: event.version, progress: 1 } : state;
    case 'INSTALL':
      return state.stage === 'ready' ? { ...state, stage: 'installing', message: 'Starting the Nyxa installer…' } : state;
    case 'COMPLETE':
      return state.stage === 'installing' ? { ...state, stage: 'complete', message: 'Nyxa is installed. You can close this window.' } : state;
    case 'PROGRESS':
      return state.stage === 'downloading' ? { ...state, progress: Math.max(0, Math.min(1, event.progress)) } : state;
    case 'ERROR':
      return { ...state, stage: 'error', message: event.message };
    case 'RETRY':
      return { ...initialSetupState, stage: 'checking', message: checkingMessage };
    case 'CANCEL':
      return { ...initialSetupState };
  }
}
