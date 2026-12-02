// Formats times in seconds for frontend
function formatTime(time: number) {
  const hours = Math.trunc(time / 3600);
  const minutes = (time % 3600) / 60;
  const seconds = time % 60;
  const formattedMinutes = `${minutes < 10 && hours > 0 ? '0' : ''}${Math.trunc(minutes)}`;
  const formattedSeconds = `${seconds < 10 ? '0' : ''}${Math.trunc(seconds)}`;
  return `${hours > 0 ? `${hours}:` : ''}${formattedMinutes}:${formattedSeconds}`;
}

export default formatTime;
