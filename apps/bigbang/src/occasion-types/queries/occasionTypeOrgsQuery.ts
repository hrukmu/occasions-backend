import { BadRequestException } from '@nestjs/common'

export const addOrgsToOccasionTypeQuery = (numNewOrganizations: number) => {
  if (numNewOrganizations <= 0) {
    throw new BadRequestException('Number of new organizations must be greater than zero')
  }
  const valuesArr: string[] = []
  for (let i = 0; i < numNewOrganizations; i++) {
    valuesArr.push(`($1, $${i + 2})`)
  }
  return `
    INSERT INTO organization_occasion_types_occasion_type ("occasionTypeId", "organizationId")
    VALUES ${valuesArr.join(', ')}
    ON CONFLICT ("occasionTypeId", "organizationId") DO NOTHING
  `
}

export const removeOrgFromOccasionTypeQuery = () => {
  return `
    DELETE FROM organization_occasion_types_occasion_type
    WHERE "occasionTypeId" = $1 AND "organizationId" = $2
    AND (
      SELECT COUNT(*)
      FROM organization_occasion_types_occasion_type
      WHERE "occasionTypeId" = $1
    ) > 1
  `
}
