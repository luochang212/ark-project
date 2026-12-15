import { useLayoutEffect, useState } from "react";
import { GhostText, Hatch } from "@endfield-ui/react";
import {
  ArrowUpRight,
  ClipboardList,
  ChartNoAxesColumn,
  BookOpen,
  House,
  Utensils,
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
  const [dark, setDark] = useState(readTheme);
  const nextThemeLabel = dark ? "切换亮色" : "切换暗色";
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
          <svg viewBox="5 9 31 20" aria-hidden="true">
            <path d="M5 29 17 9l4 7-3 5-1-3-6 11zm10 0L26 11l10 18h-6l-4-8-5 8z" />
          </svg>
          <span>方舟计划</span>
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
        {status && <small role="alert">{status}</small>}
        <a
          className="repo-link"
          href="https://github.com/luochang212/ark-project"
          target="_blank"
          rel="noopener noreferrer"
          aria-label="在新标签页打开方舟计划 GitHub 仓库"
        >
          <span>GITHUB</span> <ArrowUpRight aria-hidden="true" />
          <svg className="github-mark" aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
            <path d="M12 0C5.374 0 0 5.373 0 12c0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.604-2.665-.305-5.467-1.334-5.467-5.931 0-1.311.469-2.381 1.236-3.221-.124-.303-.535-1.524.117-3.176 0 0 1.008-.322 3.301 1.23A11.509 11.509 0 0 1 12 5.803c1.02.005 2.047.138 3.006.404 2.291-1.552 3.297-1.23 3.297-1.23.653 1.653.242 2.874.118 3.176.77.84 1.235 1.911 1.235 3.221 0 4.609-2.807 5.624-5.479 5.921.43.372.823 1.102.823 2.222v3.293c0 .319.192.694.801.576C20.566 21.797 24 17.3 24 12c0-6.627-5.373-12-12-12z" />
          </svg>
        </a>
        <button
          className="mobile-theme"
          title={nextThemeLabel}
          aria-label={nextThemeLabel}
          onClick={() => setDark((value) => !value)}
        >
          {dark ? <Sun /> : <Moon />}
        </button>
        <div className="theme-toggle" role="group" aria-label="界面主题">
          <button
            title="切换亮色"
            aria-label="切换亮色"
            aria-pressed={!dark}
            onClick={() => setDark(false)}
          >
            <Sun />
          </button>
          <button
            title="切换暗色"
            aria-label="切换暗色"
            aria-pressed={dark}
            onClick={() => setDark(true)}
          >
            <Moon />
          </button>
        </div>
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
