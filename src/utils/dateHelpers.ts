export const formatDateToISO = (date: Date): string => {
  return date.toISOString().split("T")[0]; // YYYY-MM-DD
};

export const getDaysBetween = (
  start: Date,
  end: Date,
  excludeSundays = true,
): Date[] => {
  const days: Date[] = [];
  const current = new Date(start);
  current.setHours(0, 0, 0, 0);
  const endDate = new Date(end);
  endDate.setHours(0, 0, 0, 0);

  while (current <= endDate) {
    if (!excludeSundays || current.getDay() !== 0) {
      days.push(new Date(current));
    }
    current.setDate(current.getDate() + 1);
  }
  return days;
};

export const getTodayISO = (): string => {
  return formatDateToISO(new Date());
};
