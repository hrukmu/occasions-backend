import { Column, Entity, ManyToOne, PrimaryGeneratedColumn, JoinColumn, Index, RelationId } from 'typeorm'

import { CommonEntity } from '../common/common.entity'
import { Occasion } from '../occasions/occasion.entity'
import { User } from '../users/user.entity'

export enum EventType {
  JOIN_REQUEST = 'JOIN_REQUEST',
  JOIN_APPROVAL = 'JOIN_APPROVAL',
  JOIN_REJECTION = 'JOIN_REJECTION',
  CHECK_IN = 'CHECK_IN',
  CHECK_OUT = 'CHECK_OUT',
  BUY_IN_REQUEST = 'BUY_IN_REQUEST',
  BUY_IN_APPROVAL = 'BUY_IN_APPROVAL',
  BUY_IN_REJECTION = 'BUY_IN_REJECTION',
  CASH_OUT_REQUEST = 'CASH_OUT_REQUEST',
  CASH_OUT_APPROVAL = 'CASH_OUT_APPROVAL',
  CASH_OUT_REJECTION = 'CASH_OUT_REJECTION',
  CASH_TRANSACTION_REQUEST = 'CASH_TRANSACTION_REQUEST',
  CASH_TRANSACTION_APPROVAL = 'CASH_TRANSACTION_APPROVAL',
  CASH_TRANSACTION_REJECTION = 'CASH_TRANSACTION_REJECTION',
  ANNOUNCEMENT = 'ANNOUNCEMENT',
}

export enum EventStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  COMPLETED = 'COMPLETED',
  CANCELLED = 'CANCELLED',
}

@Entity('occasion_event')
export class OccasionEvent extends CommonEntity {
  @PrimaryGeneratedColumn()
  id: number

  @Column({ type: 'enum', enum: EventType })
  @Index()
  eventType: EventType

  @Column({ type: 'enum', enum: EventStatus, default: EventStatus.PENDING })
  @Index()
  status: EventStatus

  @Column({ nullable: true })
  title?: string | null

  @Column({ type: 'text', nullable: true })
  description?: string | null

  @Column({ type: 'jsonb', nullable: true })
  metadata?: Record<string, any> | null

  @Column({ type: 'decimal', precision: 10, scale: 2, nullable: true })
  amount?: number | null

  @Column({ nullable: true })
  currency?: string | null

  @Column({ type: 'timestamptz', nullable: true })
  @Index()
  eventTimestamp?: Date | null

  @Column({ type: 'timestamptz', nullable: true })
  processedTimestamp?: Date | null

  @Column({ nullable: true })
  processedBy?: number | null

  @Column({ type: 'text', nullable: true })
  notes?: string | null

  @ManyToOne(() => Occasion, { nullable: false, onDelete: 'CASCADE', onUpdate: 'CASCADE' })
  @JoinColumn({ name: 'occasion_id' })
  occasion: Occasion

  @RelationId((event: OccasionEvent) => event.occasion)
  occasionId: number

  // User who initiated the event (requester)
  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL', onUpdate: 'CASCADE' })
  @JoinColumn({ name: 'initiator_id' })
  initiator?: User | null

  @RelationId((event: OccasionEvent) => event.initiator)
  initiatorId?: number | null

  // User who is the target/recipient of the event (if applicable)
  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL', onUpdate: 'CASCADE' })
  @JoinColumn({ name: 'target_user_id' })
  targetUser?: User | null

  @RelationId((event: OccasionEvent) => event.targetUser)
  targetUserId?: number | null

  // Related event (e.g., approval event related to a request event)
  @ManyToOne(() => OccasionEvent, { nullable: true, onDelete: 'SET NULL', onUpdate: 'CASCADE' })
  @JoinColumn({ name: 'related_event_id' })
  relatedEvent?: OccasionEvent | null

  @RelationId((event: OccasionEvent) => event.relatedEvent)
  relatedEventId?: number | null
}
