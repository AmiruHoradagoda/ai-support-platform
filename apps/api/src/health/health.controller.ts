import { Controller, Get } from '@nestjs/common';
import { HealthService } from './health.service';
import { AllowAnonymous } from '@thallesp/nestjs-better-auth';

@Controller('health')
@AllowAnonymous()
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
