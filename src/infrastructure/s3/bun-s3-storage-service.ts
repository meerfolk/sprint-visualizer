import { S3Client } from "bun";

import { S3Config } from "../../config";

import { StorageService } from "../storage.interface";

export class BunS3StorageService implements StorageService {
  private config: S3Config;
  private s3Client: S3Client;

  constructor(config: S3Config) {
    this.config = config;
    this.s3Client = this.createS3Client();
  }

  private createS3Client(): S3Client {
    return new S3Client({
      endpoint: this.config.endpoint,
      region: this.config.region,
      bucket: this.config.bucket,
      accessKeyId: this.config.accessKeyId,
      secretAccessKey: this.config.secretAccessKey,
    });
  }

  async getObject(objectKey: string): Promise<string> {
    try {
      const file = this.s3Client.file(objectKey);

      const text = await file.text();

      return text;
    } catch (error) {
      throw new Error(`Failed to get object ${objectKey} from S3: ${error instanceof Error ? error.message : String(error)}`);
    }
  }
}
