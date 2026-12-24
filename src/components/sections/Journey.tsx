import { getJourneyActivity } from '@/lib/journey/fetchers';
import { JourneyClient } from './JourneyClient';

export async function Journey() {
  const data = await getJourneyActivity();
  return <JourneyClient data={data} />;
}
