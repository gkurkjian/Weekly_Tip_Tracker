"use client";

import MineTipView from "./MineTipView";
import MyTipStats from "./MyTipStats";
import PeriodStats from "./PeriodStats";

// Your own page (/me): the week's tips (view only, any week back),
// week stats + last 4 weeks, then month and year totals and averages.
export default function MyStatsView({ toolbar }) {
  return (
    <MineTipView
      role="me"
      title="My tips"
      toolbar={toolbar}
      readOnly
      note="Only you can see this page · It locks after 30 minutes"
      below={({ tips, monday, todayKey, goBackWeeks }) => (
        <>
          <MyTipStats tips={tips} monday={monday} onSelectWeek={goBackWeeks} />
          <PeriodStats tips={tips} todayKey={todayKey} />
        </>
      )}
    />
  );
}
