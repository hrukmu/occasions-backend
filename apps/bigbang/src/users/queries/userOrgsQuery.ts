import { BadRequestException } from '@nestjs/common'

export const addOrgsToUserQuery = (numNewOrganizations: number) => {
  if (numNewOrganizations <= 0) {
    throw new BadRequestException('Number of new organizations must be greater than zero')
  }

  const valuesArr: string[] = []
  for (let i = 0; i < numNewOrganizations; i++) {
    valuesArr.push(`($1, $${i + 2})`)
  }
  return `
    INSERT INTO organization_users_user ("userId", "organizationId")
    VALUES ${valuesArr.join(', ')}
    ON CONFLICT ("userId", "organizationId") DO NOTHING
  `
}

export const removeOrgFromUserQuery = () => {
  return `
    DELETE FROM organization_users_user
    WHERE "userId" = $1 AND "organizationId" = $2
    AND (
      SELECT COUNT(*)
      FROM organization_users_user
      WHERE "userId" = $1
    ) > 1
  `
}
