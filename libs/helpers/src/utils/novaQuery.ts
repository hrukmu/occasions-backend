/* eslint-disable @typescript-eslint/restrict-template-expressions */
import { Transform, Type } from 'class-transformer'
import { IsEnum, IsOptional, IsString, ValidateNested } from 'class-validator'
import { DateTime } from 'luxon'
import { validateNumeric } from './processNumber'
import { QueryRunner, RemoveOptions, Repository, SaveOptions } from 'typeorm'
import { BadRequestException, LoggerService } from '@nestjs/common'
import * as Retry from 'retry'
import { saveEntities } from './saveEntityOperations'
import { delay } from './delay'
import { calculateDateWithOffset } from './processDate'
import { getErrorMessage } from './errors'

const MAX_RETRIES = 3

export enum SortDirections {
  ASC = 'ASC',
  DESC = 'DESC',
}

export interface HhSortItem {
  field: string
  sort: SortDirections
}

export interface WhereQuery {
  query: string
  params: string[] | number[]
}

export interface HavingQuery {
  query: string
  params: Array<string | number>
}

export declare type NovaSortModel = HhSortItem[]

export enum ConditionType {
  AND = 'AND',
  OR = 'OR',
}

export class Expression {
  @IsOptional()
  @IsEnum(ConditionType)
  @Transform(({ value }) => (value ? value.toUpperCase() : value))
  conditionType?: string | null | undefined

  @IsOptional()
  @IsString()
  category?: string | null | undefined

  @IsOptional()
  @IsString()
  operator?: QueryOperator | null | undefined

  @IsOptional()
  value?: string | string[] | number | number[] | boolean | null | undefined

  @IsOptional()
  @ValidateNested({ each: true })
  @Type(() => Expression)
  expressions?: Expression[] | null | undefined
}

export class SortItem {
  @IsString()
  field: string

  @IsEnum(SortDirections)
  @Transform(({ value }) => (value ? value.toUpperCase() : value)) // ASC | DESC
  sort: SortDirections
}

export type QueryOperator =
  | '='
  | '=='
  | 'equals'
  | 'is'
  | '!='
  | 'not'
  | 'in'
  | 'isAnyOf'
  | 'not_in'
  | 'lt'
  | 'lte'
  | '<'
  | '&lt;'
  | '<='
  | '&lt;='
  | 'before'
  | 'onOrBefore'
  | 'gt'
  | '&gt;'
  | 'gte'
  | '>'
  | '>='
  | '&gt;='
  | 'after'
  | 'onOrAfter'
  | 'contains'
  | 'not_contains'
  | 'doesNotContain'
  | 'doesNotEqual'
  | 'not_contains_or_empty'
  | 'starts_with'
  | 'startsWith'
  | 'not_starts_with'
  | 'ends_with'
  | 'endsWith'
  | 'not_ends_with'
  | 'isEmpty'
  | 'isNotEmpty'
  | 'array_contains_some_int'
  | 'array_contains_some_string'
  | 'check_element_in_array'
  | '@>'
  | 'check_array_intersection'
  | '&&'
  | 'before_or_empty'
  | 'onOrBefore_or_empty'
  | 'after_or_empty'
  | 'onOrAfter_or_empty'
  | 'true_or_empty'
  | 'false_or_empty'
  | '<_or_empty'
  | '&lt;_or_empty'
  | 'lt_or_empty'
  | 'lt_or_empty_num'
  | '<=_or_empty'
  | '&lt;=_or_empty'
  | 'lte_or_empty'
  | 'lte_or_empty_num'
  | '>_or_empty'
  | 'gt_or_empty'
  | 'gt_or_empty_num'
  | '&gt;_or_empty'
  | '>=_or_empty'
  | '&gt;=_or_empty'
  | 'gte_or_empty'
  | 'gte_or_empty_num'
  | '!=_or_empty'
  | 'between'
  | '<_days_ago'
  | 'lt_days_ago'
  | '&lt;_days_ago'
  | '>_days_ago'
  | 'gt_days_ago'
  | '&gt;_days_ago'
  | '<_days_ago_or_empty'
  | 'lt_days_ago_or_empty'
  | '&lt;_days_ago_or_empty'
  | '>_days_ago_or_empty'
  | 'gt_days_ago_or_empty'
  | '&gt;_days_ago_or_empty'
  | '<_days_in_future'
  | 'lt_days_in_future'
  | '&lt;_days_in_future'
  | '<_days_in_future_or_empty'
  | '&lt;_days_in_future_or_empty'
  | 'lt_days_in_future_or_empty'
  | '>_days_in_future_or_empty'
  | '&gt;_days_in_future_or_empty'
  | 'gt_days_in_future_or_empty'
  | '>_days_in_future'
  | 'gt_days_in_future'
  | '&gt;_days_in_future'
  | 'search_in_jsonb'
  | 'search_in_jsonb_by_orgs'
  | 'isOn'
  | 'isNotOn'
  | 'isInCurrentCalendarYear'
  | 'isNotInCurrentCalendarYear'
  | 'count_gt'
  | 'count_lt'
  | 'count_is'
  | 'all_of'
  | 'must_all'
  | 'count_gth'
  | 'count_lth'
  | 'count_eq'
  | 'count_more_than'
  | 'count_less_than'
  | 'count_equals'
  | 'age at the time (&lt; years)'
  | 'age at the time (< years)'
  | 'age at the time (<= years)'
  | 'age at the time (&lt;= years)'
  | 'age at the time (> years)'
  | 'age at the time (&gt; years)'
  | 'age at the time (>= years)'
  | 'age at the time (&gt;= years)'

