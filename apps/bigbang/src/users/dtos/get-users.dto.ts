import { Expression, processStringArrayArgs, SortItem, trimStringAndValidateNotEmpty } from '@app/helpers'
import { Transform, Type } from 'class-transformer'
import {
  IsOptional,
  IsArray,
  IsNumber,
  Min,
  IsInt,
  ArrayNotEmpty,
  IsBoolean,
  IsEnum,
  ValidateNested,
  IsString,
} from 'class-validator'

export class GetUsersDto {
  @IsArray({ message: 'Organization ids are not provided' })
  @ArrayNotEmpty()
  @IsInt({ each: true })
  @Transform(({ value }) => processStringArrayArgs(value))
  readonly orgIds: number[]

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UsersSortItem)
  readonly sortModel?: UsersSortItem[]

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => UsersExpression)
  readonly expressions: UsersExpression[]

  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  @Min(1)
  readonly limit?: number = Number.MAX_SAFE_INTEGER

  @IsOptional()
  @Transform(({ value }) => parseInt(value))
  @IsNumber()
  @Min(0)
  readonly offset?: number = 0

  @IsOptional()
  @IsBoolean()
  readonly excludeInactive?: boolean

  @IsOptional()
  @IsBoolean()
  readonly shouldShowInternalUsers?: boolean = true

  @IsOptional()
  @IsString()
  @Transform(({ value }) => trimStringAndValidateNotEmpty(value, 'searchText'))
  readonly searchText?: string
}

export enum UserCategoryTypes {
  userId = '"user"."id"',
  userDisplayName = '"user"."displayName"',
  userFirstName = '"user"."firstName"',
  userLastName = '"user"."lastName"',
  userEmail = '"user"."email"',
  userPhoneNumber = '"user"."phoneNumber"',
  jobTitle = '"user"."jobTitle"',
  role = '"user"."role"',
  isInternal = '"user"."isInternal"',
  becameInactiveOn = '"user"."becameInactiveOn"',
  acceptedInviteOn = '"user"."acceptedInviteOn"',
  searchText = '"user"."searchText"',
  organizationTitle = '"organization"."title"',
}

export class UsersSortItem extends SortItem {
  @IsEnum(UserCategoryTypes, { message: 'invalid sort field' })
  field: string
}

export class UsersExpression extends Expression {
  @IsOptional()
  @IsEnum(UserCategoryTypes, { message: 'invalid filter category' })
  category?: string | null | undefined
}
