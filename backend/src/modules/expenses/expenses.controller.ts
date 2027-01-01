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
  CreateExpenseDto,
  ExpenseDto,
  ExpenseSummaryDto,
  ListExpensesQueryDto,
  UpdateExpenseDto,
} from './dto/expense.dto';
import { ExpensesService } from './expenses.service';

@ApiTags('Expenses')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@ApiErrorResponse(401, 'Missing, invalid or expired token')
@Controller('expenses')
export class ExpensesController {
  constructor(private readonly expenses: ExpensesService) {}

  @Get()
  @ApiOperation({ summary: 'List your expenses, newest first' })
  @ApiOkResponse({ type: ExpenseDto, isArray: true })
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListExpensesQueryDto,
  ): Promise<ExpenseDto[]> {
    return this.expenses.list(user.id, query);
  }

  @Get('summary')
  @ApiOperation({ summary: 'Totals per category for a date range' })
  @ApiOkResponse({ type: ExpenseSummaryDto })
  summary(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListExpensesQueryDto,
  ): Promise<ExpenseSummaryDto> {
    return this.expenses.summary(user.id, query);
  }

  @Get(':id')
  @ApiOkResponse({ type: ExpenseDto })
  @ApiErrorResponse(404, 'Expense not found')
  get(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<ExpenseDto> {
    return this.expenses.get(user.id, id);
  }

  @Post()
  @ApiCreatedResponse({ type: ExpenseDto })
  @ApiErrorResponse(409, 'An expense with this id already exists')
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateExpenseDto,
  ): Promise<ExpenseDto> {
    return this.expenses.create(user.id, dto);
  }

  @Patch(':id')
  @ApiOkResponse({ type: ExpenseDto })
  @ApiErrorResponse(404, 'Expense not found')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateExpenseDto,
  ): Promise<ExpenseDto> {
    return this.expenses.update(user.id, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiNoContentResponse()
  @ApiErrorResponse(404, 'Expense not found')
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.expenses.remove(user.id, id);
  }
}
