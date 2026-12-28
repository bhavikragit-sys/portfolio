import { NextResponse } from 'next/server';
import { getJourneyActivity } from '@/lib/journey/fetchers';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const data = await getJourneyActivity();
    return NextResponse.json(data, {
      status: 200,
      headers: {
        'Cache-Control': 's-maxage=60, stale-while-revalidate=300',
      },
    });
  } catch {
    return NextResponse.json(
      { error: 'Failed to refresh activity data.' },
      {
        status: 500,
        headers: {
          'Cache-Control': 'no-store',
        },
      }
    );
  }
}
