import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role, TaskStatus } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthUser } from '../../common/types/auth-user.interface';
import { CreateTaskDto } from './dto/create-task.dto';
import { TaskResponseDto } from './dto/task-response.dto';
import { UpdateTaskDto } from './dto/update-task.dto';

@Injectable()
export class TasksService {
  constructor(private readonly prisma: PrismaService) {}

  async create(user: AuthUser, dto: CreateTaskDto): Promise<TaskResponseDto> {
    const task = await this.prisma.task.create({
      data: {
        title: dto.title,
        description: dto.description,
        status: dto.status ?? TaskStatus.TODO,
        ownerId: user.id,
      },
    });

    return task;
  }

  async findAll(user: AuthUser): Promise<TaskResponseDto[]> {
    if (user.role === Role.ADMIN) {
      return this.prisma.task.findMany({ orderBy: { createdAt: 'desc' } });
    }

    return this.prisma.task.findMany({
      where: { ownerId: user.id },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(user: AuthUser, id: string): Promise<TaskResponseDto> {
    const task = await this.findAccessibleTask(user, id);
    return task;
  }

  async update(
    user: AuthUser,
    id: string,
    dto: UpdateTaskDto,
  ): Promise<TaskResponseDto> {
    await this.findAccessibleTask(user, id);

    return this.prisma.task.update({
      where: { id },
      data: {
        title: dto.title,
        description: dto.description,
        status: dto.status,
      },
    });
  }

  async remove(user: AuthUser, id: string): Promise<void> {
    await this.findAccessibleTask(user, id);
    await this.prisma.task.delete({ where: { id } });
  }

  private async findAccessibleTask(user: AuthUser, id: string) {
    const task = await this.prisma.task.findUnique({ where: { id } });

    if (!task) {
      throw new NotFoundException({
        error: 'NOT_FOUND',
        message: 'Resource not found',
      });
    }

    if (user.role !== Role.ADMIN && task.ownerId !== user.id) {
      throw new ForbiddenException({
        error: 'FORBIDDEN',
        message: 'You do not have permission to perform this action',
      });
    }

    return task;
  }
}
