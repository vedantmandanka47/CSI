import { publicMetadata } from '@/lib/site-metadata';
import CalendarPage from './calendar';

export const metadata = publicMetadata(
  '/events',
  'Event calendar | CSI GCET SB',
  'Browse upcoming and past GCET student branch events, workshops and competitions.',
);

export default CalendarPage;
