import type { MaturityRating, SubscriptionTier } from '@/types/ott'

const MATURITY_ORDER: Record<MaturityRating, number> = {
  G: 0,
  PG: 1,
  PG13: 2,
  R: 3,
}

const TIER_ORDER: Record<SubscriptionTier, number> = {
  FREE: 0,
  PLUS: 1,
  CINEMA: 2,
}

export const isMaturityAllowed = (
  contentRating: MaturityRating,
  profileMaxRating: MaturityRating,
): boolean => {
  return MATURITY_ORDER[contentRating] <= MATURITY_ORDER[profileMaxRating]
}

export const allowedMaturitiesFor = (maxRating: MaturityRating): MaturityRating[] => {
  const maxRank = MATURITY_ORDER[maxRating]
  return (Object.keys(MATURITY_ORDER) as MaturityRating[]).filter(
    (rating) => MATURITY_ORDER[rating] <= maxRank,
  )
}

export const isTierEntitled = (
  userTier: SubscriptionTier,
  requiredTier: SubscriptionTier,
): boolean => {
  return TIER_ORDER[userTier] >= TIER_ORDER[requiredTier]
}

export const formatMaturityBadge = (rating: MaturityRating): string => {
  if (rating === 'PG13') return 'PG-13'
  return rating
}

export const formatRuntime = (seconds: number): string => {
  const totalMinutes = Math.max(1, Math.round(seconds / 60))
  if (totalMinutes < 60) return `${totalMinutes}m`
  const hours = Math.floor(totalMinutes / 60)
  const mins = totalMinutes % 60
  return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`
}
