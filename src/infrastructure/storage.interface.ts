export interface StorageService {
  getObject(key: string): Promise<string>;
}
