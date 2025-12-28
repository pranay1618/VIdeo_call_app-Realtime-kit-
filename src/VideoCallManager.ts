import { CloudflareClient } from './CloudflareClient';
import { EncryptionManager } from './EncryptionManager';
import { UIManager } from './UIManager';
import { Participant, RoomConfig } from './types';

export class VideoCallManager {
  private cloudflareClient: CloudflareClient;
  private encryptionManager: EncryptionManager;
  private uiManager: UIManager;
  private peerConnection: RTCPeerConnection | null = null;
  private localStream: MediaStream | null = null;
  private sessionId: string | null = null;
  private roomConfig: RoomConfig | null = null;
  private participants: Map<string, Participant> = new Map();
  private localTrackIds: string[] = [];
  private remoteStreams: Map<string, MediaStream> = new Map();

  constructor() {
    this.cloudflareClient = new CloudflareClient();
    this.encryptionManager = new EncryptionManager();
    this.uiManager = new UIManager();
  }

  async initialize(config: RoomConfig): Promise<void> {
    this.roomConfig = config;

    try {
      await this.encryptionManager.initialize();

      // ✅ RESPECT AUDIO-ONLY MODE
      const constraints: MediaStreamConstraints = config.audioOnly
        ? { audio: true, video: false }
        : {
            video: {
              width: { ideal: 1280 },
              height: { ideal: 720 },
              frameRate: { ideal: 30 },
            },
            audio: {
              echoCancellation: true,
              noiseSuppression: true,
              autoGainControl: true,
            },
          };

      try {
        this.localStream = await navigator.mediaDevices.getUserMedia(constraints);
      } catch (err) {
        // ✅ FINAL FALLBACK → AUDIO ONLY
        this.localStream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: false,
        });
      }

      // Create Cloudflare session
      const sessionInfo = await this.cloudflareClient.createSession();
      this.sessionId = sessionInfo.sessionId;

      this.peerConnection = new RTCPeerConnection({
        iceServers: sessionInfo.iceServers,
      });

      this.setupPeerConnectionHandlers();
      await this.addLocalTracks();

      this.uiManager.showCallScreen();
      this.uiManager.setRoomName(config.roomId);

      if (this.localStream.getVideoTracks().length > 0) {
        this.uiManager.addLocalVideo(this.localStream, config.userName);
      }

      this.uiManager.setControlCallbacks({
        onMuteAudio: () => this.toggleAudio(),
        onMuteVideo: () => this.toggleVideo(),
        onLeaveCall: () => this.leaveCall(),
      });

      this.participants.set('local', {
        id: 'local',
        name: config.userName,
        stream: this.localStream,
        audioEnabled: true,
        videoEnabled: this.localStream.getVideoTracks().length > 0,
      });

      this.updateParticipantCount();
      this.uiManager.showNotification('Connected to room');
    } catch (error: any) {
      console.error('Failed to initialize call:', error);
      this.uiManager.showError(error.message || 'Failed to initialize call');
      throw error;
    }
  }

  private setupPeerConnectionHandlers(): void {
    if (!this.peerConnection) return;

    this.peerConnection.ontrack = (event) => {
      const stream = event.streams[0];
      const id = stream.id;

      if (!this.remoteStreams.has(id)) {
        this.remoteStreams.set(id, stream);
        const name = `Participant ${this.remoteStreams.size}`;

        this.uiManager.addRemoteVideo(id, stream, name);
        this.participants.set(id, {
          id,
          name,
          stream,
          audioEnabled: true,
          videoEnabled: stream.getVideoTracks().length > 0,
        });

        this.updateParticipantCount();
      }
    };
  }

  private async addLocalTracks(): Promise<void> {
    if (!this.peerConnection || !this.localStream || !this.sessionId) return;

    const tracks = this.localStream.getTracks();

    for (const track of tracks) {
      const sender = this.peerConnection.addTrack(track, this.localStream);
      const transform = this.encryptionManager.createSenderTransform();
      if (transform && 'transform' in sender) {
        (sender as any).transform = transform;
      }
    }

    const offer = await this.peerConnection.createOffer();
    await this.peerConnection.setLocalDescription(offer);

    const response = await this.cloudflareClient.addTrack(
      this.sessionId,
      offer,
      tracks.map(t => ({ location: 'local', mid: t.kind }))
    );

    await this.peerConnection.setRemoteDescription(
      new RTCSessionDescription(response.sessionDescription)
    );
  }

  private toggleAudio(): void {
    const track = this.localStream?.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    this.uiManager.updateLocalAudioStatus(track.enabled);
  }

  private toggleVideo(): void {
    const track = this.localStream?.getVideoTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    this.uiManager.updateLocalVideoStatus(track.enabled);
  }

  private updateParticipantCount(): void {
    this.uiManager.updateParticipantCount(this.participants.size);
  }

  async leaveCall(): Promise<void> {
    this.localStream?.getTracks().forEach(t => t.stop());
    this.peerConnection?.close();
    this.encryptionManager.destroy();
    this.uiManager.showLobby();
  }
}
