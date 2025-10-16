import { Column, Entity, ManyToOne, PrimaryGeneratedColumn, JoinColumn, Index } from 'typeorm'

import { CommonEntity } from '../common/common.entity'
import { Occasion } from '../occasions/occasion.entity'
import { User } from '../users/user.entity'

export enum AttendeeStatus {
  INVITED = 'invited',
  CONFIRMED = 'confirmed',
  DECLINED = 'declined',
  TENTATIVE = 'tentative',
  ATTENDED = 'attended',
  NO_SHOW = 'no_show',
}

@Entity('occasion_attendee')
export class OccasionAttendee extends CommonEntity {
  @PrimaryGeneratedColumn()
  id: number

  @Column()
  @Index()
  occasionId: number

  @ManyToOne(() => Occasion, { nullable: false })
  @JoinColumn({ name: 'occasionId' })
  occasion: Occasion

  @Column()
  @Index()
  userId: number

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'userId' })
  user: User

  @Column({ type: 'enum', enum: AttendeeStatus, default: AttendeeStatus.INVITED })
  status: AttendeeStatus

  @Column({ nullable: true })
  notes?: string

  @Column({ type: 'timestamptz', nullable: true })
  respondedOn?: Date | null
}
