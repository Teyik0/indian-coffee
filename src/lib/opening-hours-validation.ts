interface TimeRange {
  closesAt: string;
  opensAt: string;
}

function timeToSeconds(time: string) {
  const [hours, minutes, seconds = "0"] = time.split(":");
  return Number(hours) * 3600 + Number(minutes) * 60 + Number(seconds);
}

/** Les services sont saisis dans l'ordre où ils se déroulent. */
export function firstOverlappingService(ranges: readonly TimeRange[]) {
  for (let index = 1; index < ranges.length; index += 1) {
    const previous = ranges[index - 1];
    const current = ranges[index];
    if (
      previous &&
      current &&
      timeToSeconds(current.opensAt) < timeToSeconds(previous.closesAt)
    ) {
      return index;
    }
  }
  return null;
}
