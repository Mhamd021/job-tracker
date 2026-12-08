import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateApplicationInput } from './dto/create-application.input';
import { UpdateApplicationInput } from './dto/update-application.input';
import { UnauthorizedException } from '@nestjs/common';
import { orNotFound } from '../common/not-found';
import { Status } from '../../generated/prisma/enums';

function requireUserId(userId: unknown): string {
  if (typeof userId !== 'string' || userId.length === 0) {
    throw new UnauthorizedException();
  }
  return userId;
}

@Injectable()
export class ApplicationsService {
  constructor(private prisma: PrismaService) {}

 async  findAll(userId: string, status?: string) {
    userId = requireUserId(userId);
    return this.prisma.application.findMany({
      where: {
        userId,
        ...(status && { status: status as Status }),
      },
      orderBy: { updatedAt: 'desc' },
    });
  }

 async  findOne(id: string, userId: string) {
        userId = requireUserId(userId);

    return this.prisma.application.findFirst({
      where: { id, userId },
    });
  }

  async create(userId: string, input: CreateApplicationInput) {
        userId = requireUserId(userId);

    return this.prisma.application.create({
      data: { ...input, userId },
    });
  }

  async update(userId: string, input: UpdateApplicationInput) {
        userId = requireUserId(userId);

    const { id, ...data } = input;
     if (data.status == null) {
    return orNotFound(this.prisma.application.update({ where: { id, userId }, data }));
  }
  const current = await this.prisma.application.findFirst({
    where: { id, userId },
    select: { status: true },
  });
  if (!current) {
     throw new NotFoundException('Application not found');
  }
  if (data.status === current.status) {
    const { status, ...rest } = data;
    return orNotFound(this.prisma.application.update({ where: { id, userId }, data: rest }));
  }
   const newStatus = data.status;
  return this.prisma.$transaction(async (tx) => {
    const { count } = await tx.application.updateMany({
      where: { id, userId, status: current.status },
      data,
    });
    if (count === 0) {
      throw new ConflictException('Application was changed by another request');
    }
    await tx.statusHistory.create({
      data: { applicationId: id, fromStatus: current.status, toStatus: newStatus },
    });
    return tx.application.findFirstOrThrow({ where: { id, userId } });
  });

  }

  async  delete(id: string, userId: string) {
        userId = requireUserId(userId);

   return orNotFound(this.prisma.application.delete({
      where: { id, userId },
    }));
  }
  async stats(userId: string) {
        userId = requireUserId(userId);

    const all = await this.prisma.application.groupBy({
      by: ['status'],
      where: { userId },
      _count: { status: true },
    });

    const total = all.reduce((sum, s) => sum + s._count.status, 0);
    const byStatus = all.map(s => ({
      status: s.status,
      count: s._count.status,
    }));

    return { total, byStatus };
  }
}