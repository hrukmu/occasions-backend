const joins = `
LEFT JOIN organization_users_user AS userOrgs ON organization.id = userOrgs."organizationId"
LEFT JOIN "user" ON userOrgs."userId" = "user"."id"`

const groupBy = `GROUP BY "organization"."id"`

export const getOrganizationQuery = (whereQuery: string, querySort: string, queryLimit: string) => {
  return `SELECT organization.*,
  json_agg(DISTINCT jsonb_build_object(
    'id', "user"."id",
    'firstName', "user"."firstName",
    'lastName', "user"."lastName",
    'displayName', "user"."displayName"
  ))
 AS "users"
  FROM organization
  ${joins}
  ${whereQuery}
  ${groupBy}
  ${querySort}
  ${queryLimit}`
}

export const getOrganizationsCountQuery = (whereQuery: string) => {
  return `SELECT
  count(*) OVER() AS "totalCount"
  FROM organization
  ${joins}
  ${whereQuery}
  ${groupBy}
  ORDER BY "totalCount" LIMIT 1
  `
}
