export const getDataQuery = (
  databaseName: string,
  tableName: string,
  whereQuery: string,
  querySort: string,
  queryLimit: string
) => {
  return `SELECT *
    FROM ${databaseName}.${tableName}
      ${whereQuery}
      ${querySort}
      ${queryLimit}
    `
}

export const getCountQuery = (databaseName: string, tableName: string, whereQuery: string) => {
  return `SELECT count(*)
    FROM ${databaseName}.${tableName}
      ${whereQuery}
    `
}
