export class EncryptionManager {
  private encryptionKey: CryptoKey | null = null;
  private encryptWorker: Worker | null = null;
  private decryptWorker: Worker | null = null;

  async initialize(): Promise<void> {
    // Generate encryption key for this session
    this.encryptionKey = await this.generateKey();
    
    // Create workers for encryption/decryption
    this.encryptWorker = new Worker(
      new URL('./workers/encryptionWorker.ts', import.meta.url),
      { type: 'module' }
    );
    
    this.decryptWorker = new Worker(
      new URL('./workers/encryptionWorker.ts', import.meta.url),
      { type: 'module' }
    );

    // Initialize workers with the encryption key
    const keyData = await crypto.subtle.exportKey('raw', this.encryptionKey);
    
    this.encryptWorker.postMessage({
      type: 'init',
      operation: 'encrypt',
      key: keyData,
    });

    this.decryptWorker.postMessage({
      type: 'init',
      operation: 'decrypt',
      key: keyData,
    });
  }

  private async generateKey(): Promise<CryptoKey> {
    return await crypto.subtle.generateKey(
      {
        name: 'AES-GCM',
        length: 256,
      },
      true,
      ['encrypt', 'decrypt']
    );
  }

  createSenderTransform(): RTCRtpScriptTransform | null {
    if (!this.encryptWorker) return null;
    return new RTCRtpScriptTransform(this.encryptWorker, { operation: 'encrypt' });
  }

  createReceiverTransform(): RTCRtpScriptTransform | null {
    if (!this.decryptWorker) return null;
    return new RTCRtpScriptTransform(this.decryptWorker, { operation: 'decrypt' });
  }

  async getKeyForSharing(): Promise<ArrayBuffer | null> {
    if (!this.encryptionKey) return null;
    return await crypto.subtle.exportKey('raw', this.encryptionKey);
  }

  async importSharedKey(keyData: ArrayBuffer): Promise<void> {
    this.encryptionKey = await crypto.subtle.importKey(
      'raw',
      keyData,
      { name: 'AES-GCM', length: 256 },
      true,
      ['encrypt', 'decrypt']
    );

    // Reinitialize workers with new key
    if (this.encryptWorker) {
      this.encryptWorker.postMessage({
        type: 'init',
        operation: 'encrypt',
        key: keyData,
      });
    }

    if (this.decryptWorker) {
      this.decryptWorker.postMessage({
        type: 'init',
        operation: 'decrypt',
        key: keyData,
      });
    }
  }

  destroy(): void {
    this.encryptWorker?.terminate();
    this.decryptWorker?.terminate();
    this.encryptWorker = null;
    this.decryptWorker = null;
    this.encryptionKey = null;
  }
}
