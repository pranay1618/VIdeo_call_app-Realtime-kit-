export class MediaDeviceHelper {
  static async checkMediaDevices(): Promise<{
    hasCamera: boolean;
    hasMicrophone: boolean;
    devices: MediaDeviceInfo[];
    error?: string;
  }> {
    try {
      if (!navigator.mediaDevices?.enumerateDevices) {
        return {
          hasCamera: false,
          hasMicrophone: false,
          devices: [],
          error: 'Media devices API not supported in this browser',
        };
      }

      const devices = await navigator.mediaDevices.enumerateDevices();

      return {
        hasCamera: devices.some(d => d.kind === 'videoinput'),
        hasMicrophone: devices.some(d => d.kind === 'audioinput'),
        devices,
      };
    } catch (error: any) {
      return {
        hasCamera: false,
        hasMicrophone: false,
        devices: [],
        error: error.message || 'Failed to enumerate devices',
      };
    }
  }

  static async requestPermissions(): Promise<{
    success: boolean;
    stream?: MediaStream;
    audioOnly?: boolean;
    error?: string;
  }> {
    try {
      // Try video + audio first
      const stream = await navigator.mediaDevices.getUserMedia({
        video: true,
        audio: true,
      });

      return { success: true, stream, audioOnly: false };

    } catch {
      try {
        // Fallback to audio-only
        const stream = await navigator.mediaDevices.getUserMedia({
          audio: true,
          video: false,
        });

        return { success: true, stream, audioOnly: true };

      } catch (error: any) {
        let errorMessage = 'Failed to access media devices. ';

        switch (error.name) {
          case 'NotAllowedError':
          case 'PermissionDeniedError':
            errorMessage += 'Permission denied. Please allow microphone access.';
            break;
          case 'NotReadableError':
            errorMessage += 'Microphone is already in use by another application.';
            break;
          default:
            errorMessage += 'No microphone found on this device.';
        }

        return {
          success: false,
          error: errorMessage,
        };
      }
    }
  }
}
