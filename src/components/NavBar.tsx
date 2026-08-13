"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/", emoji: "🕯️", label: "Home" },
  { href: "/question", emoji: "💬", label: "Question" },
  { href: "/notes", emoji: "💌", label: "Notes" },
  { href: "/mood", emoji: "🌤️", label: "Mood" },
  { href: "/lists", emoji: "✅", label: "Lists" },
  { href: "/habits", emoji: "🎯", label: "Habits" },
  { href: "/dates", emoji: "🌙", label: "Dates" },
  { href: "/memories", emoji: "📸", label: "Memories" },
  { href: "/settings", emoji: "⚙️", label: "Settings" },
];

export function NavBar({ unread = 0 }: { unread?: number }) {
  const pathname = usePathname();

  return (
    <nav className="sticky top-0 z-20 border-b border-line bg-bg/85 backdrop-blur">
      <ul className="mx-auto flex max-w-4xl gap-1 overflow-x-auto px-3 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {TABS.map((tab) => {
          const active = pathname === tab.href;
          return (
            <li key={tab.href}>
              <Link
                href={tab.href}
                aria-current={active ? "page" : undefined}
                className={`relative flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-sm whitespace-nowrap transition-colors ${
                  active
                    ? "bg-flame/15 font-semibold text-flame"
                    : "text-muted hover:bg-white/5 hover:text-ink"
                }`}
              >
                <span aria-hidden="true">{tab.emoji}</span>
                {tab.label}
                {tab.href === "/notes" && unread > 0 && (
                  <span className="ml-0.5 rounded-full bg-rose px-1.5 text-xs font-bold text-bg">
                    {unread}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
