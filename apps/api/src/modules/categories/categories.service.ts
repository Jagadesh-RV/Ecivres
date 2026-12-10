import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService {
  private _catCache = new Map<string, any>();

  constructor(private prisma: PrismaService) {}

  invalidateCache() {
    this._catCache.clear();
  }

  async create(createCategoryDto: CreateCategoryDto) {
    const normalizedName = createCategoryDto.name.trim().replace(/\s+/g, ' ');
    const existing = await this.prisma.category.findUnique({
      where: { name: normalizedName },
    });
    if (existing) {
      throw new ConflictException('Category with this name already exists');
    }
    const created = await this.prisma.category.create({
      data: {
        ...createCategoryDto,
        name: normalizedName,
      },
    });
    this.invalidateCache();
    return created;
  }

  /**
   * Finds an existing category (case-insensitive) or creates a new one when a
   * provider enters a custom category via the "Others" flow.
   */
  async findOrCreateByName(rawName: string, description?: string) {
    const normalizedName = rawName.trim().replace(/\s+/g, ' ');
    if (normalizedName.length < 2) {
      throw new BadRequestException(
        'Custom category name must be at least 2 characters.',
      );
    }

    const existing =
      typeof this.prisma.category.findFirst === 'function'
        ? await this.prisma.category.findFirst({
            where: { name: { equals: normalizedName, mode: 'insensitive' } },
          })
        : await this.prisma.category.findUnique({
            where: { name: normalizedName },
          });

    if (existing) {
      return existing;
    }

    try {
      const created = await this.prisma.category.create({
        data: {
          name: normalizedName,
          description:
            description?.trim() || `${normalizedName} services`,
        },
      });
      this.invalidateCache();
      return created;
    } catch (error: any) {
      // Handle concurrent inserts with the same category name safely
      if (error?.code === 'P2002') {
        const duplicate =
          typeof this.prisma.category.findFirst === 'function'
            ? await this.prisma.category.findFirst({
                where: { name: { equals: normalizedName, mode: 'insensitive' } },
              })
            : await this.prisma.category.findUnique({
                where: { name: normalizedName },
              });
        if (duplicate) {
          return duplicate;
        }
      }
      throw error;
    }
  }

  async findAll() {
    const cacheKey = 'categories:all';
    if (this._catCache.has(cacheKey)) {
      return this._catCache.get(cacheKey);
    }

    const categories = await this.prisma.category.findMany({
      include: {
        _count: {
          select: { services: true }
        }
      }
    });

    const sorted = [...categories].sort((a: any, b: any) =>
      String(a.name || '').localeCompare(String(b.name || '')),
    );
    this._catCache.set(cacheKey, sorted);
    return sorted;
  }

  async findOne(id: string) {
    const category = await this.prisma.category.findUnique({
      where: { id },
      include: {
        services: true
      }
    });
    if (!category) {
      throw new NotFoundException(`Category with ID ${id} not found`);
    }
    return category;
  }

  async update(id: string, updateCategoryDto: UpdateCategoryDto) {
    await this.findOne(id);
    if (updateCategoryDto.name) {
      const existing = await this.prisma.category.findUnique({
        where: { name: updateCategoryDto.name }
      });
      if (existing && existing.id !== id) {
        throw new ConflictException('Another category with this name already exists');
      }
    }
    const updated = await this.prisma.category.update({
      where: { id },
      data: updateCategoryDto,
    });
    this.invalidateCache();
    return updated;
  }

  async remove(id: string) {
    await this.findOne(id);
    const removed = await this.prisma.category.delete({
      where: { id },
    });
    this.invalidateCache();
    return removed;
  }
}