export const havingOperators = [
  'count_gt',
  'count_lt',
  'count_is',
  'all_of',
  'count_more_than',
  'count_less_than',
  'count_equals',
]

export const getQuerySort = (sortModel: SortItem[]) => {
  if (!sortModel?.length) {
    return ''
  }
  const sortStrsArr = sortModel.map(({ field, sort }) => `${field} ${sort || 'ASC'}`)
  const sortStr = sortStrsArr.join(', ')
  const resultStr = `ORDER BY ${sortStr} NULLS LAST`
  return resultStr
}

export const getQueryLimit = (limit?: number, offset?: number) => {
  let resultStr = ''
  if (limit && validateNumeric(limit)) {
    resultStr = `${resultStr} LIMIT ${limit}`
  }
  if (offset && validateNumeric(offset)) {
    resultStr = `${resultStr} OFFSET ${offset}`
  }
  return resultStr
}

const traverseExpressionTree = (
  query: string,
  params: string[] | number[],
  expressions: Expression[],
  handleQueryArgs: (query: string, expression: Expression, i: number) => string
) => {
  if (!expressions.length) {
    return { query, params }
  }
  expressions.forEach((expression, i) => {
    if (expression.expressions) {
      if (!query.startsWith('(')) {
        query = `(${query})`
      }
      query = `${query} ${expression.conditionType} (${
        traverseExpressionTree('', params, expression.expressions, handleQueryArgs).query
      })`
    } else {
      query = handleQueryArgs(query, expression, i)
    }
  })
  return { query, params }
}

