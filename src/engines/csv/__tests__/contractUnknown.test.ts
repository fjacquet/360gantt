import { contractStatus } from '@/utils/colors'
import { planDeck } from '../../export/pptx/plan'
import { parseCsvToGantt } from '../pipeline'

const HEADER =
  'ASSET ID,PRODUCT NAME,PRODUCT TYPE,INSTALL BASE AGE,LOCATION ID,LOCATION NAME,SERVICES STATUS,CONTRACT END DATE,END OF STANDARD SUPPORT,CITY,COUNTRY'

// Dell exports write "Unavailable" when there is no contract
const NO_CONTRACT =
  'A002,PowerEdge R740,HARDWARE,"2yr, 3mo",LOC1,Main DC,Active,Unavailable,"June 30, 2031",Geneva,Switzerland'
const NO_DATE =
  'A003,PowerEdge R740,HARDWARE,1yr,LOC1,Main DC,Active,Unavailable,Unavailable,Geneva,Switzerland'

describe('asset without a contract end date', () => {
  const result = parseCsvToGantt(`${HEADER}\n${NO_CONTRACT}\n${NO_DATE}`)
  const asset = result.locationGroups[0]?.productGroups[0]?.assets[0]

  it('is "unknown", not on contract thanks to its end of standard support', () => {
    expect(asset?.daysRemaining).toBeNull()
    expect(contractStatus(asset?.daysRemaining ?? null)).toBe('unknown')
    expect(asset?.barEnd).toEqual(new Date(2031, 5, 30))
  })

  it('is counted apart in the deck', () => {
    const plan = planDeck(result.locationGroups)
    expect(plan.overview[0]).toMatchObject({ ok: 0, unknown: 1, total: 1 })
    expect(plan.totals.unknown).toBe(1)
  })

  it('reports the hardware assets dropped for lack of any date', () => {
    expect(result.skippedAssets).toBe(1)
  })
})
