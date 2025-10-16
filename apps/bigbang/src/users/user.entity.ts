import { Column, Entity, ManyToMany, PrimaryGeneratedColumn } from 'typeorm'
import { Exclude } from 'class-transformer'
import { ApiHideProperty } from '@nestjs/swagger'

import { Organization } from '../organizations/organization.entity'
import { CommonEntity } from '../common/common.entity'
import { CreateSavedViewDto } from './dtos/save-view.dto'

export enum Role {
  User = 'user',
  Admin = 'admin',
  Superadmin = 'superadmin',
  NovaUser = 'nova',
}

@Entity()
export class User extends CommonEntity {
  @PrimaryGeneratedColumn()
  id: number

  @Column({ unique: true })
  email: string

  @Column({ nullable: true })
  @Exclude()
  @ApiHideProperty()
  password?: string

  @Column({ nullable: true })
  @Exclude()
  @ApiHideProperty()
  resetPasswordToken?: string

  @Column({ nullable: true, type: 'timestamptz' })
  @Exclude()
  @ApiHideProperty()
  resetPasswordTokenExpiresAt?: Date

  @Column({ nullable: true })
  @Exclude()
  @ApiHideProperty()
  authCode?: string

  @Column({ nullable: true, type: 'timestamptz' })
  @Exclude()
  @ApiHideProperty()
  authCodeExpiresAt?: Date

  @Column({ nullable: true, unique: true })
  @Exclude()
  @ApiHideProperty()
  googleId?: string

  @Column({ default: 5 })
  remainingAttempts: number

  @Column({ nullable: true, type: 'timestamptz' })
  lockoutEndTime?: Date | null

  @Column({ nullable: true })
  firstName?: string

  @Column({ nullable: true })
  lastName?: string

  @Column({ nullable: true })
  displayName?: string

  @Column({ nullable: true })
  phoneNumber?: string

  @Column({ nullable: true })
  availabilityStatus?: string

  @Column({ nullable: true })
  jobTitle?: string

  @Column({ type: 'enum', enum: Role })
  role: Role

  @Column({ nullable: true, type: 'timestamptz' })
  becameInactiveOn: Date | null

  @Column({ default: false })
  isInternal: boolean

  @Column({ type: 'jsonb', nullable: true })
  savedViews?: CreateSavedViewDto[]

  @ManyToMany(() => Organization, (organization) => organization.users)
  organizations: Organization[]
}
