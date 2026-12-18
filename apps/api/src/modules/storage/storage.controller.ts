import {
  Controller,
  Post,
  Body,
  Get,
  Query,
  Param,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Response } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { SignedUrlService } from './signed-url.service';
import { StorageService } from './storage.service';
import { UploadMediaDto } from './dto/upload-media.dto';

@ApiTags('storage')
@Controller('storage')
export class StorageController {
  constructor(
    private readonly signedUrlService: SignedUrlService,
    private readonly storageService: StorageService,
  ) {}

  @Post('upload')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({ summary: 'Upload compressed photo/document to S3 or local storage' })
  async uploadMedia(@CurrentUser() user: any, @Body() dto: UploadMediaDto) {
    return this.storageService.uploadMediaObject(dto, user.id);
  }

  @Get('files/:category/:filename')
  @ApiOperation({ summary: 'Serve uploaded local fallback media asset' })
  async getLocalMediaFile(
    @Param('category') category: string,
    @Param('filename') filename: string,
    @Res() res: Response,
  ) {
    const filePath = await this.storageService.resolveLocalFilePath(category, filename);
    return res.sendFile(filePath);
  }

  @Post('presigned-upload')
  getUploadUrl(@Body() body: { fileName: string; folder: string }) {
    const key = `${body.folder || 'uploads'}/${Date.now()}_${body.fileName}`;
    return this.signedUrlService.generatePresignedUploadUrl('ecivres-media-assets', key);
  }

  @Get('signed-cdn-url')
  getSignedCdnUrl(@Query('key') key: string) {
    return {
      cdnUrl: this.signedUrlService.generatePresignedDownloadUrl('cdn.ecivres.com', key),
    };
  }
}
