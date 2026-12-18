import { Injectable, BadRequestException, Logger, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { S3Client, PutObjectCommand, GetObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import * as fs from 'fs/promises';
import * as path from 'path';
import { UploadMediaDto } from './dto/upload-media.dto';

export interface PresignedUrlRequest {
  filename: string;
  contentType: string;
  fileSize: number;
  category: 'profile' | 'service' | 'verification' | 'attachment';
}

@Injectable()
export class StorageService {
  private readonly logger = new Logger(StorageService.name);
  private s3Client: S3Client;
  private bucketName: string;
  private hasLiveAwsCredentials: boolean;
  private readonly localUploadsRoot = path.resolve(process.cwd(), 'uploads');

  private readonly ALLOWED_MIME_TYPES = [
    'image/jpeg',
    'image/png',
    'image/webp',
    'application/pdf',
  ];
  private readonly MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB limit

  constructor(private configService: ConfigService) {
    const region = this.configService.get<string>('AWS_REGION') || 'us-east-1';
    const accessKeyId = this.configService.get<string>('AWS_ACCESS_KEY_ID') || 'mock_access_key';
    const secretAccessKey =
      this.configService.get<string>('AWS_SECRET_ACCESS_KEY') || 'mock_secret_key';

    this.hasLiveAwsCredentials =
      Boolean(accessKeyId) &&
      Boolean(secretAccessKey) &&
      !accessKeyId.includes('mock') &&
      !secretAccessKey.includes('mock');

    this.bucketName = this.configService.get<string>('AWS_S3_BUCKET') || 'ecivres-uploads';

    this.s3Client = new S3Client({
      region,
      credentials: {
        accessKeyId,
        secretAccessKey,
      },
    });
  }

  validateFile(contentType: string, fileSize: number) {
    if (!this.ALLOWED_MIME_TYPES.includes(contentType)) {
      throw new BadRequestException(
        `Invalid file type "${contentType}". Allowed types: ${this.ALLOWED_MIME_TYPES.join(', ')}`,
      );
    }

    if (fileSize > this.MAX_FILE_SIZE_BYTES) {
      throw new BadRequestException(
        `File size exceeds maximum limit of ${this.MAX_FILE_SIZE_BYTES / (1024 * 1024)}MB`,
      );
    }

    return true;
  }

  async generatePresignedUploadUrl(req: PresignedUrlRequest, userId: string) {
    this.validateFile(req.contentType, req.fileSize);

    const cleanFilename = req.filename.replace(/[^a-zA-Z0-9.-]/g, '_');
    const timestamp = Date.now();
    const key = `${req.category}/${userId}/${timestamp}-${cleanFilename}`;

    const command = new PutObjectCommand({
      Bucket: this.bucketName,
      Key: key,
      ContentType: req.contentType,
    });

    let uploadUrl: string;
    try {
      uploadUrl = await getSignedUrl(this.s3Client, command, { expiresIn: 900 });
    } catch (err) {
      this.logger.warn(`Failed AWS S3 presigning, returning fallback mock URL for local dev: ${err}`);
      uploadUrl = `https://${this.bucketName}.s3.amazonaws.com/${key}?mock_signature=true`;
    }

    const publicUrl = `https://${this.bucketName}.s3.amazonaws.com/${key}`;

    return {
      uploadUrl,
      publicUrl,
      fileKey: key,
      expiresInSeconds: 900,
    };
  }

  async generatePresignedReadUrl(key: string) {
    const command = new GetObjectCommand({
      Bucket: this.bucketName,
      Key: key,
    });

    try {
      return await getSignedUrl(this.s3Client, command, { expiresIn: 3600 });
    } catch {
      return `https://${this.bucketName}.s3.amazonaws.com/${key}`;
    }
  }

  async uploadMediaObject(dto: UploadMediaDto, userId: string) {
    const base64Body = dto.dataUrl.includes(',')
      ? dto.dataUrl.split(',')[1]
      : dto.dataUrl;
    if (!base64Body) {
      throw new BadRequestException('Invalid media payload');
    }

    const buffer = Buffer.from(base64Body, 'base64');
    if (buffer.length === 0) {
      throw new BadRequestException('Empty media file payload');
    }
    this.validateFile(dto.contentType, buffer.length);

    const safeOriginal = path.basename(dto.filename).replace(/[^a-zA-Z0-9._-]/g, '_');
    const safeFileName = `${userId.slice(0, 8)}-${Date.now()}-${safeOriginal}`;
    const objectKey = `${dto.category}/${safeFileName}`;

    if (this.hasLiveAwsCredentials) {
      try {
        await this.s3Client.send(
          new PutObjectCommand({
            Bucket: this.bucketName,
            Key: objectKey,
            Body: buffer,
            ContentType: dto.contentType,
          }),
        );
        const cdnBase = this.configService.get<string>('CLOUDFRONT_CDN_URL');
        const url = cdnBase
          ? `${cdnBase.replace(/\/$/, '')}/${objectKey}`
          : `https://${this.bucketName}.s3.amazonaws.com/${objectKey}`;
        return { key: objectKey, url, storageMode: 'S3' as const, sizeBytes: buffer.length };
      } catch (err) {
        this.logger.warn(`S3 upload failed, falling back to local disk store: ${err}`);
      }
    }

    const targetDir = path.join(this.localUploadsRoot, dto.category);
    await fs.mkdir(targetDir, { recursive: true });
    const targetPath = path.join(targetDir, safeFileName);
    await fs.writeFile(targetPath, buffer);

    return {
      key: objectKey,
      url: `/api/v1/storage/files/${dto.category}/${safeFileName}`,
      storageMode: 'LOCAL' as const,
      sizeBytes: buffer.length,
    };
  }

  async resolveLocalFilePath(category: string, filename: string): Promise<string> {
    if (!['profile', 'service', 'verification', 'attachment'].includes(category)) {
      throw new BadRequestException('Invalid storage category');
    }
    const cleanName = path.basename(filename).replace(/[^a-zA-Z0-9._-]/g, '_');
    const candidate = path.resolve(this.localUploadsRoot, category, cleanName);
    if (!candidate.startsWith(this.localUploadsRoot)) {
      throw new BadRequestException('Invalid file path');
    }
    try {
      await fs.access(candidate);
      return candidate;
    } catch {
      throw new NotFoundException('Media file not found');
    }
  }
}
