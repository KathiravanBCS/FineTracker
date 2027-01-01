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
  CreateLoanDto,
  CreateLoanPaymentDto,
  ListLoansQueryDto,
  LoanDto,
  LoanPaymentDto,
  UpdateLoanDto,
} from './dto/loan.dto';
import { LoansService } from './loans.service';

@ApiTags('Loans')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@ApiErrorResponse(401, 'Missing, invalid or expired token')
@Controller()
export class LoansController {
  constructor(private readonly loans: LoansService) {}

  @Get('loans')
  @ApiOperation({ summary: 'List loans you took or gave' })
  @ApiOkResponse({ type: LoanDto, isArray: true })
  list(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: ListLoansQueryDto,
  ): Promise<LoanDto[]> {
    return this.loans.list(user.id, query);
  }

  @Get('loans/:id')
  @ApiOkResponse({ type: LoanDto })
  @ApiErrorResponse(404, 'Loan not found')
  get(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<LoanDto> {
    return this.loans.get(user.id, id);
  }

  @Post('loans')
  @ApiCreatedResponse({ type: LoanDto })
  @ApiErrorResponse(409, 'A loan with this id already exists')
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreateLoanDto,
  ): Promise<LoanDto> {
    return this.loans.create(user.id, dto);
  }

  @Patch('loans/:id')
  @ApiOkResponse({ type: LoanDto })
  @ApiErrorResponse(404, 'Loan not found')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateLoanDto,
  ): Promise<LoanDto> {
    return this.loans.update(user.id, id, dto);
  }

  @Delete('loans/:id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a loan and its payments' })
  @ApiNoContentResponse()
  @ApiErrorResponse(404, 'Loan not found')
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.loans.remove(user.id, id);
  }

  @Get('loans/:id/payments')
  @ApiOperation({ summary: 'EMIs and prepayments of a loan, newest first' })
  @ApiOkResponse({ type: LoanPaymentDto, isArray: true })
  @ApiErrorResponse(404, 'Loan not found')
  listPayments(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<LoanPaymentDto[]> {
    return this.loans.listPayments(user.id, id);
  }

  @Post('loans/:id/payments')
  @ApiOperation({
    summary: 'Record an EMI or prepayment',
    description:
      'For a loan you borrowed, an expense in the "EMI" category is recorded too, unless addExpense is false.',
  })
  @ApiCreatedResponse({ type: LoanPaymentDto })
  @ApiErrorResponse(404, 'Loan not found')
  addPayment(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateLoanPaymentDto,
  ): Promise<LoanPaymentDto> {
    return this.loans.addPayment(user.id, id, dto);
  }

  @Delete('loan-payments/:id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a payment and the expense recorded for it' })
  @ApiNoContentResponse()
  @ApiErrorResponse(404, 'Payment not found')
  removePayment(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.loans.removePayment(user.id, id);
  }
}
