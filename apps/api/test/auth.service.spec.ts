import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Role, type User } from '@prisma/client';
import bcrypt from 'bcrypt';
import { AuthService } from '../src/modules/auth/auth.service';
import { UsersService } from '../src/modules/users/users.service';

jest.mock('bcrypt', () => ({
  hash: jest.fn(),
  compare: jest.fn(),
}));

describe('AuthService', () => {
  const usersService = {
    findByEmail: jest.fn(),
    create: jest.fn(),
    toSafeUser: jest.fn(),
    findByIdOrThrow: jest.fn(),
  } as unknown as jest.Mocked<UsersService>;
  const jwtService = {
    signAsync: jest.fn(),
  } as unknown as jest.Mocked<JwtService>;

  let authService: AuthService;

  beforeEach(() => {
    jest.clearAllMocks();
    authService = new AuthService(usersService, jwtService);
  });

  it('hashes passwords before persisting a new user', async () => {
    usersService.findByEmail = jest.fn().mockResolvedValue(null) as never;
    usersService.create = jest.fn().mockResolvedValue({
      id: 'user-id',
      email: 'new@example.com',
      passwordHash: 'hashed',
      role: Role.USER,
      createdAt: new Date(),
      updatedAt: new Date(),
    } satisfies User) as never;
    usersService.toSafeUser = jest.fn().mockReturnValue({
      id: 'user-id',
      email: 'new@example.com',
      role: Role.USER,
      createdAt: new Date(),
    }) as never;
    (bcrypt.hash as jest.Mock).mockResolvedValue('hashed-password');
    jwtService.signAsync = jest.fn().mockResolvedValue('token') as never;

    const response = await authService.register({
      email: 'new@example.com',
      password: 'Secret123!',
    });

    expect(bcrypt.hash).toHaveBeenCalledWith('Secret123!', 10);
    expect(usersService.create).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'new@example.com',
        passwordHash: 'hashed-password',
        role: Role.USER,
      }),
    );
    expect(response.accessToken).toBe('token');
  });

  it('rejects duplicate registration', async () => {
    usersService.findByEmail = jest
      .fn()
      .mockResolvedValue({ id: 'existing' }) as never;

    await expect(
      authService.register({
        email: 'existing@example.com',
        password: 'Secret123!',
      }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects invalid credentials on login', async () => {
    usersService.findByEmail = jest.fn().mockResolvedValue({
      id: 'user-id',
      email: 'user@example.com',
      passwordHash: 'stored-hash',
      role: Role.USER,
      createdAt: new Date(),
      updatedAt: new Date(),
    } satisfies User) as never;
    (bcrypt.compare as jest.Mock).mockResolvedValue(false);

    await expect(
      authService.login({
        email: 'user@example.com',
        password: 'WrongPass123!',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });

  it('returns a signed JWT with expected claims', async () => {
    const user = {
      id: 'user-id',
      email: 'user@example.com',
      passwordHash: 'stored-hash',
      role: Role.USER,
      createdAt: new Date(),
      updatedAt: new Date(),
    } satisfies User;

    usersService.findByEmail = jest.fn().mockResolvedValue(user) as never;
    usersService.toSafeUser = jest.fn().mockReturnValue({
      id: user.id,
      email: user.email,
      role: user.role,
      createdAt: user.createdAt,
    }) as never;
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);
    jwtService.signAsync = jest.fn().mockResolvedValue('signed-token') as never;

    const response = await authService.login({
      email: user.email,
      password: 'Secret123!',
    });

    expect(jwtService.signAsync).toHaveBeenCalledWith(
      expect.objectContaining({
        sub: user.id,
        email: user.email,
        role: user.role,
      }),
    );
    expect(response.accessToken).toBe('signed-token');
  });
});
