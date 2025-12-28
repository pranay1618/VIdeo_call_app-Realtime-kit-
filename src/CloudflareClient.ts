import { SessionInfo, TrackInfo } from './types';

export class CloudflareClient {
  private apiUrl = '/api';

  async createSession(): Promise<SessionInfo> {
    const response = await fetch(`${this.apiUrl}/sessions/new`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to create session: ${response.statusText}`);
    }

    const data = await response.json();
    return {
      sessionId: data.sessionId,
      iceServers: [
        { urls: 'stun:stun.cloudflare.com:3478' },
        ...(data.iceServers || []),
      ],
    };
  }

  async addTrack(
    sessionId: string,
    sessionDescription: RTCSessionDescriptionInit,
    tracks: Array<{ location: string; mid?: string }>
  ): Promise<TrackInfo> {
    const response = await fetch(`${this.apiUrl}/sessions/${sessionId}/tracks/new`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sessionDescription,
        tracks,
      }),
    });

    if (!response.ok) {
      throw new Error(`Failed to add track: ${response.statusText}`);
    }

    return await response.json();
  }

  async renegotiate(
    sessionId: string,
    sessionDescription: RTCSessionDescriptionInit
  ): Promise<void> {
    const response = await fetch(`${this.apiUrl}/sessions/${sessionId}/renegotiate`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        sessionDescription,
      }),
    });

    if (!response.ok) {
      throw new Error(`Failed to renegotiate: ${response.statusText}`);
    }
  }

  async closeTrack(sessionId: string, trackIds: string[]): Promise<void> {
    const response = await fetch(`${this.apiUrl}/sessions/${sessionId}/tracks/close`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        tracks: trackIds.map(id => ({ trackName: id })),
      }),
    });

    if (!response.ok) {
      throw new Error(`Failed to close track: ${response.statusText}`);
    }
  }

  async getSessionInfo(sessionId: string): Promise<any> {
    const response = await fetch(`${this.apiUrl}/sessions/${sessionId}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to get session info: ${response.statusText}`);
    }

    return await response.json();
  }
}
