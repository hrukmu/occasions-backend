import { Column, Entity, ManyToOne, PrimaryGeneratedColumn, ManyToMany, JoinColumn, Index, RelationId } from 'typeorm'

import { CommonEntity } from '../common/common.entity'
import { Organization } from '../organizations/organization.entity'
import { OccasionType } from '../occasion-types/occasion-type.entity'
import { OccasionStatus } from './dtos/create-occasion.dto'

@Entity()
export class Occasion extends CommonEntity {
  @PrimaryGeneratedColumn()
  id: number

  @Column()
  title: string

  @Column({ nullable: true })
  description?: string | null // markdown

  @Column({ nullable: true })
  addressName?: string | null

  @Column({ nullable: true })
  addressStreetOne?: string | null

  @Column({ nullable: true })
  addressStreetTwo?: string | null

  @Column({ nullable: true })
  addressCity?: string | null

  @Column({ nullable: true })
  addressState?: string | null

  @Column({ nullable: true })
  addressZip?: string | null

  @Column({ nullable: true })
  addressCountry?: string | null

  @Column({ nullable: true })
  phoneNumber?: string | null

  @Column({ type: 'enum', enum: OccasionStatus, default: OccasionStatus.ACTIVE })
  status: OccasionStatus

  @Column({ type: 'timestamptz', nullable: true })
  @Index()
  scheduledStartOn?: Date | null

  @Column({ type: 'timestamptz', nullable: true })
  scheduledEndOn?: Date | null

  @ManyToMany(() => Organization, (organization) => organization.occasions)
  organizations: Organization[]

  @ManyToOne(() => OccasionType, (occasionType) => occasionType.occasions, {
    nullable: true,
    onDelete: 'SET NULL',
    onUpdate: 'CASCADE',
  })
  @JoinColumn({ name: 'occasion_type_id' })
  occasionType?: OccasionType

  // TypeORM automatically creates occasionTypeId, this is here so that the ID is available in TypeScript
  @RelationId((occasion: Occasion) => occasion.occasionType)
  occasion_type_id?: number
}
