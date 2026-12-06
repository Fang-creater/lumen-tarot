import type { CardMeaning } from '../types/card'
import { majorCards } from './majors'
import { wandsCards } from './wands'
import { cupsCards } from './cups'
import { swordsCards } from './swords'
import { pentaclesCards } from './pentacles'
import { buildDeck } from './deck'

export const DECK: CardMeaning[] = [
  ...majorCards,
  ...wandsCards,
  ...cupsCards,
  ...swordsCards,
  ...pentaclesCards,
]

export const deckIndex = buildDeck([majorCards, wandsCards, cupsCards, swordsCards, pentaclesCards])

export { majorCards, wandsCards, cupsCards, swordsCards, pentaclesCards }
