export const granularityOptions = [
  { id: "week", label: "Неделя" },
  { id: "month", label: "Месяц" },
  { id: "quarter", label: "Квартал" },
  { id: "year", label: "Год" }
];

const atNoon = (dateLike) => {
  const date = dateLike instanceof Date ? new Date(dateLike) : new Date(`${dateLike}T12:00:00`);
  date.setHours(12, 0, 0, 0);
  return date;
};

const isoDate = (date) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const endOfDay = (date) => {
  const result = new Date(date);
  result.setHours(23, 59, 59, 999);
  return result;
};

export const getPeriodRange = (granularity, anchor) => {
  const date = atNoon(anchor);
  let start;
  let end;

  if (granularity === "week") {
    const day = date.getDay() || 7;
    start = new Date(date);
    start.setDate(date.getDate() - day + 1);
    end = new Date(start);
    end.setDate(start.getDate() + 6);
  } else if (granularity === "month") {
    start = new Date(date.getFullYear(), date.getMonth(), 1, 12);
    end = new Date(date.getFullYear(), date.getMonth() + 1, 0, 12);
  } else if (granularity === "quarter") {
    const firstMonth = Math.floor(date.getMonth() / 3) * 3;
    start = new Date(date.getFullYear(), firstMonth, 1, 12);
    end = new Date(date.getFullYear(), firstMonth + 3, 0, 12);
  } else {
    start = new Date(date.getFullYear(), 0, 1, 12);
    end = new Date(date.getFullYear(), 11, 31, 12);
  }

  return {
    start,
    end: endOfDay(end),
    startIso: isoDate(start),
    endIso: isoDate(end)
  };
};

export const shiftPeriod = (granularity, anchor, direction) => {
  const date = atNoon(anchor);
  if (granularity === "week") date.setDate(date.getDate() + direction * 7);
  if (granularity === "month") date.setMonth(date.getMonth() + direction);
  if (granularity === "quarter") date.setMonth(date.getMonth() + direction * 3);
  if (granularity === "year") date.setFullYear(date.getFullYear() + direction);
  return isoDate(date);
};

const shortDate = new Intl.DateTimeFormat("ru-RU", { day: "numeric", month: "short" });
const monthYear = new Intl.DateTimeFormat("ru-RU", { month: "long", year: "numeric" });

export const formatPeriodLabel = (granularity, range) => {
  if (granularity === "week") {
    return `${shortDate.format(range.start)} — ${shortDate.format(range.end)}`;
  }
  if (granularity === "month") {
    const label = monthYear.format(range.start);
    return label.charAt(0).toUpperCase() + label.slice(1);
  }
  if (granularity === "quarter") {
    return `${Math.floor(range.start.getMonth() / 3) + 1} квартал ${range.start.getFullYear()}`;
  }
  return String(range.start.getFullYear());
};

export const filterByRange = (activities, range) =>
  activities
    .filter((activity) => activity.date >= range.startIso && activity.date <= range.endIso)
    .toSorted((a, b) => b.date.localeCompare(a.date));

export const aggregateActivities = (activities) => {
  const cities = new Set();
  const totals = activities.reduce(
    (result, activity) => {
      if (activity.city && activity.city !== "Онлайн") cities.add(activity.city);
      result.participants += Number(activity.participants) || 0;
      result.reach += Number(activity.reach) || 0;
      result.publications += Number(activity.publications) || 0;
      result.universities += Number(activity.universitiesCount) || 0;
      result.externalPlacements += Number(activity.externalPlacements) || 0;
      result.internalPlacements += Number(activity.internalPlacements) || 0;
      result.managementMaterials += Number(activity.managementMaterials) || 0;
      return result;
    },
    {
      activities: activities.length,
      participants: 0,
      reach: 0,
      publications: 0,
      universities: 0,
      externalPlacements: 0,
      internalPlacements: 0,
      managementMaterials: 0
    }
  );

  return { ...totals, cities: cities.size };
};

export const buildReachTrend = (activities, range, granularity) => {
  const bucketCount = granularity === "week" ? 7 : granularity === "month" ? 5 : 6;
  const totalDays = Math.max(
    1,
    Math.round((range.end.getTime() - range.start.getTime()) / 86400000) + 1
  );
  const buckets = Array.from({ length: bucketCount }, (_, index) => ({
    day: granularity === "week" ? ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"][index] : String(index + 1),
    reach: 0
  }));

  for (const activity of activities) {
    const offset = Math.max(
      0,
      Math.floor((atNoon(activity.date).getTime() - range.start.getTime()) / 86400000)
    );
    const index = Math.min(bucketCount - 1, Math.floor((offset / totalDays) * bucketCount));
    buckets[index].reach += Number(activity.reach) || 0;
  }

  let cumulative = 0;
  return buckets.map((bucket) => {
    cumulative += bucket.reach;
    return { ...bucket, reach: cumulative };
  });
};
