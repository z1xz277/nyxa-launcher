import { invoke } from '@tauri-apps/api/core';
import { listen } from '@tauri-apps/api/event';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { openUrl } from '@tauri-apps/plugin-opener';
import { initialSetupState, reduceSetup, type SetupEvent } from './setup-machine';
import './styles.css';

interface ReleaseDto {
  version: string;
  installerName: string;
  installerUrl: string;
  checksumsUrl: string;
  releasePage: string;
}

interface DownloadResult {
  path: string;
  size: number;
  checksum: string;
  verified: boolean;
}

const select = <T extends Element>(selector: string) => document.querySelector<T>(selector)!;
const title = select<HTMLHeadingElement>('#setup-title');
const message = select<HTMLParagraphElement>('#setup-message');
const progress = select<HTMLDivElement>('#setup-progress');
const progressFill = select<SVGCircleElement>('#setup-progress-fill');
const percent = select<HTMLSpanElement>('#setup-percent');
const version = select<HTMLSpanElement>('#setup-version');
const primary = select<HTMLButtonElement>('#primary');
const secondary = select<HTMLButtonElement>('#secondary');
const releaseLink = select<HTMLButtonElement>('#release-link');
const circumference = 2 * Math.PI * 44;

let state = initialSetupState;
let release: ReleaseDto | null = null;
let download: DownloadResult | null = null;

function dispatch(event: SetupEvent) {
  state = reduceSetup(state, event);
  render();
}

function render() {
  title.textContent = state.stage === 'welcome' ? 'A cleaner way to launch.' : state.stage === 'complete' ? 'Nyxa is ready.' : 'Setting up Nyxa.';
  message.textContent = state.message;
  const active = ['checking', 'downloading', 'verifying', 'ready', 'installing'].includes(state.stage);
  progress.hidden = !active;
  progress.classList.toggle('is-indeterminate', state.stage === 'checking');
  progressFill.style.strokeDasharray = `${circumference}`;
  progressFill.style.strokeDashoffset = `${circumference * (1 - state.progress)}`;
  percent.textContent = state.stage === 'checking' ? '…' : `${Math.round(state.progress * 100)}%`;
  version.textContent = state.version ? `v${state.version}` : '';
  primary.disabled = ['checking', 'downloading', 'verifying', 'installing'].includes(state.stage);
  secondary.hidden = !['checking', 'downloading', 'verifying', 'ready', 'error'].includes(state.stage);
  releaseLink.hidden = !release;
  primary.textContent = state.stage === 'welcome' ? 'Continue' : state.stage === 'ready' ? 'Install Nyxa' : state.stage === 'error' ? 'Retry' : state.stage === 'complete' ? 'Close' : 'Please wait…';
}

async function start() {
  dispatch(state.stage === 'error' ? { type: 'RETRY' } : { type: 'START' });
  release = null;
  download = null;
  try {
    release = await invoke<ReleaseDto>('fetch_release');
    dispatch({ type: 'DOWNLOAD' });
    download = await invoke<DownloadResult>('download_installer', {
      installerUrl: release.installerUrl,
      checksumsUrl: release.checksumsUrl,
      installerName: release.installerName,
    });
    dispatch({ type: 'VERIFY' });
    const verified = await invoke<boolean>('verify_installer', { path: download.path, expected: download.checksum });
    if (!download.verified || !verified) throw new Error('The installer checksum did not match.');
    dispatch({ type: 'READY', version: release.version });
  } catch (error) {
    dispatch({ type: 'ERROR', message: error instanceof Error ? error.message : 'Setup failed.' });
  }
}

primary.addEventListener('click', async () => {
  if (state.stage === 'welcome' || state.stage === 'error') {
    await start();
  } else if (state.stage === 'ready' && download) {
    dispatch({ type: 'INSTALL' });
    try {
      const exitCode = await invoke<number>('launch_installer', { path: download.path, expected: download.checksum });
      if (exitCode !== 0) throw new Error(`The installer exited with code ${exitCode}.`);
      dispatch({ type: 'COMPLETE' });
    } catch (error) {
      dispatch({ type: 'ERROR', message: error instanceof Error ? error.message : 'The installer could not start.' });
    }
  } else if (state.stage === 'complete') {
    await getCurrentWindow().close();
  }
});

secondary.addEventListener('click', async () => {
  if (['checking', 'downloading', 'verifying'].includes(state.stage)) {
    await getCurrentWindow().close();
    return;
  }
  release = null;
  download = null;
  dispatch({ type: 'CANCEL' });
});

releaseLink.addEventListener('click', () => {
  if (release) void openUrl(release.releasePage);
});
select('#minimize').addEventListener('click', () => void getCurrentWindow().minimize());
select('#close').addEventListener('click', () => void getCurrentWindow().close());
void listen<{ downloaded: number; total: number }>('download-progress', ({ payload }) => {
  if (payload.total > 0) dispatch({ type: 'PROGRESS', progress: payload.downloaded / payload.total });
});

render();
