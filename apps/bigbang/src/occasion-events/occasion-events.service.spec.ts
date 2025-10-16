import { Test, TestingModule } from '@nestjs/testing'
import { getRepositoryToken, getDataSourceToken } from '@nestjs/typeorm'
import { OccasionEvent, EventType, EventStatus } from './occasion-event.entity'
import { OccasionEventsService } from './occasion-events.service'
import { OccasionsService } from '../occasions/occasions.service'

describe('OccasionEventsService', () => {
  let service: OccasionEventsService

  const mockRepository = {
    create: jest.fn(),
    save: jest.fn(),
    find: jest.fn(),
    findOne: jest.fn(),
    remove: jest.fn(),
  }

  const mockOccasionsService = {
    findOneById: jest.fn(),
  }

  const mockDataSource = {
    createQueryRunner: jest.fn().mockReturnValue({
      query: jest.fn(),
    }),
  }

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        OccasionEventsService,
        {
          provide: getRepositoryToken(OccasionEvent),
          useValue: mockRepository,
        },
        {
          provide: OccasionsService,
          useValue: mockOccasionsService,
        },
        {
          provide: getDataSourceToken(),
          useValue: mockDataSource,
        },
      ],
    }).compile()

    service = module.get<OccasionEventsService>(OccasionEventsService)
  })

  it('should be defined', () => {
    expect(service).toBeDefined()
  })

  describe('createOne', () => {
    it('should create a join request event', async () => {
      const mockUser = { id: 1, orgIds: [1] }
      const mockOccasion = { id: 123 }
      const createEventDto = {
        occasionId: 123,
        eventType: EventType.JOIN_REQUEST,
        status: EventStatus.PENDING,
        title: 'Player wants to join',
        initiatorId: 456,
      }

      mockOccasionsService.findOneById.mockResolvedValue(mockOccasion)
      mockRepository.create.mockReturnValue({ ...createEventDto, id: 1 })
      mockRepository.save.mockResolvedValue({ ...createEventDto, id: 1 })

      const result = await service.createOne(createEventDto, mockUser as any)

      expect(result).toBeDefined()
      expect(mockOccasionsService.findOneById).toHaveBeenCalledWith(123, mockUser)
      expect(mockRepository.create).toHaveBeenCalled()
    })

    it('should create a buy-in event with amount', async () => {
      const mockUser = { id: 1, orgIds: [1] }
      const mockOccasion = { id: 123 }
      const createEventDto = {
        occasionId: 123,
        eventType: EventType.BUY_IN_REQUEST,
        status: EventStatus.PENDING,
        amount: 500.0,
        currency: 'USD',
        initiatorId: 456,
      }

      mockOccasionsService.findOneById.mockResolvedValue(mockOccasion)
      mockRepository.create.mockReturnValue({ ...createEventDto, id: 2 })
      mockRepository.save.mockResolvedValue({ ...createEventDto, id: 2 })

      const result = await service.createOne(createEventDto, mockUser as any)

      expect(result).toBeDefined()
      expect(result.amount).toBe(500.0)
      expect(result.currency).toBe('USD')
    })
  })

  describe('processEvent', () => {
    it('should process an event to approved status', async () => {
      const mockUser = { id: 1, orgIds: [1] }
      const mockEvent = {
        id: 1,
        eventType: EventType.JOIN_REQUEST,
        status: EventStatus.PENDING,
      }

      jest.spyOn(service, 'findOneById').mockResolvedValue(mockEvent as any)
      mockRepository.save.mockResolvedValue({
        ...mockEvent,
        status: EventStatus.APPROVED,
        processedBy: 1,
        processedTimestamp: new Date(),
      })

      const result = await service.processEvent(1, { status: EventStatus.APPROVED, notes: 'Looks good!' }, mockUser as any)

      expect(result.status).toBe(EventStatus.APPROVED)
      expect(result.processedBy).toBe(1)
    })
  })
})
