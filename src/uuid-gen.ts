import { Clipboard, showHUD } from '@raycast/api';
import { randomUUID } from 'crypto';

export default async function Command() {
  const uuid = randomUUID();
  await Clipboard.copy(uuid);
  await showHUD('UUID copied to clipboard');
}
