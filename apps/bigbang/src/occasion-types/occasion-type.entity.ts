import { Column, Entity, OneToMany, PrimaryGeneratedColumn, ManyToMany } from 'typeorm'

import { CommonEntity } from '../common/common.entity'
import { Organization } from '../organizations/organization.entity'
import { Occasion } from '../occasions/occasion.entity'

@Entity('occasion_type')
export class OccasionType extends CommonEntity {
  @PrimaryGeneratedColumn()
  id: number

  @Column()
  title: string

  @Column({ nullable: true })
  description?: string

  @Column({ nullable: true })
  category?: string

  @ManyToMany(() => Organization, (organization) => organization.occasionTypes)
  organizations: Organization[]

  @OneToMany(() => Occasion, (occasion) => occasion.occasionType)
  occasions: Occasion[]
}
