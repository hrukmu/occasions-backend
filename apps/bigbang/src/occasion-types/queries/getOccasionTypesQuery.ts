const joins = `LEFT JOIN organization_occasion_types_occasion_type ON organization_occasion_types_occasion_type."occasionTypeId" = occasion_type.id
LEFT JOIN organization ON organization.id = organization_occasion_types_occasion_type."organizationId"`

const groupBy = 'GROUP BY occasion_type.id'

export const getOccasionTypesQuery = (whereQuery: string, querySort: string, queryLimit: string) => {
  return `SELECT
occasion_type.*,
json_agg( DISTINCT jsonb_build_object('id', "organization"."id",'title', "organization"."title", 'status', "organization"."status")) AS organizations
FROM occasion_type
  ${joins}
  ${whereQuery}
  ${groupBy}
  ${querySort}
  ${queryLimit}`
}

export const getOccasionTypesCountQuery = (whereQuery: string) => {
  return `SELECT
  count(*) OVER() AS "totalCount"
  FROM occasion_type
  ${joins}
  ${whereQuery}
  ${groupBy}
  ORDER BY "totalCount" LIMIT 1
  `
}
