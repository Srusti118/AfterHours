import { Suspense } from 'react'
import type { Metadata } from 'next'
import { StorefrontContent, StorefrontSkeleton } from '@/components/Storefront'

export const metadata: Metadata = {
  title: 'Browse | AfterHours',
}

interface BrowsePageProps {
  searchParams: Promise<{ tab?: string }>
}

const BrowseContent = async ({ searchParams }: BrowsePageProps) => {
  const { tab } = await searchParams
  return <StorefrontContent tab={tab} />
}

export default function BrowsePage(props: BrowsePageProps) {
  return (
    <Suspense fallback={<StorefrontSkeleton />}>
      <BrowseContent searchParams={props.searchParams} />
    </Suspense>
  )
}