export const getWhereQuery = (expressions: Expression[]): WhereQuery => {
  const params = []
  const query = ''

  const handleQueryArgs = (query: string, expression: Expression, i: number) => {
    const { category, operator, value, conditionType } = expression
    // if first condition after where or (, we do not need to add the condition. else if the condition is undefined, we use ''

    const condType = i === 0 ? '' : conditionType || ''
    switch (operator) {
      case '=':
      case '==':
      case 'equals':
        params.push(value)
        return `${query} ${condType} ${category} = $${params.length}`
      case 'is': {
        if (value === 'unknown' || value === null) {
          return `${query} ${condType} ${category} IS NULL`
          // this is a special case for the 'unknown' value
        } else {
          params.push(value)
          return `${query} ${condType} ${category} = $${params.length}`
        }
      }
      case 'isOn': {
        const dt = DateTime.fromISO(value as string).startOf('day')
        const date = dt.toFormat("yyyy-MM-dd'T'HH:mm:ss")
        const nextDay = dt.plus({ days: 1 }).toFormat("yyyy-MM-dd'T'HH:mm:ss")

        params.push(date)
        return `${query} ${condType} ${category} >= $${params.length} AND ${category} < '${nextDay}'`
      }
      case 'isNotOn': {
        const dt = DateTime.fromISO(value as string).startOf('day')
        const date = dt.toFormat("yyyy-MM-dd'T'HH:mm:ss")
        const nextDay = dt.plus({ days: 1 }).toFormat("yyyy-MM-dd'T'HH:mm:ss")

        params.push(date)
        return `${query} ${condType} (${category} < $${params.length} OR ${category} >= '${nextDay}')`
      }

      case 'isInCurrentCalendarYear': {
        const currentYear = DateTime.now().year
        return `${query} ${condType} EXTRACT(YEAR FROM ${category}) = ${currentYear}`
      }

      case 'isNotInCurrentCalendarYear': {
        const currentYear = DateTime.now().year
        return `${query} ${condType} (EXTRACT(YEAR FROM ${category}) != ${currentYear} OR ${category} IS NULL)`
      }

      case 'doesNotEqual':
      case 'not':
      case '!=':
        params.push(value)
        return `${query} ${condType} ${category} != $${params.length}`
      case 'array_contains_some_int': {
        if (!value || !Array.isArray(value) || !value.length) {
          return query
        }
        const argsArrContainsSome = []
        value.forEach((val: number | string) => {
          params.push(val)
          argsArrContainsSome.push(`$${params.length}`)
        })
        return `${query} ${condType} ${category} && ARRAY[${argsArrContainsSome.join(',')}]::integer[]`
      }
      case 'array_contains_some_string': {
        if (!value || !Array.isArray(value) || !value.length) {
          return query
        }
        const argsArrContainsSome = []
        value.forEach((val: number | string) => {
          params.push(val)
          argsArrContainsSome.push(`$${params.length}`)
        })
        return `${query} ${condType} ${category} && ARRAY[${argsArrContainsSome.join(',')}]::text[]`
      }
      case 'isAnyOf':
      case 'in': {
        if (!value || !Array.isArray(value) || !value.length) {
          return query
        }

        const argsArrIn = []
        value.forEach((val) => {
          params.push(val)
          argsArrIn.push(`$${params.length}`)
        })

        return `${query} ${condType} ${category} IN (${argsArrIn.join(',')})`
      }
      case 'not_in': {
        if (!value || !Array.isArray(value) || !value.length) {
          return query
        }
        const argsArrNotIn = []
        value.forEach((val) => {
          params.push(val)
          argsArrNotIn.push(`$${params.length}`)
        })
        return `${query} ${condType} ${category} NOT IN (${argsArrNotIn.join(',')})`
      }
      case '<':
      case 'before':
      case 'lt':
      case '&lt;':
        params.push(value)
        return `${query} ${condType} (${category} IS NOT NULL AND ${category} < $${params.length})`
      case '<_days_ago':
      case 'lt_days_ago':
      case '&lt;_days_ago': {
        if (!value || !validateNumeric(value)) {
          return query
        }
        const date = calculateDateWithOffset(Number(value), 'subtract', 'days')
        params.push(date)
        return `${query} ${condType} (${category} IS NOT NULL AND ${category} > $${params.length})`
      }
      case '<_days_in_future':
      case 'lt_days_in_future':
      case '&lt;_days_in_future': {
        if (!value || !validateNumeric(value)) {
          return query
        }
        const date = calculateDateWithOffset(Number(value), 'add', 'days')
        params.push(date)
        return `${query} ${condType} (${category} IS NOT NULL AND ${category} < $${params.length})`
      }
      case '<=':
      case 'onOrBefore':
      case 'lte':
      case '&lt;=':
        params.push(value)
        return `${query} ${condType} (${category} IS NOT NULL AND ${category} <= $${params.length})`
      case '>':
      case 'after':
      case 'gt':
      case '&gt;':
        params.push(value)
        return `${query} ${condType} (${category} IS NOT NULL AND ${category} > $${params.length})`
      case '>=':
      case 'onOrAfter':
      case 'gte':
      case '&gt;=':
        params.push(value)
        return `${query} ${condType} (${category} IS NOT NULL AND ${category} >= $${params.length})`
      case '>_days_ago':
      case 'gt_days_ago':
      case '&gt;_days_ago': {
        if (!value || !validateNumeric(value)) {
          return query
        }
        const date = calculateDateWithOffset(Number(value), 'subtract', 'days')
        params.push(date)
        return `${query} ${condType} (${category} IS NOT NULL AND ${category} < $${params.length})`
      }
      case '>_days_in_future':
      case 'gt_days_in_future':
      case '&gt;_days_in_future': {
        if (!value || !validateNumeric(value)) {
          return query
        }
        const date = calculateDateWithOffset(Number(value), 'add', 'days')
        params.push(date)
        return `${query} ${condType} (${category} IS NOT NULL AND ${category} > $${params.length})`
      }
      case 'contains':
        params.push(`%${value}%`)
        return `${query} ${condType} ${category} ILIKE $${params.length}`
      case 'doesNotContain':
      case 'not_contains':
        params.push(`%${value}%`)
        return `${query} ${condType} ${category} NOT ILIKE $${params.length}`
      case 'startsWith':
      case 'starts_with':
        params.push(`${value}%`)
        return `${query} ${condType} ${category} ILIKE $${params.length}`
      case 'not_starts_with':
        params.push(`${value}%`)
        return `${query} ${condType} ${category} NOT ILIKE $${params.length}`
      case 'endsWith':
      case 'ends_with':
        params.push(`%${value}`)
        return `${query} ${condType} ${category} ILIKE $${params.length}`
      case 'not_ends_with':
        params.push(`%${value}`)
        return `${query} ${condType} ${category} NOT ILIKE $${params.length}`
      case 'isEmpty':
        return `${query} ${condType} ${category} IS NULL`
      case 'isNotEmpty':
        return `${query} ${condType} ${category} IS NOT NULL`
      case '@>':
      case 'check_element_in_array': {
        if (!value || !Array.isArray(value) || !value.length) {
          const argsArrContainsSome = []
          params.push(value)
          argsArrContainsSome.push(`$${params.length}`)
          return `${query} ${condType} ${category} @> ARRAY[${argsArrContainsSome}]`
        }
        break
      }

      case 'search_in_jsonb': {
        if (!value || !Array.isArray(value) || !value.length) {
          const argsArrContainsSome = []
          params.push(value)
          argsArrContainsSome.push(`$${params.length}`)
          return `${query} ${condType} elem->>${argsArrContainsSome} = 'true'`
        }
        break
      }
      case 'search_in_jsonb_by_orgs': {
        if (!value || !Array.isArray(value) || !value.length) {
          return query
        }
        const argsArrContainsSome = value.map((_, index) => `$${params.length + index + 1}`)
        params.push(...value)

        return `${query} ${condType} (elem->>'notifOrgId')::int IN (${argsArrContainsSome})`
      }
      case '&&':
      case 'check_array_intersection': {
        if (!value || !Array.isArray(value) || !value.length) {
          return query
        }
        const argsArrContainsSome = value.map((_, index) => `$${params.length + index + 1}`)
        params.push(...value)
        return `${query} ${condType} ${category} && ARRAY[${argsArrContainsSome}]`
      }
      case 'not_contains_or_empty':
        params.push(`%${value}%`)
        return `${query} ${condType} (${category} NOT ILIKE $${params.length} OR ${category} IS NULL)`
      case 'before_or_empty':
      case '<_or_empty':
      case '&lt;_or_empty':
      case 'lt_or_empty':
        params.push(value)
        return `${query} ${condType} (${category} < $${params.length} OR ${category} IS NULL)`
      case 'onOrBefore_or_empty':
      case '<=_or_empty':
      case 'lte_or_empty':
      case '&lt;=_or_empty': {
        const dt = DateTime.fromISO(value as string).endOf('day')
        const date = dt.toFormat("yyyy-MM-dd'T'HH:mm:ss")

        params.push(date)
        return `${query} ${condType} (${category} <= $${params.length} OR ${category} IS NULL)`
      }
      case 'lt_or_empty_num': {
        params.push(value)
        return `${query} ${condType} (${category} < $${params.length} OR ${category} IS NULL)`
      }
      case 'lte_or_empty_num': {
        params.push(value)
        return `${query} ${condType} (${category} <= $${params.length} OR ${category} IS NULL)`
      }
      case 'gt_or_empty_num': {
        params.push(value)
        return `${query} ${condType} (${category} > $${params.length} OR ${category} IS NULL)`
      }
      case 'gte_or_empty_num': {
        params.push(value)
        return `${query} ${condType} (${category} >= $${params.length} OR ${category} IS NULL)`
      }
      case 'after_or_empty':
      case '>_or_empty':
      case 'gt_or_empty':
      case '&gt;_or_empty':
        params.push(value)
        return `${query} ${condType} (${category} > $${params.length} OR ${category} IS NULL)`
      case 'onOrAfter_or_empty':
      case '>=_or_empty':
      case '&gt;=_or_empty':
      case 'gte_or_empty': {
        const dt = DateTime.fromISO(value as string).startOf('day')
        const date = dt.toFormat("yyyy-MM-dd'T'HH:mm:ss")

        params.push(date)
        return `${query} ${condType} (${category} >= $${params.length} OR ${category} IS NULL)`
      }
      case 'true_or_empty':
        return `${query} ${condType} (${category} IS NULL OR ${category} = TRUE)`
      case 'false_or_empty':
        return `${query} ${condType} (${category} IS NULL OR ${category} = FALSE)`

      case '<_days_ago_or_empty':
      case 'lt_days_ago_or_empty':
      case '&lt;_days_ago_or_empty': {
        if (!value || !validateNumeric(value)) {
          return query
        }
        const date = calculateDateWithOffset(Number(value), 'subtract', 'days')
        params.push(date)
        return `${query} ${condType} (${category} > $${params.length} OR ${category} IS NULL)`
      }
      case '>_days_ago_or_empty':
      case 'gt_days_ago_or_empty':
      case '&gt;_days_ago_or_empty': {
        if (!value || !validateNumeric(value)) {
          return query
        }
        const date = calculateDateWithOffset(Number(value), 'subtract', 'days')
        params.push(date)
        return `${query} ${condType} (${category} < $${params.length} OR ${category} IS NULL)`
      }
      case '<_days_in_future_or_empty':
      case '&lt;_days_in_future_or_empty':
      case 'lt_days_in_future_or_empty': {
        if (!value || !validateNumeric(value)) {
          return query
        }
        const date = calculateDateWithOffset(Number(value), 'add', 'days')
        params.push(date)
        return `${query} ${condType} (${category} < $${params.length} OR ${category} IS NULL)`
      }
      case '>_days_in_future_or_empty':
      case '&gt;_days_in_future_or_empty':
      case 'gt_days_in_future_or_empty': {
        if (!value || !validateNumeric(value)) {
          return query
        }
        const date = calculateDateWithOffset(Number(value), 'add', 'days')
        params.push(date)
        return `${query} ${condType} (${category} > $${params.length} OR ${category} IS NULL)`
      }
      case '!=_or_empty':
        params.push(value)
        return `${query} ${condType} (${category} != $${params.length} OR ${category} IS NULL)`
      // postgres between operator treats both `start` and `end` dates inclusive.
      case 'between': {
        if (!value || !Array.isArray(value) || value.length !== 2) {
          return query
        }
        params.push(...value)
        return `${query} ${condType} ${category} BETWEEN $${params.length - 1} AND $${params.length}`
      }
      case 'count_gth': {
        if (!value || !validateNumeric(value)) {
          return query
        }
        params.push(value)
        return `${query} ${condType} array_length(regexp_split_to_array(${category}, '[;,]'), 1) > $${params.length}`
      }

      case 'count_lth': {
        if (!value || !validateNumeric(value)) {
          return query
        }
        params.push(Number(value) - 1)
        return `${query} ${condType} array_length(regexp_split_to_array(${category}, '[;,]'), 1) BETWEEN 1 AND $${params.length}`
      }

      case 'count_eq': {
        if (!value || !validateNumeric(value)) {
          return query
        }
        params.push(value)
        return `${query} ${condType} array_length(regexp_split_to_array(${category}, '[;,]'), 1) = $${params.length}`
      }
      case 'must_all': {
        if (!value || !Array.isArray(value) || !value.length) {
          return query
        }
        const argsArrContainsSome = value.map((_, index) => `$${params.length + index + 1}`)
        params.push(...value.map((item) => item.toLowerCase()))

        return `${query} ${condType} ARRAY[${argsArrContainsSome}] <@ regexp_split_to_array(LOWER(${category}), '[;,]')`
      }
      case 'age at the time (< years)':
      case 'age at the time (&lt; years)': {
        if (!value || !validateNumeric(value)) {
          return query
        }
        const total = Number(value)
        params.push(`${total} years`)
        return `${query} ${condType} AGE(${category}, "patient"."dateOfBirth") < $${params.length}::INTERVAL`
      }
      case 'age at the time (&lt;= years)':
      case 'age at the time (<= years)': {
        if (!value || !validateNumeric(value)) {
          return query
        }
        const total = Number(value)
        params.push(`${total} years`)
        return `${query} ${condType} AGE(${category}, "patient"."dateOfBirth") <= $${params.length}::INTERVAL`
      }
      case 'age at the time (> years)':
      case 'age at the time (&gt; years)': {
        if (!value || !validateNumeric(value)) {
          return query
        }
        const total = Number(value)
        params.push(`${total} years`)
        return `${query} ${condType} AGE(${category}, "patient"."dateOfBirth") > $${params.length}::INTERVAL`
      }
      case 'age at the time (>= years)':
      case 'age at the time (&gt;= years)': {
        if (!value || !validateNumeric(value)) {
          return query
        }
        const total = Number(value)
        params.push(`${total} years`)
        return `${query} ${condType} AGE(${category}, "patient"."dateOfBirth") >= $${params.length}::INTERVAL`
      }

      default: {
        throw new Error(`Unknown operator supplied to handleQueryArgs, operator: ${operator}`)
      }
    }
  }

  if (!expressions.length) {
    return { query, params }
  } else {
    const whereSqlAndParams = traverseExpressionTree(query, params, expressions, handleQueryArgs)
    let formattedWhereQuery = whereSqlAndParams.query.trim()

    formattedWhereQuery = formattedWhereQuery
      .replace('AND () AND ()', '')
      .replace('AND ()', '')
      .replace('AND (() )', '')
      .replace('OR ()', '')
      .replace('OR (() )', '')
      .replace('( AND', '(')
      .replace('( OR', '(')
      .replace('(AND', '(')
      .replace('(OR', '(')
      .replace('AND)', ')')
      .replace('OR)', ')')
      .replace('AND )', ')')
      .replace('OR )', ')')
      .replace('()', '')
      .replace('OR ( )', '')
      .replace('AND ( )', '')
      .replace(/^\s*(AND|OR)\s+/i, '')

    if (formattedWhereQuery.endsWith('AND')) {
      formattedWhereQuery = formattedWhereQuery.substring(0, formattedWhereQuery.length - 3)
    }
    if (formattedWhereQuery.endsWith('OR')) {
      formattedWhereQuery = formattedWhereQuery.substring(0, formattedWhereQuery.length - 2)
    }
    if (formattedWhereQuery.length) {
      formattedWhereQuery = `WHERE ${formattedWhereQuery}`
    }
    return { query: formattedWhereQuery, params: whereSqlAndParams.params }
  }
}

