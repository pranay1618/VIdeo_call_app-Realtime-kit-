// Encryption Worker for RTCRtpScriptTransform
let cryptoKey: CryptoKey | null = null;
let operation: 'encrypt' | 'decrypt' = 'encrypt';
let frameCounter = 0;

// Handle messages from main thread
self.onmessage = async (event) => {
  const { type, operation: op, key } = event.data;

  if (type === 'init') {
    operation = op;
    if (key) {
      cryptoKey = await crypto.subtle.importKey(
        'raw',
        key,
        { name: 'AES-GCM', length: 256 },
        false,
        [operation]
      );
    }
  }
};

// Handle RTCRtpScriptTransform events
// @ts-ignore - RTCTransformEvent is not in standard types yet
self.onrtctransform = (event: RTCTransformEvent) => {
  const transformer = event.transformer;
  
  if (operation === 'encrypt') {
    transformer.readable
      .pipeThrough(new TransformStream({
        transform: encryptFrame,
      }))
      .pipeTo(transformer.writable);
  } else {
    transformer.readable
      .pipeThrough(new TransformStream({
        transform: decryptFrame,
      }))
      .pipeTo(transformer.writable);
  }
};

async function encryptFrame(
  // @ts-ignore
  encodedFrame: RTCEncodedVideoFrame | RTCEncodedAudioFrame,
  controller: TransformStreamDefaultController
) {
  if (!cryptoKey) {
    controller.enqueue(encodedFrame);
    return;
  }

  try {
    const data = new Uint8Array(encodedFrame.data);
    
    // Generate IV for this frame
    const iv = crypto.getRandomValues(new Uint8Array(12));
    
    // Encrypt the frame data
    const encrypted = await crypto.subtle.encrypt(
      {
        name: 'AES-GCM',
        iv: iv,
        additionalData: new Uint8Array([frameCounter & 0xFF, (frameCounter >> 8) & 0xFF])
      },
      cryptoKey,
      data
    );

    // Create new buffer with IV + encrypted data
    const newData = new Uint8Array(iv.length + encrypted.byteLength);
    newData.set(iv, 0);
    newData.set(new Uint8Array(encrypted), iv.length);

    // Update frame with encrypted data
    encodedFrame.data = newData.buffer;
    frameCounter++;
    
    controller.enqueue(encodedFrame);
  } catch (error) {
    console.error('Encryption error:', error);
    controller.enqueue(encodedFrame);
  }
}

async function decryptFrame(
  // @ts-ignore
  encodedFrame: RTCEncodedVideoFrame | RTCEncodedAudioFrame,
  controller: TransformStreamDefaultController
) {
  if (!cryptoKey) {
    controller.enqueue(encodedFrame);
    return;
  }

  try {
    const data = new Uint8Array(encodedFrame.data);
    
    // Extract IV and encrypted data
    const iv = data.slice(0, 12);
    const encryptedData = data.slice(12);

    // Decrypt the frame data
    const decrypted = await crypto.subtle.decrypt(
      {
        name: 'AES-GCM',
        iv: iv,
        additionalData: new Uint8Array([frameCounter & 0xFF, (frameCounter >> 8) & 0xFF])
      },
      cryptoKey,
      encryptedData
    );

    // Update frame with decrypted data
    encodedFrame.data = decrypted;
    frameCounter++;
    
    controller.enqueue(encodedFrame);
  } catch (error) {
    console.error('Decryption error:', error);
    // Skip frame if decryption fails
  }
}

export {};
