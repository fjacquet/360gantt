import type { ParsedAsset, RawAsset } from '@/types/asset'
import { parseContractDate, parseInstallBaseAge } from './dateParser'
import { type FieldMap, HARDWARE_VALUES } from './headerResolver'

/**
 * Convert a raw CSV row (keyed by actual headers) into a RawAsset
 * using the resolved FieldMap.
 */
export function toRawAsset(row: Record<string, string>, fieldMap: FieldMap): RawAsset {
  const get = (field: keyof FieldMap) => {
    const key = fieldMap[field]
    return (key ? (row[key] ?? '') : '').trim()
  }
  return {
    assetId: get('assetId'),
    productName: get('productName'),
    productType: get('productType'),
    installBaseAge: get('installBaseAge'),
    locationId: get('locationId'),
    locationName: get('locationName'),
    servicesStatus: get('servicesStatus'),
    contractEndDate: get('contractEndDate'),
    endOfStandardSupport: get('endOfStandardSupport'),
    city: get('city'),
    country: get('country'),
  }
}

/**
 * Returns true if the raw asset should be included in the Gantt chart:
 *  - product type is HARDWARE (any language)
 *  - has a parseable contract end date (or end of standard support)
 */
export function isHardware(raw: RawAsset): boolean {
  const typeUpper = raw.productType.toUpperCase()
  return HARDWARE_VALUES.some((v) => v.toUpperCase() === typeUpper)
}

export function isIncluded(raw: RawAsset): boolean {
  if (!isHardware(raw)) return false

  const contractEnd =
    parseContractDate(raw.contractEndDate) ?? parseContractDate(raw.endOfStandardSupport)
  return contractEnd !== null
}

/**
 * Converts a raw asset into a ParsedAsset.
 * Assumes isIncluded() has already returned true.
 */
export function toParsedAsset(raw: RawAsset, today = new Date()): ParsedAsset {
  const endOfSupport = parseContractDate(raw.endOfStandardSupport)
  const contractDate = parseContractDate(raw.contractEndDate)
  // Without a contract date, end of support only places the bar: it says nothing about coverage
  // biome-ignore lint/style/noNonNullAssertion: guaranteed by isIncluded()
  const contractEnd = contractDate ?? endOfSupport!

  const installDate = parseInstallBaseAge(raw.installBaseAge, today) ?? contractEnd

  const daysRemaining = contractDate
    ? Math.floor((contractDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24))
    : null

  const barEnd =
    daysRemaining !== null && daysRemaining < 0 ? (endOfSupport ?? contractEnd) : contractEnd

  return {
    assetId: raw.assetId,
    productName: raw.productName,
    locationId: raw.locationId,
    locationName: raw.locationName,
    city: raw.city,
    country: raw.country,
    installDate,
    contractEnd,
    daysRemaining,
    endOfSupport,
    barEnd,
  }
}

/**
 * Filter and parse an array of raw assets.
 */
export function filterAssets(raws: RawAsset[], today = new Date()): ParsedAsset[] {
  return raws.filter(isIncluded).map((r) => toParsedAsset(r, today))
}
