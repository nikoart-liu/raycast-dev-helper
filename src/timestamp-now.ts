import { Clipboard, showHUD } from '@raycast/api';

export default async function Command() {
  const ts = String(Math.floor(Date.now() / 1000));
  await Clipboard.copy(ts);
  await showHUD(`Timestamp ${ts} copied`);
}
