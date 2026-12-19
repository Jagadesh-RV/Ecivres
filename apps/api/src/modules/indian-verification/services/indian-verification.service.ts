import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../../prisma/prisma.service';

@Injectable()
export class IndianVerificationService {
  private readonly logger = new Logger(IndianVerificationService.name);

  constructor(private readonly prisma: PrismaService) {}

  async verifyAadhaar(providerId: string, aadhaarNumber: string) {
    const aadhaarHash = `hash_${aadhaarNumber.slice(-4)}`;
    this.logger.log(`Verifying Aadhaar workflow for provider ${providerId} (Hash: ${aadhaarHash})`);
    return this.prisma.indianVerificationRecord.upsert({
      where: { providerId },
      create: { providerId, aadhaarHash, verificationStatus: 'PENDING' },
      update: { aadhaarHash },
    });
  }

  async verifyPan(providerId: string, panNumber: string) {
    const normalized = panNumber.trim().toUpperCase();
    const isValidPan = /^[A-Z]{5}[0-9]{4}[A-Z]{1}$/.test(normalized);
    this.logger.log(`Verifying PAN format for provider ${providerId}: ${isValidPan}`);
    const status = isValidPan ? 'PAN_VERIFIED' : 'FAILED';
    return this.prisma.indianVerificationRecord.upsert({
      where: { providerId },
      create: { providerId, panNumber: normalized, verificationStatus: status },
      update: { panNumber: normalized, verificationStatus: status },
    });
  }

  async verifyGstin(providerId: string, gstin: string) {
    const normalized = gstin.trim().toUpperCase();
    const isValidGst = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(normalized);
    this.logger.log(`Verifying GSTIN for provider ${providerId}: ${isValidGst}`);
    const status = isValidGst ? 'VERIFIED' : 'FAILED';
    const verifiedAt = isValidGst ? new Date() : null;
    return this.prisma.indianVerificationRecord.upsert({
      where: { providerId },
      create: { providerId, gstin: normalized, verificationStatus: status, verifiedAt },
      update: { gstin: normalized, verificationStatus: status, verifiedAt },
    });
  }

  async verifyBusinessLicense(providerId: string, licenseNumber: string) {
    const normalized = licenseNumber.trim();
    this.logger.log(`Verifying Business License for provider ${providerId}`);
    return this.prisma.indianVerificationRecord.upsert({
      where: { providerId },
      create: { providerId, businessLicenseNo: normalized, verificationStatus: 'PENDING' },
      update: { businessLicenseNo: normalized },
    });
  }

  async getVerificationStatus(providerId: string) {
    const record = await this.prisma.indianVerificationRecord.findUnique({ where: { providerId } });
    if (!record) {
      return {
        providerId,
        status: 'UNVERIFIED',
        verified: false,
        hasAadhaar: false,
        hasPan: false,
        hasGst: false,
        businessLicenseNo: null,
      };
    }
    return {
      providerId,
      status: record.verificationStatus,
      verified: record.verificationStatus === 'VERIFIED' || record.verificationStatus === 'PAN_VERIFIED',
      hasAadhaar: !!record.aadhaarHash,
      hasPan: !!record.panNumber,
      hasGst: !!record.gstin,
      businessLicenseNo: record.businessLicenseNo || null,
    };
  }
}
