// The strip above the app on a phone: the time, then signal, wifi and battery.
export function PhoneStatusBar() {
  return (
    <div className="flex h-13 shrink-0 items-center justify-between px-12">
      <span className="text-reading-strong">9:41</span>
      <span className="flex items-center gap-1.5">
        <svg viewBox="0 0 18 12" className="h-2.75 w-4.25" fill="currentColor">
          <rect y="7.5" width="3.4" height="4.5" rx="1" />
          <rect x="4.9" y="5" width="3.4" height="7" rx="1" />
          <rect x="9.8" y="2.5" width="3.4" height="9.5" rx="1" />
          <rect x="14.6" width="3.4" height="12" rx="1" />
        </svg>
        <svg viewBox="0 0 18 13" className="h-2.75 w-3.75" fill="currentColor">
          <path d="M0.80 3.40A11.6 11.6 0 0 1 17.20 3.40L15.43 5.17A9.1 9.1 0 0 0 2.57 5.17ZM3.63 6.23A7.6 7.6 0 0 1 14.37 6.23L12.61 7.99A5.1 5.1 0 0 0 5.39 7.99ZM9 11.6L6.45 9.05A3.6 3.6 0 0 1 11.55 9.05Z" />
        </svg>
        <svg viewBox="0 0 28 13" className="h-2.75 w-5.75" fill="currentColor">
          <rect x="0.6" y="0.6" width="23.8" height="11.8" rx="3.8" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.2" />
          <rect x="2.4" y="2.4" width="20.2" height="8.2" rx="2.2" />
          <path d="M26 4.4c.9.3 1.5 1.1 1.5 2.1s-.6 1.8-1.5 2.1z" fillOpacity="0.4" />
        </svg>
      </span>
    </div>
  )
}
