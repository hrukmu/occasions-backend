import { Entity, PrimaryGeneratedColumn, Column, ManyToMany, JoinTable } from 'typeorm'
import { CommonEntity } from '../common/common.entity'
import { User } from '../users/user.entity'
import { Occasion } from '../occasions/occasion.entity'
import { OccasionType } from '../occasion-types/occasion-type.entity'

@Entity()
export class Organization extends CommonEntity {
  @PrimaryGeneratedColumn()
  id: number

  @Column({ unique: true })
  title: string

  @Column({ nullable: true })
  websiteUrl?: string

  @Column({ nullable: true })
  hqStreetAddressOne?: string

  @Column({ nullable: true })
  hqStreetAddressTwo?: string

  @Column({ nullable: true })
  hqCity?: string

  @Column({ nullable: true })
  hqProvince?: string

  @Column({ nullable: true })
  hqZipCode?: string

  @Column({ nullable: true })
  hqCountry?: string

  @Column({ nullable: true })
  hqPhoneNumber?: string

  @Column({ nullable: true })
  description?: string

  @Column({ nullable: true })
  notes?: string

  @Column({ nullable: true })
  status?: string

  @ManyToMany(() => User, (user) => user.organizations)
  @JoinTable()
  users: User[]

  @ManyToMany(() => Occasion, (occasion) => occasion.organizations)
  @JoinTable()
  occasions: Occasion[]

  @ManyToMany(() => OccasionType, (occasionType) => occasionType.organizations)
  @JoinTable()
  occasionTypes: OccasionType[]
}
