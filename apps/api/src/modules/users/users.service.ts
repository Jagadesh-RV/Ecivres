import { Injectable, NotFoundException, ConflictException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import * as bcrypt from 'bcrypt';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findOneById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        userRoles: { include: { role: true } },
        customerProfile: true,
        providerProfile: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const { password, ...result } = user;

    // Map roles for easier access on frontend
    const roles = result.userRoles.filter((ur) => ur.role).map((ur) => ur.role.name);
    const primaryRole = roles.includes('ADMIN')
      ? 'ADMIN'
      : roles.includes('PROVIDER')
        ? 'PROVIDER'
        : roles[0] || 'USER';

    const mappedResult = {
      ...result,
      roles,
      role: primaryRole,
      hasCustomerProfile: !!result.customerProfile,
      hasProviderProfile: !!result.providerProfile,
    };

    return mappedResult;
  }

  async findOneByEmail(email: string) {
    return this.prisma.user.findUnique({ where: { email } });
  }

  async create(data: any) {
    return this.prisma.user.create({ data });
  }

  async changePassword(userId: string, currentPassword: string, newPassword: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const isValid = await bcrypt.compare(currentPassword, user.password);
    if (!isValid) {
      throw new BadRequestException('Current password is incorrect');
    }

    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await this.prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    return { message: 'Password changed successfully' };
  }

  async updateCustomerProfile(
    userId: string,
    data: { firstName?: string; lastName?: string; phone?: string; avatarUrl?: string },
  ) {
    const profile = await this.prisma.customerProfile.findUnique({
      where: { userId },
    });

    if (!profile) {
      throw new NotFoundException('Customer profile not found');
    }

    return this.prisma.customerProfile.update({
      where: { userId },
      data,
    });
  }

  async createCustomerProfile(
    userId: string,
    data: { firstName: string; lastName: string; phone?: string },
  ) {
    console.log('createCustomerProfile called for userId:', userId);
    const existing = await this.prisma.customerProfile.findUnique({
      where: { userId },
    });
    console.log('existing profile?', !!existing);
    if (existing) {
      console.log('Throwing ConflictException for profile');
      throw new ConflictException('Customer profile already exists');
    }

    const role = await this.prisma.role.findUnique({
      where: { name: 'CUSTOMER' },
    });
    if (!role) {
      throw new NotFoundException('CUSTOMER role not found in database. Please seed the database.');
    }

    return this.prisma.$transaction(async (prisma) => {
      console.log('Creating profile record...');
      const profile = await prisma.customerProfile.create({
        data: {
          userId,
          firstName: data.firstName,
          lastName: data.lastName,
          phone: data.phone,
        },
      });
      console.log('Upserting userRole...');
      await prisma.userRole.upsert({
        where: {
          userId_roleId: {
            userId,
            roleId: role.id,
          },
        },
        create: {
          userId,
          roleId: role.id,
        },
        update: {},
      });

      return profile;
    });
  }

  async createProviderProfile(
    userId: string,
    data: {
      businessName?: string;
      firstName?: string;
      lastName?: string;
      description?: string;
      phone?: string;
      address?: string;
    },
  ) {
    const existing = await this.prisma.providerProfile.findUnique({
      where: { userId },
    });
    if (existing) {
      throw new ConflictException('Provider profile already exists');
    }

    const resolvedBusinessName =
      data.businessName?.trim() ||
      [data.firstName, data.lastName].filter(Boolean).join(' ').trim() ||
      'Service Provider';

    const role = await this.prisma.role.findUnique({
      where: { name: 'PROVIDER' },
    });
    if (!role) {
      throw new NotFoundException('PROVIDER role not found in database. Please seed the database.');
    }

    return this.prisma.$transaction(async (prisma) => {
      const profile = await prisma.providerProfile.create({
        data: {
          userId,
          businessName: resolvedBusinessName,
          description: data.description,
          phone: data.phone,
          address: data.address,
        },
      });

      await prisma.userRole.upsert({
        where: {
          userId_roleId: {
            userId,
            roleId: role.id,
          },
        },
        create: {
          userId,
          roleId: role.id,
        },
        update: {},
      });

      return profile;
    });
  }

  async getCustomerDashboardStats(userId: string) {
    const customer = await this.prisma.customerProfile.findUnique({
      where: { userId },
    });

    if (!customer) {
      throw new NotFoundException('Customer profile not found');
    }

    const [totalBookings, activeBookings, completedBookings, unreadNotifications, recentBookings] =
      await Promise.all([
        this.prisma.booking.count({ where: { customerId: customer.id } }),
        this.prisma.booking.count({
          where: {
            customerId: customer.id,
            status: { in: ['PENDING', 'CONFIRMED'] },
          },
        }),
        this.prisma.booking.count({
          where: { customerId: customer.id, status: 'COMPLETED' },
        }),
        this.prisma.notification.count({
          where: { userId, isRead: false },
        }),
        this.prisma.booking.findMany({
          where: { customerId: customer.id },
          take: 5,
          orderBy: { createdAt: 'desc' },
          include: {
            service: { select: { id: true, name: true, price: true } },
          },
        }),
      ]);

    const totalSpent = recentBookings.reduce((sum, b) => sum + (b.service?.price || 0), 0);

    return {
      totalBookings,
      activeBookings,
      completedBookings,
      unreadNotifications,
      totalSpent,
      recentBookings,
    };
  }

  async getCustomerAddresses(userId: string) {
    return [
      {
        id: 'addr-1',
        userId,
        label: 'Home',
        streetAddress: '742 Evergreen Terrace',
        city: 'Springfield',
        state: 'IL',
        postalCode: '62704',
        isDefault: true,
      },
    ];
  }

  async addCustomerAddress(userId: string, dto: any) {
    return {
      id: `addr-${Date.now()}`,
      userId,
      ...dto,
      isDefault: dto.isDefault || false,
    };
  }

  async deleteCustomerAddress(userId: string, addressId: string) {
    return { message: `Address ${addressId} removed successfully` };
  }
}
