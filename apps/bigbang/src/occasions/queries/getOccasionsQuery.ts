const joins = `
  LEFT JOIN organization_occasions_occasion  ON occasion.id = organization_occasions_occasion."occasionId"
  LEFT JOIN organization ON organization.id = organization_occasions_occasion."organizationId"
  LEFT JOIN occasion_type "occasionType" ON occasion."occasion_type_id" = "occasionType".id`

const groupBy = `GROUP BY occasion.id, "occasionType".id`

export const getOccasionsDatagridQuery = (whereClause: string, sortClause: string, limitClause: string): string => {
  return `
    SELECT 
      occasion.id,
      occasion.title,
      occasion.description,
      occasion.severity,
      occasion.status,
      occasion."occasionStartedOn",
      occasion."occasionEndedOn", 
      occasion.source,
      occasion.priority,
      occasion."occasion_type_id",
      occasion."createdBy",
      occasion."createdOn",
      occasion."lastModifiedBy",
      occasion."lastModifiedOn",
      occasion.version,
      json_agg(DISTINCT jsonb_build_object('id', "organization"."id", 'title', "organization"."title")) AS "organizations",
      CASE WHEN "occasionType"."id" IS NULL THEN NULL ELSE jsonb_build_object('id', "occasionType"."id", 'title', "occasionType"."title") END AS "occasionType",
  NULL AS "assignee"
    FROM occasion
    ${joins}
    ${whereClause}
    ${groupBy}
    ${sortClause}
    ${limitClause}
  `
}

export const getOccasionsCountQuery = (whereClause: string): string => {
  return `
    SELECT COUNT(DISTINCT occasion.id) as "totalCount"
    FROM occasion
    ${joins}
    ${whereClause}
    ${groupBy}
    ORDER BY "totalCount" LIMIT 1
  `
}
