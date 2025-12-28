/// <reference types="vite/client" />

interface RTCRtpSender {
  transform?: RTCRtpScriptTransform;
}

interface RTCRtpReceiver {
  transform?: RTCRtpScriptTransform;
}

declare class RTCRtpScriptTransform {
  constructor(worker: Worker, options?: any);
}

interface RTCEncodedVideoFrame {
  data: ArrayBuffer;
  timestamp: number;
  type: 'key' | 'delta';
}

interface RTCEncodedAudioFrame {
  data: ArrayBuffer;
  timestamp: number;
}

interface RTCTransformEvent extends Event {
  transformer: {
    readable: ReadableStream;
    writable: WritableStream;
    options?: any;
  };
}

interface DedicatedWorkerGlobalScope {
  onrtctransform: ((this: DedicatedWorkerGlobalScope, ev: RTCTransformEvent) => any) | null;
}
