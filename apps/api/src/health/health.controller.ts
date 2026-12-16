import { Controller, Get } from '@nestjs/common';
import { HealthService } from './health.service';
import { Public } from '../auth/decorators/public.decorator';

@Controller('health')
@Public()
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  getHealth() {
    return { status: 'ok', service: 'api' };
  }
  @Get('/ready')
  getHealthReady() {
    return this.healthService.getHealthReady();
  }
}
