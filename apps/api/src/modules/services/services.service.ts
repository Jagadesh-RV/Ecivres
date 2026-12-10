import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  Optional,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CategoriesService } from '../categories/categories.service';
import { CreateServiceDto } from './dto/create-service.dto';
import { UpdateServiceDto } from './dto/update-service.dto';
import { ServiceQueryDto } from './dto/service-query.dto';

@Injectable()
export class ServicesService {
  private _cache = new Map<string, any>();

  constructor(
    private prisma: PrismaService,
    @Optional() private categoriesService?: CategoriesService,
  ) {}

  private invalidateCache() {
    this._cache.clear();
  }

  /**
   * Resolves either an existing categoryId or creates/reuses a category when
   * customCategoryName is supplied through the provider "Others" option.
   */
  private async resolveCategoryId(
    categoryId?: string,
    customCategoryName?: string,
    customCategoryDescription?: string,
  ): Promise<string> {
    if (customCategoryName?.trim()) {
      if (this.categoriesService) {
        const category = await this.categoriesService.findOrCreateByName(
          customCategoryName,
          customCategoryDescription,
        );
        return category.id;
      }

      const normalizedName = customCategoryName.trim().replace(/\s+/g, ' ');
      const existing = await this.prisma.category.findUnique({
        where: { name: normalizedName },
      });
      if (existing) {
        return existing.id;
      }
      const created = await this.prisma.category.create({
        data: {
          name: normalizedName,
          description:
            customCategoryDescription?.trim() || `${normalizedName} services`,
        },
      });
      return created.id;
    }

    if (!categoryId) {
      throw new BadRequestException(
        'Either an existing categoryId or customCategoryName must be provided.',
      );
    }

    return categoryId;
  }

  async create(userId: string, createServiceDto: CreateServiceDto) {
    const providerProfile = await this.prisma.providerProfile.findUnique({
      where: { userId }
    });

    if (!providerProfile) {
      throw new ForbiddenException('Only registered providers can create services');
    }

    const {
      categoryId,
      customCategoryName,
      customCategoryDescription,
      ...serviceFields
    } = createServiceDto;

    const resolvedCategoryId = await this.resolveCategoryId(
      categoryId,
      customCategoryName,
      customCategoryDescription,
    );

    const created = await this.prisma.service.create({
      data: {
        ...serviceFields,
        categoryId: resolvedCategoryId,
        providerId: providerProfile.id,
      },
      include: {
        category: {
          select: { id: true, name: true },
        },
      },
    });
    this.invalidateCache();
    return created;
  }

  async findAll(query: ServiceQueryDto = {}) {
    const { categoryId, providerId, minPrice, maxPrice, search, sortBy } = query;
    
    const where: any = {};
    if (categoryId) where.categoryId = categoryId;
    if (providerId) where.providerId = providerId;
    
    if (minPrice || maxPrice) {
      where.price = {};
      if (minPrice) where.price.gte = parseFloat(minPrice);
      if (maxPrice) where.price.lte = parseFloat(maxPrice);
    }

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    let orderBy: any = { createdAt: 'desc' };
    if (sortBy === 'price_asc' || sortBy === 'PRICE_ASC') orderBy = { price: 'asc' };
    if (sortBy === 'price_desc' || sortBy === 'PRICE_DESC') orderBy = { price: 'desc' };

    const limit = Math.min(Number((query as any)?.limit) || 20, 100);
    const page = Math.max(Number((query as any)?.page) || 1, 1);
    const skip = (page - 1) * limit;

    const cacheKey = `services:list:${JSON.stringify(query)}:${page}:${limit}`;
    if (this._cache.has(cacheKey)) {
      return this._cache.get(cacheKey);
    }

    const results = await this.prisma.service.findMany({
      where,
      orderBy,
      take: limit,
      skip,
      select: {
        id: true,
        name: true,
        description: true,
        price: true,
        duration: true,
        categoryId: true,
        providerId: true,
        createdAt: true,
        category: {
          select: { id: true, name: true },
        },
        provider: {
          select: { id: true, businessName: true, phone: true, isVerified: true },
        },
      },
    });

    this._cache.set(cacheKey, results);
    return results;
  }

  async findOne(id: string) {
    const service = await this.prisma.service.findUnique({
      where: { id },
      include: {
        category: true,
        provider: true,
      }
    });
    if (!service) {
      throw new NotFoundException(`Service with ID ${id} not found`);
    }
    return service;
  }

  async update(id: string, userId: string, updateServiceDto: UpdateServiceDto) {
    const service = await this.findOne(id);
    
    if (service.provider.userId !== userId) {
      throw new ForbiddenException('You can only update your own services');
    }

    const {
      categoryId,
      customCategoryName,
      customCategoryDescription,
      ...rest
    } = updateServiceDto;

    const data: Record<string, any> = { ...rest };
    if (customCategoryName?.trim() || categoryId) {
      data.categoryId = await this.resolveCategoryId(
        categoryId,
        customCategoryName,
        customCategoryDescription,
      );
    }

    const updated = await this.prisma.service.update({
      where: { id },
      data,
    });
    this.invalidateCache();
    return updated;
  }

  async remove(id: string, userId: string) {
    const service = await this.findOne(id);
    
    if (service.provider.userId !== userId) {
      throw new ForbiddenException('You can only delete your own services');
    }

    const removed = await this.prisma.service.delete({
      where: { id },
    });
    this.invalidateCache();
    return removed;
  }

  async searchServices(dto: any) {
    const page = dto.page || 1;
    const limit = dto.limit || 10;
    const skip = (page - 1) * limit;

    const where: any = {};
    if (dto.categoryId) where.categoryId = dto.categoryId;
    if (dto.providerId) where.providerId = dto.providerId;

    if (dto.minPrice !== undefined || dto.maxPrice !== undefined) {
      where.price = {};
      if (dto.minPrice !== undefined) where.price.gte = Number(dto.minPrice);
      if (dto.maxPrice !== undefined) where.price.lte = Number(dto.maxPrice);
    }

    if (dto.query) {
      where.OR = [
        { name: { contains: dto.query, mode: 'insensitive' } },
        { description: { contains: dto.query, mode: 'insensitive' } },
      ];
    }

    let orderBy: any = { createdAt: 'desc' };
    if (dto.sortBy === 'price_asc' || dto.sortBy === 'PRICE_ASC') orderBy = { price: 'asc' };
    if (dto.sortBy === 'price_desc' || dto.sortBy === 'PRICE_DESC') orderBy = { price: 'desc' };

    const [items, totalItems] = await Promise.all([
      this.prisma.service.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        include: {
          category: true,
          provider: {
            select: { id: true, businessName: true, phone: true, isVerified: true, user: { select: { email: true } } }
          }
        }
      }),
      this.prisma.service.count({ where }),
    ]);

    return {
      items,
      totalItems,
      page,
      limit,
      totalPages: Math.ceil(totalItems / limit) || 1,
    };
  }
}
