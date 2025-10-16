import { Repository, SaveOptions } from 'typeorm'

const modifyEntitiesToRemoveOrgsProperty = <T extends { organizations?: unknown }>(entities: T[]): T[] => {
  return entities.map((entity) => {
    const clonedEntity = { ...entity }
    if (clonedEntity.organizations) {
      delete clonedEntity.organizations
    }
    return clonedEntity
  })
}

const modifyEntitiesToAddBackOrgsProperty = <T extends { organizations?: unknown }>(
  savedEntities: T[],
  originalEntities: T[]
): T[] => {
  return savedEntities.map((savedEntity, index) => {
    const organizations = originalEntities[index]?.organizations
    if (organizations) {
      return { ...savedEntity, organizations }
    }
    return savedEntity
  })
}

const getEntitiesToBeSaved = <T>(shouldUpdateOrgs: boolean, hasOrganizations: boolean, entities: T[]): T[] => {
  if (!shouldUpdateOrgs && hasOrganizations) {
    return modifyEntitiesToRemoveOrgsProperty(entities)
  }
  return entities
}

const getEntitiesToBeReturned = <T>(
  shouldUpdateOrgs: boolean,
  hasOrganizations: boolean,
  entities: T[],
  savedEntities: T[]
): T[] => {
  if (!shouldUpdateOrgs && hasOrganizations) {
    return modifyEntitiesToAddBackOrgsProperty(savedEntities, entities)
  }
  return savedEntities
}

export const saveEntities = async <T extends { organizations?: unknown }>(
  shouldUpdateOrgs: boolean,
  entities: T[],
  entityRepository: Repository<T>,
  options: SaveOptions
): Promise<T[]> => {
  const hasOrganizations = entities[0]?.organizations !== undefined
  const entitiesToBeSaved = getEntitiesToBeSaved(shouldUpdateOrgs, hasOrganizations, entities)
  const savedEntities = await entityRepository.save<T>(entitiesToBeSaved, options)
  const entitiesToBeReturned = getEntitiesToBeReturned(shouldUpdateOrgs, hasOrganizations, entities, savedEntities)
  return entitiesToBeReturned
}