export const addExpressions = (
  expressionsToAdd: Expression[],
  expressions: Expression[],
  conditionType: ConditionType
): Expression[] => {
  if (!expressions.length) {
    return expressionsToAdd
  }
  return [
    ...expressions,
    {
      expressions: expressionsToAdd,
      conditionType,
    },
  ]
}

export const queryWithRetry = async <T>(queryRunner: QueryRunner, query: string, parameters?: any[]): Promise<T> => {
  try {
    const queryResult = await queryRunner.manager.query(query, parameters)
    return queryResult
  } catch (error) {
    //* Deadlock error code
    if (error?.code === '40P01') {
      await delay(1000)
      return queryRunner.manager.query(query, parameters)
    } else if (error?.message === 'Connection terminated unexpectedly') {
      //* This error occurs during scale up/down; wait briefly and then retry the query.
      await delay(5000)
      return queryRunner.manager.query(query, parameters)
    }
    throw error
  }
}

export const makeDbRequest = async <T = any>(
  queryRunner: QueryRunner,
  sql: string,
  params?: any[],
  logger?: LoggerService
): Promise<T> => {
  try {
    const results = await queryWithRetry<T>(queryRunner, sql, params)
    return results
  } catch (error) {
    if (logger) {
      const errorMessage = getErrorMessage(error)
      logger.error(error)
      logger.error({ errorMessage, error, sql, params }, 'makeDbRequest.catch')
    }
    throw new BadRequestException('Unable to get the data with that query')
  } finally {
    await queryRunner.release()
  }
}

