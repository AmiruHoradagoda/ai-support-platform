import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

describe('AuthController', () => {
  let controller: AuthController;
  const authService = { register: jest.fn() };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [{ provide: AuthService, useValue: authService }],
    }).compile();

    controller = module.get<AuthController>(AuthController);
  });

  it('should be defined', () => {
    expect(controller).toBeDefined();
  });

  it('delegates registration and returns the created customer', async () => {
    const dto = { email: 'customer@example.com', password: 'password123' };
    const customer = { id: 'customer-id', email: dto.email };
    authService.register.mockResolvedValueOnce(customer);

    await expect(controller.register(dto)).resolves.toEqual(customer);
    expect(authService.register).toHaveBeenCalledWith(dto);
  });
});
