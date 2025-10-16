const joins = `
LEFT JOIN organization_users_user ON "user"."id" = organization_users_user."userId"
LEFT JOIN organization ON organization.id = organization_users_user."organizationId"
`
const groupBy = `GROUP BY "user".id`

export const getUsersDatagridQuery = (whereQuery: string, querySort: string, queryLimit: string) => {
  return `
    SELECT "user".*,
    json_agg( DISTINCT jsonb_build_object('id', "organization"."id",'title', "organization"."title", 'status', "organization"."status")) AS organizations
    FROM "user"
    ${joins}
    ${whereQuery}
    ${groupBy}
    ${querySort}
    ${queryLimit}
  `
}

export const getUsersCountQuery = (whereQuery: string) => {
  return `
    SELECT
    count(*) OVER() AS "totalCount"
    FROM "user"
    ${joins}
    ${whereQuery}
    ${groupBy}
    ORDER BY "totalCount" LIMIT 1
  `
}
