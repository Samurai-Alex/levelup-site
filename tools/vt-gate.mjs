// What makes a VT day worth a full (costly) routine: a new installer, a changed set of flagged engines, or a flag without a complaint.
export const gateSnapshot = st => ({hash: st.hash, clean: st.clean, flagged: Object.keys(st.flagged).sort()});

export function gateDiff(prev, st) {
  if (!prev) return 'first run';
  const cur = gateSnapshot(st), out = [];
  if (prev.hash !== cur.hash) out.push('new installer');
  else {
    const added = cur.flagged.filter(k => !prev.flagged.includes(k)), removed = prev.flagged.filter(k => !cur.flagged.includes(k));
    if (added.length) out.push('added ' + added.join(','));
    if (removed.length) out.push('removed ' + removed.join(','));
    if (prev.clean !== cur.clean) out.push(cur.clean ? 'now clean' : 'no longer clean');
  }
  const open = cur.flagged.filter(k => !st.complained?.[k]);
  if (open.length) out.push('no complaint: ' + open.join(','));
  return out.join('; ');
}
