import { Body, Controller, Post } from '@nestjs/common';
import { IsString, MinLength } from 'class-validator';

class BodyProbeDto {
  @IsString()
  @MinLength(3)
  message!: string;
}

// Test-only business route: exercises normal parsing and the global auth guard.
@Controller('testing/body')
export class BodyProbeController {
  @Post()
  echo(@Body() body: BodyProbeDto) {
    return { message: body.message };
  }

  @Post('failure')
  fail() {
    throw new Error('synthetic-sensitive-error-payload');
  }
}
