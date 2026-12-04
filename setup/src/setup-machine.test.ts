import { describe, expect, it } from 'vitest';
import { initialSetupState, reduceSetup, type SetupEvent } from './setup-machine';

describe('setup state machine', () => {
  it('moves through the happy path', () => {
    let state = reduceSetup(initialSetupState, { type: 'START' });
    const events: SetupEvent[] = [
      { type: 'DOWNLOAD' }, { type: 'VERIFY' }, { type: 'READY', version: '1.1.0' },
      { type: 'INSTALL' }, { type: 'COMPLETE' },
    ];
    for (const event of events) state = reduceSetup(state, event);
    expect(state.stage).toBe('complete');
  });

  it('stores errors and supports retry', () => {
    const failed = reduceSetup(initialSetupState, { type: 'ERROR', message: 'Network failed.' });
    expect(failed.stage).toBe('error');
    expect(failed.message).toBe('Network failed.');
    expect(reduceSetup(failed, { type: 'RETRY' }).stage).toBe('checking');
  });

  it('does not advance from welcome without an explicit start', () => {
    expect(reduceSetup(initialSetupState, { type: 'DOWNLOAD' }).stage).toBe('welcome');
  });

  it('clamps real byte progress to the 0 through 1 range', () => {
    const downloading = reduceSetup(reduceSetup(initialSetupState, { type: 'START' }), { type: 'DOWNLOAD' });
    expect(reduceSetup(downloading, { type: 'PROGRESS', progress: 1.4 }).progress).toBe(1);
    expect(reduceSetup(downloading, { type: 'PROGRESS', progress: -0.2 }).progress).toBe(0);
  });

  it('returns to welcome when cancelled before installation', () => {
    const ready = reduceSetup(reduceSetup(initialSetupState, { type: 'START' }), { type: 'CANCEL' });
    expect(ready.stage).toBe('welcome');
  });
});
