import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { ApiErrorResponse } from '../../common/decorators/api-error-response.decorator';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-request';
import {
  CreateHabitDto,
  CreateHabitLogDto,
  HabitDto,
  HabitLogDto,
  ListHabitLogsQueryDto,
  ListHabitsQueryDto,
  UpdateHabitDto,
} from './dto/habit.dto';
import { HabitsService } from './habits.service';

@ApiTags('Habits')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@ApiErrorResponse(401, 'Missing, invalid or expired token')
@Controller()
export class HabitsController {
  constructor(private readonly habits: HabitsService) {}

  @Get('habits')
  @ApiOperation({ summary: 'List your habits (archived ones only on request)' })
  @ApiOkResponse({ type: HabitDto, isArray: true })
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListHabitsQueryDto,
  ): Promise<HabitDto[]> {
    return this.habits.list(user.id, query);
  }

  @Get('habits/:id')
  @ApiOkResponse({ type: HabitDto })
  @ApiErrorResponse(404, 'Habit not found')
  get(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<HabitDto> {
    return this.habits.get(user.id, id);
  }

  @Post('habits')
  @ApiCreatedResponse({ type: HabitDto })
  @ApiErrorResponse(409, 'A habit with this id already exists')
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateHabitDto,
  ): Promise<HabitDto> {
    return this.habits.create(user.id, dto);
  }

  @Patch('habits/:id')
  @ApiOkResponse({ type: HabitDto })
  @ApiErrorResponse(404, 'Habit not found')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateHabitDto,
  ): Promise<HabitDto> {
    return this.habits.update(user.id, id, dto);
  }

  @Delete('habits/:id')
  @HttpCode(204)
  @ApiNoContentResponse()
  @ApiErrorResponse(404, 'Habit not found')
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.habits.remove(user.id, id);
  }

  @Get('habits/:id/logs')
  @ApiOperation({ summary: 'Check-ins of a habit, newest day first' })
  @ApiOkResponse({ type: HabitLogDto, isArray: true })
  @ApiErrorResponse(404, 'Habit not found')
  listLogs(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: ListHabitLogsQueryDto,
  ): Promise<HabitLogDto[]> {
    return this.habits.listLogs(user.id, id, query);
  }

  @Post('habits/:id/logs')
  @ApiOperation({ summary: 'Check in a habit on a day' })
  @ApiCreatedResponse({ type: HabitLogDto })
  @ApiErrorResponse(404, 'Habit not found')
  addLog(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateHabitLogDto,
  ): Promise<HabitLogDto> {
    return this.habits.addLog(user.id, id, dto);
  }

  @Delete('habit-logs/:logId')
  @HttpCode(204)
  @ApiOperation({ summary: 'Undo a check-in' })
  @ApiNoContentResponse()
  @ApiErrorResponse(404, 'Check-in not found')
  removeLog(
    @CurrentUser() user: AuthenticatedUser,
    @Param('logId', ParseUUIDPipe) logId: string,
  ): Promise<void> {
    return this.habits.removeLog(user.id, logId);
  }
}
