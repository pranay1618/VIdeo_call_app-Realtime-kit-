import { Participant } from './types';

export class UIManager {
  private videoGrid: HTMLElement;
  private controlsContainer: HTMLElement;
  private localVideoElement: HTMLVideoElement | null = null;
  private remoteVideoElements: Map<string, HTMLVideoElement> = new Map();
  private onMuteAudio?: () => void;
  private onMuteVideo?: () => void;
  private onLeaveCall?: () => void;
  private isAudioMuted = false;
  private isVideoMuted = false;

  constructor() {
    this.videoGrid = document.getElementById('videoGrid')!;
    this.controlsContainer = document.getElementById('controls')!;
  }

  setControlCallbacks(callbacks: {
    onMuteAudio: () => void;
    onMuteVideo: () => void;
    onLeaveCall: () => void;
  }) {
    this.onMuteAudio = callbacks.onMuteAudio;
    this.onMuteVideo = callbacks.onMuteVideo;
    this.onLeaveCall = callbacks.onLeaveCall;
    this.renderControls();
  }

  showLobby() {
    const app = document.getElementById('app')!;
    app.innerHTML = `
      <div class="lobby">
        <div class="lobby-container">
          <h1>🎥 Encrypted Group Video Call</h1>
          <p class="subtitle">Secure video conferencing with end-to-end encryption</p>
          
          <div class="form-group">
            <label for="roomId">Room Name</label>
            <input type="text" id="roomId" placeholder="Enter room name" value="room-${Math.random().toString(36).substr(2, 6)}" />
          </div>
          
          <div class="form-group">
            <label for="userName">Your Name</label>
            <input type="text" id="userName" placeholder="Enter your name" />
          </div>
          
          <button id="joinBtn" class="btn btn-primary">
            <span>Join Room</span>
          </button>
          
          <div class="features">
            <div class="feature">
              <span class="icon">🔒</span>
              <span>End-to-End Encrypted</span>
            </div>
            <div class="feature">
              <span class="icon">⚡</span>
              <span>Low Latency</span>
            </div>
            <div class="feature">
              <span class="icon">🌍</span>
              <span>Global Network</span>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  showCallScreen() {
    const app = document.getElementById('app')!;
    app.innerHTML = `
      <div class="call-screen">
        <div class="header">
          <div class="room-info">
            <span class="status-indicator"></span>
            <span id="roomName">Room</span>
          </div>
          <div class="participant-count">
            <span id="participantCount">1 participant</span>
          </div>
        </div>
        
        <div id="videoGrid" class="video-grid"></div>
        
        <div id="controls" class="controls"></div>
      </div>
    `;
    
    this.videoGrid = document.getElementById('videoGrid')!;
    this.controlsContainer = document.getElementById('controls')!;
    this.renderControls();
  }

  setRoomName(roomName: string) {
    const roomNameEl = document.getElementById('roomName');
    if (roomNameEl) {
      roomNameEl.textContent = roomName;
    }
  }

  updateParticipantCount(count: number) {
    const countEl = document.getElementById('participantCount');
    if (countEl) {
      countEl.textContent = `${count} participant${count !== 1 ? 's' : ''}`;
    }
  }

  addLocalVideo(stream: MediaStream, userName: string): void {
    const videoContainer = document.createElement('div');
    videoContainer.className = 'video-container local';
    videoContainer.id = 'local-video-container';

    const video = document.createElement('video');
    video.autoplay = true;
    video.muted = true;
    video.playsInline = true;
    video.srcObject = stream;

    const nameTag = document.createElement('div');
    nameTag.className = 'name-tag';
    nameTag.textContent = `${userName} (You)`;

    const statusIcons = document.createElement('div');
    statusIcons.className = 'status-icons';
    statusIcons.innerHTML = `
      <span class="status-icon mic-status" id="local-mic-status">🎤</span>
      <span class="status-icon cam-status" id="local-cam-status">📹</span>
    `;

    videoContainer.appendChild(video);
    videoContainer.appendChild(nameTag);
    videoContainer.appendChild(statusIcons);
    
    this.videoGrid.appendChild(videoContainer);
    this.localVideoElement = video;
    this.updateGridLayout();
  }

  addRemoteVideo(participantId: string, stream: MediaStream, userName: string): void {
    const videoContainer = document.createElement('div');
    videoContainer.className = 'video-container';
    videoContainer.id = `remote-${participantId}`;

    const video = document.createElement('video');
    video.autoplay = true;
    video.playsInline = true;
    video.srcObject = stream;

    const nameTag = document.createElement('div');
    nameTag.className = 'name-tag';
    nameTag.textContent = userName;

    const statusIcons = document.createElement('div');
    statusIcons.className = 'status-icons';

    videoContainer.appendChild(video);
    videoContainer.appendChild(nameTag);
    videoContainer.appendChild(statusIcons);
    
    this.videoGrid.appendChild(videoContainer);
    this.remoteVideoElements.set(participantId, video);
    this.updateGridLayout();
  }

  removeRemoteVideo(participantId: string): void {
    const container = document.getElementById(`remote-${participantId}`);
    if (container) {
      container.remove();
      this.remoteVideoElements.delete(participantId);
      this.updateGridLayout();
    }
  }

  updateLocalAudioStatus(enabled: boolean): void {
    this.isAudioMuted = !enabled;
    const icon = document.getElementById('local-mic-status');
    if (icon) {
      icon.textContent = enabled ? '🎤' : '🔇';
    }
    this.renderControls();
  }

  updateLocalVideoStatus(enabled: boolean): void {
    this.isVideoMuted = !enabled;
    const icon = document.getElementById('local-cam-status');
    if (icon) {
      icon.textContent = enabled ? '📹' : '📷';
    }
    this.renderControls();
  }

  private updateGridLayout(): void {
    const containers = this.videoGrid.children.length;
    
    if (containers === 1) {
      this.videoGrid.className = 'video-grid grid-1';
    } else if (containers === 2) {
      this.videoGrid.className = 'video-grid grid-2';
    } else if (containers <= 4) {
      this.videoGrid.className = 'video-grid grid-4';
    } else if (containers <= 6) {
      this.videoGrid.className = 'video-grid grid-6';
    } else {
      this.videoGrid.className = 'video-grid grid-9';
    }
  }

  private renderControls(): void {
    this.controlsContainer.innerHTML = `
      <button id="muteAudioBtn" class="control-btn ${this.isAudioMuted ? 'muted' : ''}">
        <span class="icon">${this.isAudioMuted ? '🔇' : '🎤'}</span>
        <span class="label">${this.isAudioMuted ? 'Unmute' : 'Mute'}</span>
      </button>
      
      <button id="muteVideoBtn" class="control-btn ${this.isVideoMuted ? 'muted' : ''}">
        <span class="icon">${this.isVideoMuted ? '📷' : '📹'}</span>
        <span class="label">${this.isVideoMuted ? 'Start Video' : 'Stop Video'}</span>
      </button>
      
      <button id="leaveBtn" class="control-btn leave">
        <span class="icon">📞</span>
        <span class="label">Leave</span>
      </button>
    `;

    document.getElementById('muteAudioBtn')?.addEventListener('click', () => {
      this.onMuteAudio?.();
    });

    document.getElementById('muteVideoBtn')?.addEventListener('click', () => {
      this.onMuteVideo?.();
    });

    document.getElementById('leaveBtn')?.addEventListener('click', () => {
      this.onLeaveCall?.();
    });
  }

  showError(message: string): void {
    // Remove any existing error messages first
    const existingErrors = document.querySelectorAll('.error-message');
    existingErrors.forEach(el => el.remove());
    
    const errorDiv = document.createElement('div');
    errorDiv.className = 'error-message';
    errorDiv.innerHTML = message.replace(/\n/g, '<br>');
    document.body.appendChild(errorDiv);
    
    setTimeout(() => errorDiv.remove(), 8000);
  }

  showNotification(message: string): void {
    const notifDiv = document.createElement('div');
    notifDiv.className = 'notification';
    notifDiv.textContent = message;
    document.body.appendChild(notifDiv);
    
    setTimeout(() => notifDiv.remove(), 3000);
  }
}
