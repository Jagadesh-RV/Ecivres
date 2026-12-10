
import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { Pool } from 'pg';
import * as bcrypt from 'bcrypt';

const connectionString = process.env.DATABASE_URL;
const pool = new Pool({ connectionString });
const adapter = new PrismaPg(pool);
const prisma = new PrismaClient({ adapter });

async function main() {
  console.log('Starting seed...');

  // Create Roles
  const adminRole = await prisma.role.upsert({
    where: { name: 'ADMIN' },
    update: {},
    create: { name: 'ADMIN', description: 'Administrator' },
  });

  const customerRole = await prisma.role.upsert({
    where: { name: 'CUSTOMER' },
    update: {},
    create: { name: 'CUSTOMER', description: 'Customer' },
  });

  const providerRole = await prisma.role.upsert({
    where: { name: 'PROVIDER' },
    update: {},
    create: { name: 'PROVIDER', description: 'Service Provider' },
  });

  // Create Permissions
  const manageCategoriesPermission = await prisma.permission.upsert({
    where: { name: 'manage:categories' },
    update: {},
    create: {
      name: 'manage:categories',
      description: 'Manage service categories (create and delete)',
    },
  });

  const manageServicesPermission = await prisma.permission.upsert({
    where: { name: 'manage:services' },
    update: {},
    create: {
      name: 'manage:services',
      description: 'Manage service listings (create, update, delete)',
    },
  });

  const customerDashboardPermission = await prisma.permission.upsert({
    where: { name: 'read:customer-dashboard' },
    update: {},
    create: {
      name: 'read:customer-dashboard',
      description: 'Access customer analytics and dashboard',
    },
  });

  const createBookingPermission = await prisma.permission.upsert({
    where: { name: 'create:customer-booking' },
    update: {},
    create: {
      name: 'create:customer-booking',
      description: 'Create new service bookings',
    },
  });

  const cancelBookingPermission = await prisma.permission.upsert({
    where: { name: 'cancel:customer-booking' },
    update: {},
    create: {
      name: 'cancel:customer-booking',
      description: 'Cancel customer bookings',
    },
  });

  // Link Permissions to Roles
  await prisma.rolePermission.upsert({
    where: {
      roleId_permissionId: {
        roleId: adminRole.id,
        permissionId: manageCategoriesPermission.id,
      },
    },
    update: {},
    create: {
      roleId: adminRole.id,
      permissionId: manageCategoriesPermission.id,
    },
  });

  const providerDashboardPermission = await prisma.permission.upsert({
    where: { name: 'read:provider-dashboard' },
    update: {},
    create: {
      name: 'read:provider-dashboard',
      description: 'Access provider business analytics dashboard',
    },
  });

  const providerEarningsPermission = await prisma.permission.upsert({
    where: { name: 'read:provider-earnings' },
    update: {},
    create: {
      name: 'read:provider-earnings',
      description: 'View provider earnings and payout statements',
    },
  });

  const providerPermissions = [
    manageServicesPermission,
    providerDashboardPermission,
    providerEarningsPermission,
  ];

  for (const perm of providerPermissions) {
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionId: {
          roleId: providerRole.id,
          permissionId: perm.id,
        },
      },
      update: {},
      create: {
        roleId: providerRole.id,
        permissionId: perm.id,
      },
    });
  }

  const customerPermissions = [
    customerDashboardPermission,
    createBookingPermission,
    cancelBookingPermission,
  ];

  for (const perm of customerPermissions) {
    await prisma.rolePermission.upsert({
      where: {
        roleId_permissionId: {
          roleId: customerRole.id,
          permissionId: perm.id,
        },
      },
      update: {},
      create: {
        roleId: customerRole.id,
        permissionId: perm.id,
      },
    });
  }

  // Seed baseline marketplace service categories across all major verticals
  const defaultCategories = [
    {
      name: 'Auto Care & Mobile Mechanic',
      description: 'Car wash, detailing, oil change, battery service, and mobile diagnostics',
    },
    {
      name: 'Beauty, Wellness & Grooming',
      description: 'Salon at home, skincare, haircut, makeup, and spa massage therapy',
    },
    {
      name: 'Business, Legal & Accounting',
      description: 'Bookkeeping, tax filing, consulting, and administrative support',
    },
    {
      name: 'Carpentry & Handyman',
      description: 'Furniture assembly, door and window fixes, shelving, and general home repairs',
    },
    {
      name: 'Electrical & Wiring',
      description: 'Switchboard upgrades, lighting installation, fan mounting, and fault troubleshooting',
    },
    {
      name: 'Fitness, Yoga & Coaching',
      description: 'Personal fitness training, yoga instruction, and nutrition coaching',
    },
    {
      name: 'Gardening & Landscaping',
      description: 'Lawn mowing, hedge trimming, plant care, and outdoor yard design',
    },
    {
      name: 'Home Cleaning & Housekeeping',
      description: 'Deep home cleaning, kitchen and bath sanitization, and move-in/move-out cleaning',
    },
    {
      name: 'HVAC & Appliance Repair',
      description: 'AC servicing, heating maintenance, refrigerator, washer, and microwave repair',
    },
    {
      name: 'IT Support & Tech Repair',
      description: 'Laptop/PC repair, Wi-Fi setup, smart home installation, and troubleshooting',
    },
    {
      name: 'Moving, Delivery & Logistics',
      description: 'Packing, home shifting, furniture transport, and local courier delivery',
    },
    {
      name: 'Painting & Renovation',
      description: 'Interior and exterior wall painting, waterproofing, tiling, and remodeling',
    },
    {
      name: 'Pest Control & Disinfection',
      description: 'Termite, cockroach, and rodent treatment plus residential/office disinfection',
    },
    {
      name: 'Pet Care & Veterinary',
      description: 'Pet grooming, dog walking, pet sitting, and at-home veterinary checkups',
    },
    {
      name: 'Photography, Events & Catering',
      description: 'Event photography, videography, catering, decoration, and event planning',
    },
    {
      name: 'Plumbing & Pipe Repair',
      description: 'Leak detection, pipe fitting, drain unclogging, and bathroom/kitchen fixtures',
    },
    {
      name: 'Tutoring & Education',
      description: 'Academic tutoring, exam preparation, language classes, and skill coaching',
    },
  ];

  for (const category of defaultCategories) {
    await prisma.category.upsert({
      where: { name: category.name },
      update: {},
      create: category,
    });
  }

  // Create an Admin user
  const adminPassword = await bcrypt.hash('admin123', 10);
  const adminUser = await prisma.user.upsert({
    where: { email: 'admin@ecivres.local' },
    update: {},
    create: {
      email: 'admin@ecivres.local',
      password: adminPassword,
      userRoles: {
        create: {
          roleId: adminRole.id,
        },
      },
    },
  });

  console.log('Seed completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