export const makeDbRequestCount = async (
  queryRunner: QueryRunner,
  sql: string,
  params: any[],
  logger?: LoggerService
): Promise<number> => {
  const countRaw = await makeDbRequest(queryRunner, sql, params, logger)
  return countRaw[0]?.totalCount ? Number(countRaw[0].totalCount) : 0
}

export const makeDbSaveRequest = async <T>(
  entityRepository: Repository<T>,
  entities: T[],
  logger?: LoggerService,
  shouldUpdateOrgs = false,
  options?: SaveOptions
): Promise<T[]> => {
  const retryOperation = Retry.operation({ retries: MAX_RETRIES })

  return new Promise<T[]>((resolve, reject) => {
    retryOperation.attempt((currentAttempt) => {
      saveEntities(shouldUpdateOrgs, entities, entityRepository, options)
        .then((result) => {
          resolve(result)
        })
        .catch((error) => {
          if (error?.code === '40P01') {
            logger?.error(
              { errorMessage: `Deadlock detected, retrying attempt ${currentAttempt}`, error, entities },
              'makeDbSaveRequest.catch'
            )
            return
          }
          if (logger) {
            const errorMessage = getErrorMessage(error)
            logger.error(error)
            logger.error({ errorMessage, error, entities }, 'makeDbSaveRequest.catch')
          }
          reject(error instanceof Error ? error : new Error(String(error)))
        })
    })
  })
}

export const makeDbRemoveRequest = async <T>(
  entityRepository: Repository<T>,
  entities: T[],
  logger?: LoggerService,
  options?: RemoveOptions
): Promise<T[]> => {
  try {
    const removedEntities = await entityRepository.remove(entities, options)
    return removedEntities
  } catch (error) {
    //* Deadlock error code
    if (error?.code === '40P01') {
      return entityRepository.remove(entities, options)
    }
    if (error) {
      const errorMessage = getErrorMessage(error)
      logger.error(error)
      logger.error({ errorMessage, error, entities }, 'makeDbRemoveRequest.catch')
    }
    throw error
  }
}

export const getQueryWhereAndHaving = (
  expressions: Expression[],
  expressionsToAdd: Expression[],
  orgsExpressions: Expression[] = []
) => {
  // filtering query for WHERE и HAVING
  const { havingExpressions, whereExpressions } = expressions.reduce(
    (acc, expr) => {
      if (havingOperators.includes(expr.operator)) {
        acc.havingExpressions.push(expr)
      } else {
        acc.whereExpressions.push(expr)
      }
      return acc
    },
    { havingExpressions: [], whereExpressions: [] }
  )

  const expressionsWithOtherData = addExpressions(whereExpressions, expressionsToAdd, 'AND' as ConditionType)
  const expressionsWithOrgs = addExpressions(expressionsWithOtherData, orgsExpressions, 'AND' as ConditionType)

  const whereQuery = getWhereQuery(expressionsWithOrgs)
  const lastParamIndex = whereQuery.params.length
  const havingQuery = getHavingQuery(havingExpressions, lastParamIndex)

  const params = [...whereQuery.params, ...havingQuery.params]

  return {
    whereQuery,
    havingQuery,
    expressionsWithOtherData,
    params,
  }
}

