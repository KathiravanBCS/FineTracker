import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsBase64,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { IsDateOnly } from '../../../common/decorators/is-date-only.decorator';
import { trim } from '../../../common/utils/transforms';

export const voiceItemTypes = [
  'expense',
  'income',
  'task',
  'work_log',
  'check_in',
  'check_out',
] as const;
export type VoiceItemType = (typeof voiceItemTypes)[number];

export const voiceLanguages = ['auto', 'en', 'ta'] as const;

/** About 60 seconds of speech in a compressed format, as base64. */
const maxAudioBase64 = 4 * 1024 * 1024;

export class ParseVoiceDto {
  @ApiPropertyOptional({
    description:
      'The recording, base64 encoded (m4a, mp3, webm, ogg or wav, up to about 60 seconds). Send this or `text`.',
  })
  @ValidateIf((o: ParseVoiceDto) => o.text === undefined)
  @IsBase64()
  @MaxLength(maxAudioBase64)
  audioBase64?: string;

  @ApiPropertyOptional({ example: 'audio/m4a' })
  @IsOptional()
  @IsString()
  @Matches(/^audio\/[a-z0-9.+-]+(;.*)?$/i)
  @MaxLength(100)
  mimeType?: string;

  @ApiPropertyOptional({
    description: 'A typed sentence instead of a recording',
    example:
      'Spent 250 on lunch and remind me to call the electrician tomorrow at 10',
  })
  @ValidateIf((o: ParseVoiceDto) => o.audioBase64 === undefined)
  @Transform(trim)
  @IsString()
  @MaxLength(1000)
  text?: string;

  @ApiProperty({ description: "The device's today", example: '2027-01-01' })
  @IsDateOnly()
  today!: string;

  @ApiPropertyOptional({ example: 'Asia/Kolkata' })
  @IsOptional()
  @IsString()
  @MaxLength(60)
  timeZone?: string;

  @ApiPropertyOptional({ enum: ['PERSONAL', 'OFFICE'], default: 'PERSONAL' })
  @IsOptional()
  @IsIn(['PERSONAL', 'OFFICE'])
  mode?: 'PERSONAL' | 'OFFICE';

  @ApiPropertyOptional({ enum: voiceLanguages, default: 'auto' })
  @IsOptional()
  @IsIn(voiceLanguages)
  language?: (typeof voiceLanguages)[number];

  @ApiPropertyOptional({ type: String, isArray: true })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(40)
  @IsString({ each: true })
  @MaxLength(50, { each: true })
  expenseCategories?: string[];

  @ApiPropertyOptional({ type: String, isArray: true })
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(40)
  @IsString({ each: true })
  @MaxLength(50, { each: true })
  incomeCategories?: string[];
}

export class VoiceItemDto {
  @ApiProperty({ enum: voiceItemTypes })
  type!: VoiceItemType;

  @ApiProperty({ example: 'Lunch', description: 'Short title or note' })
  title!: string;

  @ApiProperty({ type: String, nullable: true, example: '250.00' })
  amount!: string | null;

  @ApiProperty({ type: String, nullable: true, example: 'Food' })
  category!: string | null;

  @ApiProperty({ type: String, nullable: true, example: '2027-01-02' })
  date!: string | null;

  @ApiProperty({ type: String, nullable: true, example: '10:00' })
  time!: string | null;

  @ApiProperty({ enum: ['LOW', 'MEDIUM', 'HIGH'], nullable: true })
  priority!: 'LOW' | 'MEDIUM' | 'HIGH' | null;

  @ApiProperty({ enum: ['PERSONAL', 'OFFICE'] })
  workspace!: 'PERSONAL' | 'OFFICE';

  @ApiProperty({
    enum: ['CASH', 'UPI', 'CARD', 'BANK', 'OTHER'],
    nullable: true,
  })
  paymentMethod!: string | null;
}

export class VoiceResultDto {
  @ApiProperty({ example: 'Spent 250 rupees on lunch' })
  transcript!: string;

  @ApiProperty({ type: VoiceItemDto, isArray: true })
  items!: VoiceItemDto[];
}
