import { VideoCallManager } from './VideoCallManager';
import { UIManager } from './UIManager';
import { MediaDeviceHelper } from './MediaDeviceHelper';
import './style.css';

class App {
  private videoCallManager = new VideoCallManager();
  private uiManager = new UIManager();

  constructor() {
    this.uiManager.showLobby();
    this.setupListeners();
  }

  private setupListeners(): void {
    document.addEventListener('click', (e) => {
      const t = e.target as HTMLElement;
      if (t.id === 'joinBtn' || t.closest('#joinBtn')) {
        e.preventDefault();
        this.handleJoinRoom();
      }
    });

    document.addEventListener('keypress', (e) => {
      if (e.key === 'Enter') {
        const t = e.target as HTMLElement;
        if (t.id === 'roomId' || t.id === 'userName') {
          e.preventDefault();
          this.handleJoinRoom();
        }
      }
    });
  }

  private async handleJoinRoom(): Promise<void> {
    const roomIdInput = document.getElementById('roomId') as HTMLInputElement;
    const userNameInput = document.getElementById('userName') as HTMLInputElement;
    const joinBtn = document.getElementById('joinBtn') as HTMLButtonElement;

    if (!roomIdInput || !userNameInput) return;

    const roomId = roomIdInput.value.trim();
    const userName = userNameInput.value.trim();

    if (!roomId) return this.uiManager.showError('Please enter a room name');
    if (!userName) return this.uiManager.showError('Please enter your name');
    if (!navigator.mediaDevices?.getUserMedia) {
      return this.uiManager.showError('Media devices not supported');
    }

    try {
      joinBtn.disabled = true;
      joinBtn.innerHTML = '<span>Requesting permissions...</span>';

      const permission = await MediaDeviceHelper.requestPermissions();
      if (!permission.success) throw new Error(permission.error);

      permission.stream?.getTracks().forEach(t => t.stop());

      const devices = await MediaDeviceHelper.checkMediaDevices();
      if (!devices.hasMicrophone) {
        throw new Error('No microphone found. Please connect a microphone.');
      }

      joinBtn.innerHTML = '<span>Joining room...</span>';

      await this.videoCallManager.initialize({
        roomId,
        userName,
        audioOnly: permission.audioOnly ?? false,
      });
    } catch (e: any) {
      this.uiManager.showError(e.message || 'Failed to join room');
      joinBtn.disabled = false;
      joinBtn.innerHTML = '<span>Join Room</span>';
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', () => new App());
} else {
  new App();
}