// ============= filters for counting after aggregation ============
const processHavingExpressions = (
  expressions: Expression[],
  handleQueryArgs: (query: string, expression: Expression, i: number) => string,
  params: Array<number | string> = []
): { query: string; params: Array<number | string> } => {
  const queryParts: string[] = []

  expressions.forEach((expression, i) => {
    let query = ''
    query = handleQueryArgs(query, expression, i)
    queryParts.push(query)
    if (i < expressions.length - 1) {
      queryParts.push(expression.conditionType)
    }
  })

  return { query: queryParts.join(' '), params }
}

const getPreHavingCountQuery = (category: string | null | undefined) => {
  const match = category.match(/"([^"]+)"\."([^"]+)"/)
  if (match) {
    const [, table, field] = match

    const preQuery = `json_array_length( COALESCE(
            json_agg(DISTINCT jsonb_build_object( 'id', "${table}".id, '${field}', ${category}))
            FILTER (WHERE "${table}".id IS NOT NULL),
            '[]' )) `
    return preQuery
  }
}

export const getHavingQuery = (expressions: Expression[], lastParamIndex: number): HavingQuery => {
  const havingParams: Array<number | string> = []
  const query = ''
  let nextParamIndex = lastParamIndex + 1

  const handleQueryArgs = (query: string, expression: Expression) => {
    const { category, operator, value } = expression

    const preCountQuery = getPreHavingCountQuery(category)

    const placeholder = `$${nextParamIndex}`

    if (operator === 'count_lt' || operator === 'count_less_than') {
      nextParamIndex++
      havingParams.push(Number(value) - 1)
    } else if (typeof value === 'string' || typeof value === 'number') {
      nextParamIndex++
      havingParams.push(Number(value))
    }

    switch (operator) {
      case 'count_gt': {
        if (!value || !validateNumeric(value)) {
          return query
        }
        return `${preCountQuery} > ${placeholder}`
      }

      case 'count_lt': {
        if (!value || !validateNumeric(value)) {
          return query
        }
        return `${preCountQuery} BETWEEN 1 AND ${placeholder}`
      }

      case 'count_is': {
        if (!value || !validateNumeric(value)) {
          return query
        }
        return `${preCountQuery} = ${placeholder}`
      }

      case 'all_of': {
        if (!Array.isArray(value) || !value.length) {
          return query
        }

        const lowerCasedValue = value.map((v) => v.toLowerCase())
        const placeholders = lowerCasedValue
          .map((_, index) => {
            const placeholder = `$${nextParamIndex + index}`
            return placeholder
          })
          .join(', ')

        havingParams.push(...lowerCasedValue)
        nextParamIndex += lowerCasedValue.length

        return `(ARRAY_AGG(DISTINCT LOWER(${category}))::text[] @> ARRAY[${placeholders}]::text[] )`
      }

      case 'count_more_than': {
        if (!value || !validateNumeric(value)) {
          return query
        }
        return `COUNT(DISTINCT ${category}) > ${placeholder}`
      }

      case 'count_less_than': {
        if (!value || !validateNumeric(value)) {
          return query
        }
        return `COUNT(DISTINCT ${category}) BETWEEN 1 AND ${placeholder}`
      }

      case 'count_equals': {
        if (!value || !validateNumeric(value)) {
          return query
        }
        return `COUNT(DISTINCT ${category}) = ${placeholder}`
      }

      default: {
        throw new Error(`Unknown operator supplied to handleQueryArgs, operator: ${operator}`)
      }
    }
  }

  if (!expressions.length) {
    return { query, params: havingParams }
  } else {
    const havingSqlAndParams = processHavingExpressions(expressions, handleQueryArgs, havingParams)
    let formattedHavingQuery = havingSqlAndParams.query.trim()

    if (formattedHavingQuery.length) {
      formattedHavingQuery = `HAVING ${formattedHavingQuery}`
    }

    return { query: formattedHavingQuery, params: havingSqlAndParams.params }
  }
}

