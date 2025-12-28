import express, { Request, Response } from 'express';
import cors from 'cors';
import dotenv from 'dotenv';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

const CLOUDFLARE_APP_ID = process.env.CLOUDFLARE_APP_ID;
const CLOUDFLARE_APP_SECRET = process.env.CLOUDFLARE_APP_SECRET;
const CLOUDFLARE_API_URL = process.env.CLOUDFLARE_API_URL || 'https://rtc.live.cloudflare.com';

if (!CLOUDFLARE_APP_ID || !CLOUDFLARE_APP_SECRET) {
  console.error('ERROR: CLOUDFLARE_APP_ID and CLOUDFLARE_APP_SECRET must be set in .env file');
  process.exit(1);
}

interface NewSessionResponse {
  sessionId: string;
  iceServers: Array<{
    urls: string[];
    username?: string;
    credential?: string;
  }>;
}

interface NewTrackResponse {
  trackId: string;
  sessionDescription: RTCSessionDescriptionInit;
  requiresImmediateRenegotiation?: boolean;
}

interface CloseTrackResponse {
  success: boolean;
}

// Create a new session
app.post('/api/sessions/new', async (req: Request, res: Response) => {
  try {
    const response = await fetch(
      `${CLOUDFLARE_API_URL}/v1/apps/${CLOUDFLARE_APP_ID}/sessions/new`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${CLOUDFLARE_APP_SECRET}`,
          'Content-Type': 'application/json',
        },
      }
    );

    if (!response.ok) {
      const error = await response.text();
      console.error('Cloudflare API Error:', error);
      return res.status(response.status).json({ error: 'Failed to create session' });
    }

    const data: NewSessionResponse = await response.json();
    res.json(data);
  } catch (error) {
    console.error('Error creating session:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Add a new track to a session
app.post('/api/sessions/:sessionId/tracks/new', async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;
    const { sessionDescription, tracks } = req.body;

    const response = await fetch(
      `${CLOUDFLARE_API_URL}/v1/apps/${CLOUDFLARE_APP_ID}/sessions/${sessionId}/tracks/new`,
      {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${CLOUDFLARE_APP_SECRET}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sessionDescription,
          tracks,
        }),
      }
    );

    if (!response.ok) {
      const error = await response.text();
      console.error('Cloudflare API Error:', error);
      return res.status(response.status).json({ error: 'Failed to add track' });
    }

    const data: NewTrackResponse = await response.json();
    res.json(data);
  } catch (error) {
    console.error('Error adding track:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Renegotiate a session
app.put('/api/sessions/:sessionId/renegotiate', async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;
    const { sessionDescription } = req.body;

    const response = await fetch(
      `${CLOUDFLARE_API_URL}/v1/apps/${CLOUDFLARE_APP_ID}/sessions/${sessionId}/renegotiate`,
      {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${CLOUDFLARE_APP_SECRET}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          sessionDescription,
        }),
      }
    );

    if (!response.ok) {
      const error = await response.text();
      console.error('Cloudflare API Error:', error);
      return res.status(response.status).json({ error: 'Failed to renegotiate' });
    }

    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error('Error renegotiating session:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Close a track
app.put('/api/sessions/:sessionId/tracks/close', async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;
    const { tracks } = req.body;

    const response = await fetch(
      `${CLOUDFLARE_API_URL}/v1/apps/${CLOUDFLARE_APP_ID}/sessions/${sessionId}/tracks/close`,
      {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${CLOUDFLARE_APP_SECRET}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          tracks,
        }),
      }
    );

    if (!response.ok) {
      const error = await response.text();
      console.error('Cloudflare API Error:', error);
      return res.status(response.status).json({ error: 'Failed to close track' });
    }

    const data: CloseTrackResponse = await response.json();
    res.json(data);
  } catch (error) {
    console.error('Error closing track:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Get session information
app.get('/api/sessions/:sessionId', async (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;

    const response = await fetch(
      `${CLOUDFLARE_API_URL}/v1/apps/${CLOUDFLARE_APP_ID}/sessions/${sessionId}`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${CLOUDFLARE_APP_SECRET}`,
        },
      }
    );

    if (!response.ok) {
      const error = await response.text();
      console.error('Cloudflare API Error:', error);
      return res.status(response.status).json({ error: 'Failed to get session info' });
    }

    const data = await response.json();
    res.json(data);
  } catch (error) {
    console.error('Error getting session info:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
  console.log(`📡 Cloudflare App ID: ${CLOUDFLARE_APP_ID}`);
});
