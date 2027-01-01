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
import { SyncRequestDto, SyncResponseDto } from './dto/sync.dto';
import { SyncService } from './sync.service';

@ApiTags('Sync')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('sync')
export class SyncController {
  constructor(private readonly syncService: SyncService) {}

  @Post()
  @HttpCode(200)
  @ApiOperation({
    summary: 'Sync the offline copy of a device',
    description:
      'Push what changed on the device and pull what changed on the server since `lastPulledAt`, in one call. When a record was changed on two devices, the change with the later `modifiedAt` wins. Save the returned `serverTime` and send it as `lastPulledAt` next time. At most 500 records per table per call.',
  })
  @ApiOkResponse({ type: SyncResponseDto })
  @ApiErrorResponse(400, 'Invalid records')
  @ApiErrorResponse(401, 'Missing, invalid or expired token')
  sync(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: SyncRequestDto,
  ): Promise<SyncResponseDto> {
    return this.syncService.sync(user.id, dto);
  }
}
