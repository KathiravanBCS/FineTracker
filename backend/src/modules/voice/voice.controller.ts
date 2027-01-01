import { Body, Controller, HttpCode, Post, UseGuards } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ApiErrorResponse } from '../../common/decorators/api-error-response.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-request';
import { ParseVoiceDto, VoiceResultDto } from './dto/voice.dto';
import { VoiceService } from './voice.service';

@ApiTags('Voice')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@ApiErrorResponse(401, 'Missing, invalid or expired token')
@Controller('voice')
export class VoiceController {
  constructor(private readonly voice: VoiceService) {}

  @Post('parse')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Turn speech (or a typed sentence) into entries to review',
    description:
      'Uses Groq: Whisper for speech to text, then a model with strict JSON output. Nothing is saved: the app shows the items and saves the ones the user keeps.',
  })
  @ApiOkResponse({ type: VoiceResultDto })
  @ApiErrorResponse(429, 'Too many voice requests')
  @ApiErrorResponse(503, 'Voice is not set up or Groq did not answer')
  parse(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ParseVoiceDto,
  ): Promise<VoiceResultDto> {
    return this.voice.parse(user.id, dto);
  }
}
