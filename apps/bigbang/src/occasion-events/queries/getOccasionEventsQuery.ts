const joins = `
  LEFT JOIN occasion ON "event"."occasionId" = occasion.id
  LEFT JOIN organization_occasions_occasion ON occasion.id = organization_occasions_occasion."occasionId"
  LEFT JOIN organization ON organization.id = organization_occasions_occasion."organizationId"
  LEFT JOIN "user" AS "initiator" ON "event"."initiatorId" = "initiator".id
  LEFT JOIN "user" AS "targetUser" ON "event"."targetUserId" = "targetUser".id`

const groupBy = `GROUP BY "event".id, occasion.id, "initiator".id, "targetUser".id`

export const getOccasionEventsQuery = (whereClause: string, sortClause: string, limitClause: string): string => {
  return `
    SELECT 
      "event".id,
      "event"."occasionId",
      "event"."eventType",
      "event".status,
      "event".title,
      "event".description,
      "event".metadata,
      "event".amount,
      "event".currency,
      "event"."eventTimestamp",
      "event"."processedTimestamp",
      "event"."processedBy",
      "event"."initiatorId",
      "event"."targetUserId",
      "event"."relatedEventId",
      "event".notes,
      "event"."createdBy",
      "event"."createdOn",
      "event"."lastModifiedBy",
      "event"."lastModifiedOn",
      "event".version,
      CASE WHEN occasion.id IS NULL THEN NULL ELSE jsonb_build_object('id', occasion.id, 'title', occasion.title) END AS occasion,
      CASE WHEN "initiator".id IS NULL THEN NULL ELSE jsonb_build_object('id', "initiator".id, 'email', "initiator".email, 'firstName', "initiator"."firstName", 'lastName', "initiator"."lastName") END AS initiator,
      CASE WHEN "targetUser".id IS NULL THEN NULL ELSE jsonb_build_object('id', "targetUser".id, 'email', "targetUser".email, 'firstName', "targetUser"."firstName", 'lastName', "targetUser"."lastName") END AS "targetUser"
    FROM occasion_event AS "event"
    ${joins}
    ${whereClause}
    ${groupBy}
    ${sortClause}
    ${limitClause}
  `
}

export const getOccasionEventsCountQuery = (whereClause: string): string => {
  return `
    SELECT COUNT(DISTINCT "event".id) as "totalCount"
    FROM occasion_event AS "event"
    ${joins}
    ${whereClause}
    ${groupBy}
    ORDER BY "totalCount" LIMIT 1
  `
}
