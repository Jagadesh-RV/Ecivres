import { Test, TestingModule } from '@nestjs/testing';
import * as fs from 'fs/promises';
import { StorageService } from './storage.service';
import { ConfigService } from '@nestjs/config';
import { BadRequestException } from '@nestjs/common';

describe('StorageService', () => {
  let service: StorageService;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        StorageService,
        {
          provide: ConfigService,
          useValue: {
            get: jest.fn().mockImplementation((key: string) => {
              if (key === 'AWS_REGION') return 'us-east-1';
              if (key === 'AWS_S3_BUCKET') return 'test-bucket';
              return 'mock-val';
            }),
          },
        },
      ],
    }).compile();

    service = module.get<StorageService>(StorageService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('validateFile', () => {
    it('should pass validation for allowed mime type and size', () => {
      expect(service.validateFile('image/png', 1024 * 1024)).toBe(true);
    });

    it('should throw BadRequestException for disallowed mime type', () => {
      expect(() => service.validateFile('application/exe', 1024)).toThrow(BadRequestException);
    });

    it('should throw BadRequestException if file exceeds size limit', () => {
      expect(() => service.validateFile('image/jpeg', 15 * 1024 * 1024)).toThrow(BadRequestException);
    });
  });

  describe('generatePresignedUploadUrl', () => {
    it('should return presigned upload payload', async () => {
      const result = await service.generatePresignedUploadUrl(
        {
          filename: 'avatar.png',
          contentType: 'image/png',
          fileSize: 50000,
          category: 'profile',
        },
        'user-1',
      );

      expect(result).toHaveProperty('uploadUrl');
      expect(result).toHaveProperty('publicUrl');
      expect(result.fileKey).toContain('profile/user-1/');
    });
  });

  describe('uploadMediaObject', () => {
    it('should upload validated image to local storage fallback when mock credentials active', async () => {
      const tinyPngBase64 =
        'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';
      const uploaded = await service.uploadMediaObject(
        {
          filename: 'proof.png',
          contentType: 'image/png',
          category: 'attachment',
          dataUrl: tinyPngBase64,
        },
        'user-test-1',
      );

      expect(uploaded.storageMode).toBe('LOCAL');
      expect(uploaded.url).toContain('/api/v1/storage/files/attachment/');

      const resolved = await service.resolveLocalFilePath(
        'attachment',
        uploaded.key.split('/')[1],
      );
      expect(resolved).toContain('proof.png');
      await fs.unlink(resolved).catch(() => undefined);
    });
  });
});
