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
  CreatePersonDto,
  CreatePersonEntryDto,
  PersonDto,
  PersonEntryDto,
  PersonWithBalanceDto,
  UpdatePersonDto,
} from './dto/person.dto';
import { PeopleService } from './people.service';

@ApiTags('People')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@ApiErrorResponse(401, 'Missing, invalid or expired token')
@Controller()
export class PeopleController {
  constructor(private readonly people: PeopleService) {}

  @Get('people')
  @ApiOperation({
    summary: 'People you lend to or borrow from, with what each owes',
  })
  @ApiOkResponse({ type: PersonWithBalanceDto, isArray: true })
  list(
    @CurrentUser() user: AuthenticatedUser,
  ): Promise<PersonWithBalanceDto[]> {
    return this.people.list(user.id);
  }

  @Post('people')
  @ApiCreatedResponse({ type: PersonDto })
  @ApiErrorResponse(409, 'A person with this id already exists')
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: CreatePersonDto,
  ): Promise<PersonDto> {
    return this.people.create(user.id, dto);
  }

  @Patch('people/:id')
  @ApiOkResponse({ type: PersonDto })
  @ApiErrorResponse(404, 'Person not found')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdatePersonDto,
  ): Promise<PersonDto> {
    return this.people.update(user.id, id, dto);
  }

  @Delete('people/:id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a person and their history' })
  @ApiNoContentResponse()
  @ApiErrorResponse(404, 'Person not found')
  remove(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.people.remove(user.id, id);
  }

  @Get('people/:id/entries')
  @ApiOperation({ summary: 'Money given to and got from a person' })
  @ApiOkResponse({ type: PersonEntryDto, isArray: true })
  @ApiErrorResponse(404, 'Person not found')
  listEntries(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<PersonEntryDto[]> {
    return this.people.listEntries(user.id, id);
  }

  @Post('people/:id/entries')
  @ApiCreatedResponse({ type: PersonEntryDto })
  @ApiErrorResponse(404, 'Person not found')
  addEntry(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreatePersonEntryDto,
  ): Promise<PersonEntryDto> {
    return this.people.addEntry(user.id, id, dto);
  }

  @Delete('person-entries/:id')
  @HttpCode(204)
  @ApiNoContentResponse()
  @ApiErrorResponse(404, 'Entry not found')
  removeEntry(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    return this.people.removeEntry(user.id, id);
  }
}
