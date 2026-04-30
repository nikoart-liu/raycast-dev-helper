declare module 'sm-crypto' {
  interface Sm2KeyPair {
    privateKey: string;
    publicKey: string;
  }

  export const sm2: {
    generateKeyPairHex(): Sm2KeyPair;
    compressPublicKeyHex(publicKey: string): string;
    comparePublicKeyHex(publicKey1: string, publicKey2: string): boolean;
    doEncrypt(msg: string, publicKey: string, cipherMode?: 0 | 1): string;
    doDecrypt(encryptData: string, privateKey: string, cipherMode?: 0 | 1): string;
    doSignature(msg: string, privateKey: string, options?: Record<string, unknown>): string;
    doVerifySignature(msg: string, signHex: string, publicKey: string, options?: Record<string, unknown>): boolean;
    getPublicKeyFromPrivateKey(privateKey: string): string;
    getPoint(): unknown;
    verifyPublicKey(publicKey: string): boolean;
  };

  export const sm3: (input: string) => string;

  export const sm4: {
    encrypt(msg: string, key: string): string;
    decrypt(encryptData: string, key: string): string;
  };
}
