// Illustration only: open hulls and inhabited below-deck rooms must not intersect the sheet.
export function previewWaterHeight(craft,draft){
  return ['canoe','kayak','rowboat','jonboat','yacht'].includes(craft)?-Math.max(draft+.1,.55):-.02;
}
