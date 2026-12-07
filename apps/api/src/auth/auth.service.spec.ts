import { Test, TestingModule } from '@nestjs/testing';
import * as argon2 from 'argon2';

import { AuthService } from './auth.service';
import { UsersService } from '../users/users.service';

describe('AuthService', () => {
  let service: AuthService;

  const usersService = {
    createCustomer: jest.fn(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        {
          provide: UsersService,
          useValue: usersService,
        },
      ],
    }).compile();

    service = module.get<AuthService>(AuthService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should hash the password before creating a customer', async () => {
    const dto = {
      email: 'customer@example.com',
      password: 'ExamplePassword123!',
    };

    const customer = {
      id: 'customer-id',
      email: dto.email,
      role: 'CUSTOMER',
    };

    usersService.createCustomer.mockResolvedValue(customer);

    const result = await service.register(dto);

    const [email, hash] = usersService.createCustomer.mock.calls[0] as [
      string,
      string,
    ];

    expect(email).toBe(dto.email);
    expect(hash).not.toBe(dto.password);
    expect(hash).toMatch(/^\$argon2id\$/);

    expect(await argon2.verify(hash, dto.password)).toBe(true);

    expect(result).toEqual(customer);
  });
});
