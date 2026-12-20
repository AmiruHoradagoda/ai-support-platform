import { Test, TestingModule } from '@nestjs/testing';
import { RealtimeGateway } from './realtime.gateway';
import { RealtimeAuthService } from '../auth/realtime-auth.service';
import { RealtimeTicketAccessService } from './realtime-ticket-access.service';

describe('RealtimeGateway', () => {
  let gateway: RealtimeGateway;

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        RealtimeGateway,
        {
          provide: RealtimeAuthService,
          useValue: { authenticate: jest.fn() },
        },
        {
          provide: RealtimeTicketAccessService,
          useValue: { canReadTicket: jest.fn(), roomName: jest.fn() },
        },
      ],
    }).compile();

    gateway = module.get<RealtimeGateway>(RealtimeGateway);
  });

  it('should be defined', () => {
    expect(gateway).toBeDefined();
  });
});
