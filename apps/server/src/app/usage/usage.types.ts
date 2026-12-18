export type MonthlyPeriod = {
  start: Date;
  resetsAt: Date;
};

// What a monthly cap limits: chapter finishes or new chats.
export type UsageKind = 'chapters' | 'sessions';
