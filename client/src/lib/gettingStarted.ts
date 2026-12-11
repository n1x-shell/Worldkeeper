/** Getting started steps the app sees done for itself (1.1.27, firstrun-15): the card is in components/GettingStarted. */
import { api } from './api';

const ticked = new Set<string>();
/** A step done (the peek opened, a map opened), said once a window and quietly: nothing is shown if it cannot be said. */
export function tickStep(key: 'peek' | 'map') {
  if (ticked.has(key)) return;
  ticked.add(key);
  void api.put('/api/getting-started', { tick: key }).catch(() => undefined);
}
