"use client";

import { useEffect, useState } from "react";
import { useT } from "@/components/Language";

function TimeCard({ children }) {
  const t = useT();

  return (
    <div className="flex items-center justify-center">
      <div className="rounded-lg bg-slate-800 p-4 shadow-lg">
        <div className="text-xl font-semibold text-yellow-400">
          <span className="me-2">
            {t("Current time:")}
          </span>

          <span className="font-mono">
            {children}
          </span>
        </div>
      </div>
    </div>
  );
}

export default function CurrentTime() {
  const t = useT();
  const [time, setTime] = useState(null);

  useEffect(() => {
    const updateTime = () =>
      setTime(new Date());

    const initialTimer =
      window.setTimeout(updateTime, 0);

    const interval =
      window.setInterval(updateTime, 1000);

    return () => {
      window.clearTimeout(initialTimer);
      window.clearInterval(interval);
    };
  }, []);

  if (!time) {
    return <TimeCard>--:--:--</TimeCard>;
  }

  return (
    <TimeCard>
      {time.toLocaleTimeString(t.locale, {
        hour: "2-digit",
        minute: "2-digit",
        second: "2-digit",
        hour12: false,
      })}
    </TimeCard>
  );
}