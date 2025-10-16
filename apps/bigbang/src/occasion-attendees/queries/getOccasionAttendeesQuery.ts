const joins = `
  LEFT JOIN occasion ON occasion.id = occasion_attendee."occasionId"
  LEFT JOIN organization_occasions_occasion ON organization_occasions_occasion."occasionId" = occasion.id
  LEFT JOIN organization ON organization.id = organization_occasions_occasion."organizationId"
  LEFT JOIN "user" ON "user".id = occasion_attendee."userId"`

const groupBy = `GROUP BY occasion_attendee.id, "user".id`

export const getOccasionAttendeesQuery = (whereClause: string, sortClause: string, limitClause: string): string => {
  return `
    SELECT 
      occasion_attendee.id,
      occasion_attendee."occasionId",
      occasion_attendee."userId",
      occasion_attendee.status,
      occasion_attendee.notes,
      occasion_attendee."respondedOn",
      occasion_attendee."createdBy",
      occasion_attendee."createdOn",
      occasion_attendee."lastModifiedBy",
      occasion_attendee."lastModifiedOn",
      occasion_attendee.version,
      CASE WHEN "user"."id" IS NULL THEN NULL ELSE jsonb_build_object(
        'id', "user"."id", 
        'email', "user"."email",
        'firstName', "user"."firstName",
        'lastName', "user"."lastName"
      ) END AS "user"
    FROM occasion_attendee
    ${joins}
    ${whereClause}
    ${groupBy}
    ${sortClause}
    ${limitClause}
  `
}

export const getOccasionAttendeesCountQuery = (whereClause: string): string => {
  return `
    SELECT COUNT(DISTINCT occasion_attendee.id) as "totalCount"
    FROM occasion_attendee
    ${joins}
    ${whereClause}
    ${groupBy}
    ORDER BY "totalCount" LIMIT 1
  `
}
