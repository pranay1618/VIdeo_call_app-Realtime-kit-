export interface Participant {
  id: string;
  name: string;
  stream?: MediaStream;
  audioEnabled: boolean;
  videoEnabled: boolean;
}

export interface SessionInfo {
  sessionId: string;
  iceServers: RTCIceServer[];
}

export interface TrackInfo {
  trackId: string;
  sessionDescription: RTCSessionDescriptionInit;
  requiresImmediateRenegotiation?: boolean;
}

export interface EncryptionKey {
  key: CryptoKey;
  iv: Uint8Array;
}

export interface WorkerMessage {
  type: 'encrypt' | 'decrypt' | 'init';
  operation?: 'send' | 'receive';
  key?: ArrayBuffer;
  iv?: Uint8Array;
}

export interface RoomConfig {
  roomId: string;
  userName: string;
}
