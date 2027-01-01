import {
  Body,
  Controller,
  Get,
  HttpCode,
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
import { ThrottlerGuard } from '@nestjs/throttler';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import type { AuthenticatedUser } from '../../common/interfaces/authenticated-request';
import { AuthService } from './auth.service';
import { AuthResponseDto, AuthUserDto } from './dto/auth-response.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { GoogleLoginDto } from './dto/google-login.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { RefreshTokenDto } from './dto/refresh-token.dto';

@ApiTags('Auth')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('register')
  @UseGuards(ThrottlerGuard)
  @ApiErrorResponse(429, 'Too many attempts; wait a minute')
  @ApiOperation({
    summary: 'Register an account',
    description:
      'Creates a USER account with an email address, a phone number, or both, plus a password. Returns tokens so the user is signed in immediately. The role cannot be chosen by the client. Answers 403 when ALLOW_REGISTRATION is false.',
  })
  @ApiCreatedResponse({ type: AuthResponseDto })
  @ApiErrorResponse(
    400,
    'Invalid input, or neither an email address nor a phone number was provided',
  )
  @ApiErrorResponse(403, 'New accounts are turned off on this server')
  @ApiErrorResponse(
    409,
    'An account with this email address or phone number already exists',
  )
  register(@Body() dto: RegisterDto): Promise<AuthResponseDto> {
    return this.authService.register(dto);
  }

  @Post('login')
  @UseGuards(ThrottlerGuard)
  @ApiErrorResponse(429, 'Too many attempts; wait a minute')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Sign in with email or phone number',
    description:
      'Signs in with an email address or an international phone number (for example +919876543210) and a password. Returns an access token to send as `Authorization: Bearer <token>` and a refresh token to renew it.',
  })
  @ApiOkResponse({ type: AuthResponseDto })
  @ApiErrorResponse(400, 'Missing or invalid input')
  @ApiErrorResponse(401, 'Invalid email, phone number or password')
  @ApiErrorResponse(403, 'The account has been deactivated')
  login(@Body() dto: LoginDto): Promise<AuthResponseDto> {
    return this.authService.login(dto);
  }

  @Post('refresh')
  @UseGuards(ThrottlerGuard)
  @ApiErrorResponse(429, 'Too many attempts; wait a minute')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Renew the access token',
    description:
      'Send the refreshToken from the last sign-in or refresh. Returns a new access token AND a new refresh token; the old refresh token stops working. Using an old refresh token again signs out every device of the account.',
  })
  @ApiOkResponse({ type: AuthResponseDto })
  @ApiErrorResponse(401, 'The refresh token is unknown, revoked or expired')
  refresh(@Body() dto: RefreshTokenDto): Promise<AuthResponseDto> {
    return this.authService.refresh(dto);
  }

  @Post('logout')
  @HttpCode(204)
  @ApiOperation({
    summary: 'Sign this device out',
    description: 'Revokes the refresh token. Always answers 204.',
  })
  @ApiNoContentResponse()
  logout(@Body() dto: RefreshTokenDto): Promise<void> {
    return this.authService.logout(dto);
  }

  @Post('google')
  @UseGuards(ThrottlerGuard)
  @ApiErrorResponse(429, 'Too many attempts; wait a minute')
  @HttpCode(200)
  @ApiOperation({
    summary: 'Sign in with Google',
    description:
      'Send the Google ID token as `credential`. A new Google user gets a USER account (when registration is on); a Google user whose email already has an account is signed in to that account, which keeps its password and role. Returns the same tokens as a password sign-in.',
  })
  @ApiOkResponse({ type: AuthResponseDto })
  @ApiErrorResponse(400, 'Missing or invalid input')
  @ApiErrorResponse(
    401,
    'Google rejected the token, the Google account has no verified email, or the account was deleted',
  )
  @ApiErrorResponse(403, 'The account has been deactivated')
  @ApiErrorResponse(
    409,
    'The email is linked to a different Google account, or two sign-ins raced',
  )
  @ApiErrorResponse(503, 'Google sign-in is not set up on this server')
  loginWithGoogle(@Body() dto: GoogleLoginDto): Promise<AuthResponseDto> {
    return this.authService.loginWithGoogle(dto);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get the signed-in user',
    description: 'Returns the profile of the user who owns the access token.',
  })
  @ApiOkResponse({ type: AuthUserDto })
  @ApiErrorResponse(
    401,
    'Missing, invalid or expired token, or the account is no longer active',
  )
  me(@CurrentUser() user: AuthenticatedUser): Promise<AuthUserDto> {
    return this.authService.getProfile(user.id);
  }

  @Post('change-password')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Change your password',
    description:
      'Requires the current password. Returns new tokens; every token issued before the change, including the one used for this request, stops working, and other devices are signed out.',
  })
  @ApiOkResponse({ type: AuthResponseDto })
  @ApiErrorResponse(
    400,
    'Invalid input, the current password is incorrect, or the new password is the same as the current one',
  )
  @ApiErrorResponse(401, 'Missing, invalid or expired token')
  changePassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: ChangePasswordDto,
  ): Promise<AuthResponseDto> {
    return this.authService.changePassword(user.id, dto);
  }
}
