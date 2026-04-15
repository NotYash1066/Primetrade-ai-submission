import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma, Role, User } from '@prisma/client';
import { PrismaService } from '../../prisma/prisma.service';
import type { AuthUser } from '../../common/types/auth-user.interface';
import { UserResponseDto } from './dto/user-response.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(data: Prisma.UserCreateInput): Promise<User> {
    return this.prisma.user.create({ data });
  }

  async findByEmail(email: string): Promise<User | null> {
    return this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });
  }

  async findById(id: string): Promise<User | null> {
    return this.prisma.user.findUnique({ where: { id } });
  }

  async findByIdOrThrow(id: string): Promise<User> {
    const user = await this.findById(id);

    if (!user) {
      throw new NotFoundException({
        error: 'NOT_FOUND',
        message: 'Resource not found',
      });
    }

    return user;
  }

  async findAllForAdmin(): Promise<UserResponseDto[]> {
    const users = await this.prisma.user.findMany({
      orderBy: { createdAt: 'asc' },
    });

    return users.map((user) => this.toSafeUser(user));
  }

  toSafeUser(
    user: Pick<User, 'id' | 'email' | 'role' | 'createdAt'>,
  ): UserResponseDto {
    return {
      id: user.id,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    };
  }

  toAuthUser(user: Pick<User, 'id' | 'email' | 'role'>): AuthUser {
    return {
      id: user.id,
      email: user.email,
      role: user.role,
    };
  }

  isAdmin(user: Pick<User, 'role'> | AuthUser): boolean {
    return user.role === Role.ADMIN;
  }
}
