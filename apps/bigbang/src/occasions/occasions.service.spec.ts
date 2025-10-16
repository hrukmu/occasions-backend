import { Test, TestingModule } from '@nestjs/testing'
import { getRepositoryToken, getDataSourceToken } from '@nestjs/typeorm'
import { Occasion } from './occasion.entity'
import { OrganizationsService } from '../organizations/organizations.service'
import { OccasionTypesService } from '../occasion-types/occasion-types.service'
import { UsersService } from '../users/users.service'
import { OccasionsService } from './occasions.service'

describe('OccasionsService', () => {
  let service: OccasionsService

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OccasionsService,
        {
          provide: getRepositoryToken(Occasion),
          useValue: {
            create: jest.fn(),
            save: jest.fn(),
            find: jest.fn(),
            findOne: jest.fn(),
            remove: jest.fn(),
          },
        },
        {
          provide: OrganizationsService,
          useValue: {
            findManyByIds: jest.fn(),
          },
        },
        {
          provide: OccasionTypesService,
          useValue: {
            findOneById: jest.fn(),
          },
        },
        {
          provide: UsersService,
          useValue: {
            findOneById: jest.fn(),
          },
        },
        {
          provide: getDataSourceToken(),
          useValue: {
            createQueryRunner: jest.fn().mockReturnValue({
              query: jest.fn(),
            }),
          },
        },
      ],
    }).compile()

    service = module.get<OccasionsService>(OccasionsService)
  })

  it('should be defined', () => {
    expect(service).toBeDefined()
  })
})
