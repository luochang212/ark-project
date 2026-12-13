import { useLayoutEffect, useState } from "react";
import { GhostText, Hatch } from "@endfield-ui/react";
import {
  ClipboardList,
  ChartNoAxesColumn,
  BookOpen,
  House,
  Utensils,
  HardDrive,
  Sun,
  Moon,
} from "lucide-react";

const pages = [
  ["采购清单", "Inventory", ClipboardList],
  ["营养分析", "Nutrition", ChartNoAxesColumn],
  ["生存指南", "Field guide", BookOpen],
  ["居家盘点", "Household", House],
  ["每日餐单", "Meal plan", Utensils],
] as const;
const order = [0, 1, 4, 2, 3];
const themeKey = "ark-theme";
function readTheme() {
  try {
    return localStorage.getItem(themeKey) === "dark";
  } catch {
    return false;
  }
}
export function AppHeader({
  tab,
  open,
  status,
}: {
  tab: number;
  open: (index: number) => void;
  status: string;
}) {
  const [dark, toggle] = useState(readTheme);
  useLayoutEffect(() => {
    const theme = dark ? "dark" : "light";
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(themeKey, theme);
    } catch {
      /* Private browsing can disable storage. */
    }
  }, [dark]);
  return (
    <header className="mast">
      <div className="wrap bar">
        <strong>
          <svg width="30" height="30" viewBox="0 0 40 40" aria-hidden="true">
            <path d="M0 0H32L40 8V40H0Z" fill="var(--ef-action)" />
            <path d="M5 29 17 9l4 7-3 5-1-3-6 11zm10 0L26 11l10 18h-6l-4-8-5 8z" fill="#191919" />
          </svg>
          <span>方舟储备</span>
        </strong>
        <nav aria-label="主导航">
          {order.map((index) => {
            const [title, , Icon] = pages[index];
            return (
              <button
                key={title}
                aria-current={index === tab ? "page" : undefined}
                className={index === tab ? "sel" : ""}
                onClick={() => open(index)}
              >
                <Icon strokeWidth={1.6} />
                {title}
              </button>
            );
          })}
        </nav>
        <small>
          <HardDrive />
          {status}
        </small>
        <button
          className="theme-toggle"
          title={dark ? "切换亮色" : "切换暗色"}
          aria-label={dark ? "切换亮色" : "切换暗色"}
          onClick={() => toggle(!dark)}
        >
          {dark ? <Sun /> : <Moon />}
        </button>
      </div>
    </header>
  );
}
export function Title({ tab }: { tab: number }) {
  const [title, latin] = pages[tab];
  return (
    <div className="screen-title">
      <GhostText variant="outline" className="folio">
        0{order.indexOf(tab) + 1}
      </GhostText>
      <div className="page-label">
        <small>{latin}</small>
        <h1>{tab === 0 ? "物资采购清单" : title}</h1>
      </div>
      <Hatch className="heading-hatch" density="fine" />
    </div>
  );
}
