import {redirect} from 'next/navigation';

// Use the separate Sync sign-in and inbox, not the Chefe account gate.
export default function ChatPage() {
  redirect('https://www.chefesubstituto.com.br/sync-publico.html?open=messages&via=jenios');
}