export const getWhereQueryForAwsAthena = (expressions: Expression[]): WhereQuery => {
  const params = []
  const query = ''

  const handleQueryArgs = (query: string, expression: Expression, i: number) => {
    const { category, operator, value, conditionType } = expression
    const condType = i === 0 ? '' : conditionType || ''
    switch (operator) {
      case '=':
      case '==':
      case 'equals':
        params.push(value)
        return `${query} ${condType} ${category} = $${params.length}`
      case 'is': {
        if (value === 'unknown' || value === null) {
          return `${query} ${condType} ${category} IS NULL`
        } else {
          params.push(value)
          return `${query} ${condType} ${category} = $${params.length}`
        }
      }
      case 'isOn': {
        const date = DateTime.fromISO(value as string)
          .startOf('day')
          .toFormat('yyyy-MM-dd HH:mm:ss')
        const nextDay = DateTime.fromISO(value as string)
          .plus({ days: 1 })
          .startOf('day')
          .toFormat('yyyy-MM-dd HH:mm:ss')
        params.push(date)
        return `${query} ${condType} ${category} BETWEEN CAST($${params.length} AS TIMESTAMP) AND CAST('${nextDay}' AS TIMESTAMP)`
      }
      case 'isNotOn': {
        const date = DateTime.fromISO(value as string)
          .startOf('day')
          .toFormat('yyyy-MM-dd HH:mm:ss')
        const nextDay = DateTime.fromISO(value as string)
          .plus({ days: 1 })
          .startOf('day')
          .toFormat('yyyy-MM-dd HH:mm:ss')
        params.push(date)
        return `${query} ${condType} (${category} < CAST($${params.length} AS TIMESTAMP) OR ${category} >= CAST('${nextDay}' AS TIMESTAMP))`
      }
      case 'isInCurrentCalendarYear': {
        const currentYear = DateTime.now().year
        return `${query} ${condType} EXTRACT(YEAR FROM ${category}) = ${currentYear}`
      }
      case 'isNotInCurrentCalendarYear': {
        const currentYear = DateTime.now().year
        return `${query} ${condType} (EXTRACT(YEAR FROM ${category}) != ${currentYear} OR ${category} IS NULL)`
      }
      case 'doesNotEqual':
      case 'not':
      case '!=':
        params.push(value)
        return `${query} ${condType} ${category} != $${params.length}`
      case 'isAnyOf':
      case 'in': {
        if (!value || !Array.isArray(value) || !value.length) {
          return query
        }
        const argsArrIn = []
        value.forEach((val) => {
          params.push(val)
          argsArrIn.push(`$${params.length}`)
        })
        return `${query} ${condType} ${category} IN (${argsArrIn.join(',')})`
      }
      case 'not_in': {
        if (!value || !Array.isArray(value) || !value.length) {
          return query
        }
        const argsArrNotIn = []
        value.forEach((val) => {
          params.push(val)
          argsArrNotIn.push(`$${params.length}`)
        })
        return `${query} ${condType} ${category} NOT IN (${argsArrNotIn.join(',')})`
      }
      case '<':
      case 'before':
      case 'lt':
      case '&lt;': {
        const date = DateTime.fromISO(value as string)
          .startOf('day')
          .toFormat('yyyy-MM-dd HH:mm:ss')
        params.push(date)
        return `${query} ${condType} (${category} IS NOT NULL AND ${category} < CAST($${params.length} AS TIMESTAMP))`
      }
      case '<_days_ago':
      case 'lt_days_ago':
      case '&lt;_days_ago': {
        if (!value || !validateNumeric(value)) {
          return query
        }
        const date = calculateDateWithOffset(Number(value), 'subtract', 'days')
        params.push(date)
        return `${query} ${condType} (${category} IS NOT NULL AND ${category} > Date($${params.length}))`
      }
      case '<_days_in_future':
      case 'lt_days_in_future':
      case '&lt;_days_in_future': {
        if (!value || !validateNumeric(value)) {
          return query
        }
        const date = calculateDateWithOffset(Number(value), 'add', 'days')
        params.push(date)
        return `${query} ${condType} (${category} IS NOT NULL AND ${category} < Date($${params.length}))`
      }
      case '<=':
      case 'onOrBefore':
      case 'lte':
      case '&lt;=': {
        const date = DateTime.fromISO(value as string)
          .startOf('day')
          .toFormat('yyyy-MM-dd HH:mm:ss')
        params.push(date)
        return `${query} ${condType} (${category} IS NOT NULL AND ${category} <= CAST($${params.length} AS TIMESTAMP))`
      }
      case '>':
      case 'after':
      case 'gt':
      case '&gt;': {
        const date = DateTime.fromISO(value as string)
          .startOf('day')
          .toFormat('yyyy-MM-dd HH:mm:ss')
        params.push(date)
        return `${query} ${condType} (${category} IS NOT NULL AND ${category} > CAST($${params.length} AS TIMESTAMP))`
      }
      case '>=':
      case 'onOrAfter':
      case 'gte':
      case '&gt;=': {
        const date = DateTime.fromISO(value as string)
          .startOf('day')
          .toFormat('yyyy-MM-dd HH:mm:ss')
        params.push(date)
        return `${query} ${condType} (${category} IS NOT NULL AND ${category} >= CAST($${params.length} AS TIMESTAMP))`
      }
      case '>_days_ago':
      case 'gt_days_ago':
      case '&gt;_days_ago': {
        if (!value || !validateNumeric(value)) {
          return query
        }
        const date = calculateDateWithOffset(Number(value), 'subtract', 'days')
        params.push(date)
        return `${query} ${condType} (${category} IS NOT NULL AND ${category} < Date($${params.length}))`
      }
      case '>_days_in_future':
      case 'gt_days_in_future':
      case '&gt;_days_in_future': {
        if (!value || !validateNumeric(value)) {
          return query
        }
        const date = calculateDateWithOffset(Number(value), 'add', 'days')
        params.push(date)
        return `${query} ${condType} (${category} IS NOT NULL AND ${category} > Date($${params.length}))`
      }
      case 'contains':
        params.push(`%${value}%`)
        return `${query} ${condType} LOWER(${category}) LIKE LOWER($${params.length})`
      case 'doesNotContain':
      case 'not_contains':
        params.push(`%${value}%`)
        return `${query} ${condType} LOWER(${category}) NOT LIKE LOWER($${params.length})`
      case 'startsWith':
      case 'starts_with':
        params.push(`${value}%`)
        return `${query} ${condType} LOWER(${category}) LIKE LOWER($${params.length})`
      case 'not_starts_with':
        params.push(`${value}%`)
        return `${query} ${condType} LOWER(${category}) NOT LIKE LOWER($${params.length})`
      case 'endsWith':
      case 'ends_with':
        params.push(`%${value}`)
        return `${query} ${condType} LOWER(${category}) LIKE LOWER($${params.length})`
      case 'not_ends_with':
        params.push(`%${value}`)
        return `${query} ${condType} LOWER(${category})  NOT LIKE LOWER($${params.length})`
      case 'isEmpty':
        return `${query} ${condType} ${category} IS NULL`
      case 'isNotEmpty':
        return `${query} ${condType} ${category} IS NOT NULL`
      case '@>':
      case 'not_contains_or_empty':
        params.push(`%${value}%`)
        return `${query} ${condType} (LOWER(${category}) NOT LIKE LOWER($${params.length}) OR ${category} IS NULL)`
      case 'before_or_empty':
      case '<_or_empty':
      case '&lt;_or_empty':
      case 'lt_or_empty': {
        const date = DateTime.fromISO(value as string)
          .endOf('day')
          .toFormat('yyyy-MM-dd')
        params.push(date)
        return `${query} ${condType} (${category} < Date($${params.length}) OR ${category} IS NULL)`
      }
      case 'onOrBefore_or_empty':
      case '<=_or_empty':
      case 'lte_or_empty':
      case '&lt;=_or_empty': {
        const date = DateTime.fromISO(value as string)
          .endOf('day')
          .toFormat('yyyy-MM-dd HH:mm:ss')
        params.push(date)
        return `${query} ${condType} (${category} <= CAST($${params.length} AS TIMESTAMP) OR ${category} IS NULL)`
      }
      case 'after_or_empty':
      case '>_or_empty':
      case 'gt_or_empty':
      case '&gt;_or_empty': {
        const date = DateTime.fromISO(value as string)
          .startOf('day')
          .toFormat("yyyy-MM-dd'T'HH:mm:ss")
        params.push(date)
        return `${query} ${condType} (${category} > Date($${params.length}) OR ${category} IS NULL)`
      }
      case 'onOrAfter_or_empty':
      case '>=_or_empty':
      case '&gt;=_or_empty':
      case 'gte_or_empty': {
        const date = DateTime.fromISO(value as string)
          .startOf('day')
          .toFormat('yyyy-MM-dd HH:mm:ss')
        params.push(date)
        return `${query} ${condType} (${category} >= CAST($${params.length} AS TIMESTAMP) OR ${category} IS NULL)`
      }
      case 'true_or_empty':
        return `${query} ${condType} (${category} IS NULL OR ${category} = TRUE)`
      case 'false_or_empty':
        return `${query} ${condType} (${category} IS NULL OR ${category} = FALSE)`
      case '<_days_ago_or_empty':
      case 'lt_days_ago_or_empty':
      case '&lt;_days_ago_or_empty': {
        if (!value || !validateNumeric(value)) {
          return query
        }
        const date = calculateDateWithOffset(Number(value), 'subtract', 'days')
        params.push(date)
        return `${query} ${condType} (${category} > Date($${params.length}) OR ${category} IS NULL)`
      }
      case '>_days_ago_or_empty':
      case 'gt_days_ago_or_empty':
      case '&gt;_days_ago_or_empty': {
        if (!value || !validateNumeric(value)) {
          return query
        }
        const date = calculateDateWithOffset(Number(value), 'subtract', 'days')
        params.push(date)
        return `${query} ${condType} (${category} < Date($${params.length}) OR ${category} IS NULL)`
      }
      case '<_days_in_future_or_empty':
      case '&lt;_days_in_future_or_empty':
      case 'lt_days_in_future_or_empty': {
        if (!value || !validateNumeric(value)) {
          return query
        }
        const date = calculateDateWithOffset(Number(value), 'add', 'days')
        params.push(date)
        return `${query} ${condType} (${category} < Date($${params.length}) OR ${category} IS NULL)`
      }
      case '>_days_in_future_or_empty':
      case '&gt;_days_in_future_or_empty':
      case 'gt_days_in_future_or_empty': {
        if (!value || !validateNumeric(value)) {
          return query
        }
        const date = calculateDateWithOffset(Number(value), 'add', 'days')
        params.push(date)
        return `${query} ${condType} (${category} > Date($${params.length}) OR ${category} IS NULL)`
      }
      default: {
        throw new Error(`Unknown operator supplied to handleQueryArgs, operator: ${operator}`)
      }
    }
  }

  if (!expressions.length) {
    return { query, params }
  } else {
    const whereSqlAndParams = traverseExpressionTree(query, params, expressions, handleQueryArgs)
    let formattedWhereQuery = whereSqlAndParams.query.trim()

    formattedWhereQuery = formattedWhereQuery
      .replace('AND () AND ()', '')
      .replace('AND ()', '')
      .replace('AND (() )', '')
      .replace('OR ()', '')
      .replace('OR (() )', '')
      .replace('( AND', '(')
      .replace('( OR', '(')
      .replace('(AND', '(')
      .replace('(OR', '(')
      .replace('AND)', ')')
      .replace('OR)', ')')
      .replace('AND )', ')')
      .replace('OR )', ')')
      .replace('()', '')
      .replace('OR ( )', '')
      .replace('AND ( )', '')
      .replace(/^\s*(AND|OR)\s+/i, '')

    if (formattedWhereQuery.endsWith('AND')) {
      formattedWhereQuery = formattedWhereQuery.substring(0, formattedWhereQuery.length - 3)
    }
    if (formattedWhereQuery.endsWith('OR')) {
      formattedWhereQuery = formattedWhereQuery.substring(0, formattedWhereQuery.length - 2)
    }
    if (formattedWhereQuery.length) {
      formattedWhereQuery = `WHERE ${formattedWhereQuery}`
    }
    return { query: formattedWhereQuery, params: whereSqlAndParams.params }
  }
}

export const combineQueryWithParams = (query: string, params: any[]): string => {
  return query.replace(/\$(\d+)/g, (_, index) => {
    const param = params[Number(index) - 1] // $1 = params[0]
    return typeof param === 'string' ? `'${param.replace(/'/g, "''")}'` : param
  })
}
