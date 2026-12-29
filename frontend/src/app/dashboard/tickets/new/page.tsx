import { redirect } from 'next/navigation';

export default function DashboardNewTicketRedirect() {
  redirect('/portal/tickets/new');
}
