import cargo from "./cargo.svg";
import { useState, useRef } from "react";
import { Tag, Viewfinder } from "@endfield-ui/react";
import {
  Search,
  LayoutGrid,
  Wheat,
  Droplets,
  BriefcaseMedical,
  Bath,
  Backpack,
  Headphones,
  House,
  ChevronRight,
  SlidersHorizontal,
  ArrowRight,
  ChevronDown,
} from "lucide-react";
import type { Item } from "./model";
import { catalog, groups, type calculate, type ledger } from "./planner";
const icons = [LayoutGrid, Wheat, Droplets, BriefcaseMedical, Bath, Backpack, Headphones, House];
const group = (i: Item, c: number) => !c || groups[c].includes(i.cat);

type Props = {
  plan: ReturnType<typeof calculate>;
  inventory: ReturnType<typeof ledger>;
  toggle: (i: Item, checked: boolean) => void;
  show: (item: Item) => void;
  adjust: () => void;
  go: (tab: number) => void;
};
export function Inventory({ plan, inventory, toggle, show, adjust, go }: Props) {
  const [cat, choose] = useState(0),
    [q, search] = useState(""),
    [filter, filterBy] = useState(0);
  const { active, need, p, water } = plan;
  const { have, missing } = inventory;
  const workspace = useRef<HTMLDivElement>(null);
  const query = q.trim();
  const matches = (query ? catalog : active).filter(
    (i) =>
      (i.name + i.spec + i.cat + i.note).includes(query) &&
      (!filter || (filter === 1 ? missing(i) : need(i) && !missing(i))),
  );
  const rows = matches.filter((i) => group(i, cat));
  return (
    <div className="workspace" ref={workspace}>
      <aside>
        <section>
          <h3>
            物资分类 <span>INDEX</span>
          </h3>
          {groups.map(([g], j) => {
            const I = icons[j];
            return (
              <button
                key={g}
                aria-pressed={cat === j}
                className={cat === j ? "current" : ""}
                onClick={() => {
                  const panel = workspace.current!;
                  if (panel.getBoundingClientRect().top < 0)
                    panel.scrollIntoView({ block: "start" });
                  choose(j);
                }}
              >
                <I />
                {g}
                <small>{matches.filter((i) => group(i, j)).length}</small>
              </button>
            );
          })}
        </section>
        <section className="summary">
          <Viewfinder size="sm" className="cargo" data-theme="dark">
            <img src={cargo} alt="" />
            <span>SUPPLY</span>
          </Viewfinder>
          <dl>
            <div>
              <dt>日均热量 / 人</dt>
              <dd>{p.kcal} kcal</dd>
            </div>
            <div>
              <dt>安全水折算</dt>
              <dd>{water} L</dd>
            </div>
          </dl>
          <button onClick={() => adjust()}>
            替换与配比 <ArrowRight />
          </button>
          <button onClick={() => go(4)}>
            查看每日餐单 <ArrowRight />
          </button>
          <button onClick={() => go(2)}>
            查看运输建议 <ArrowRight />
          </button>
        </section>
      </aside>
      <section className="list">
        <div className="toolbar">
          <h2>
            {groups[cat][0]}
            <small>{rows.length} 项</small>
          </h2>
          <div className="search">
            <Search />
            <input
              type="search"
              aria-label="搜索所有情境物资"
              placeholder="搜索物资…"
              value={q}
              onChange={(e) => {
                search(e.target.value);
                choose(0);
              }}
            />
          </div>
          <div className="select">
            <SlidersHorizontal />
            <select
              aria-label="采购状态"
              value={filter}
              onChange={(e) => filterBy(+e.target.value)}
            >
              <option value="0">全部状态</option>
              <option value="1">待采购</option>
              <option value="2">已备齐</option>
            </select>
            <ChevronDown />
          </div>
        </div>
        <div className="row labels">
          <span className="col-index">编号</span>
          <span>物资名称</span>
          <span className="spec">包装规格</span>
          <span className="category">分类</span>
          <span>需求</span>
          <span>已有</span>
          <span>待采购</span>
          <span className="priority">优先级</span>
        </div>
        {rows.map((i) => (
          <div className={"row line " + (!missing(i) && need(i) ? "done" : "")} key={i.id}>
            <label className="mark">
              <span>{String(catalog.indexOf(i) + 1).padStart(3, "0")}</span>
              <input
                type="checkbox"
                aria-label={i.name + "备齐"}
                disabled={!need(i)}
                checked={!!need(i) && !missing(i)}
                onChange={(e) => toggle(i, e.target.checked)}
              />
            </label>
            <button onClick={() => show(i)}>
              <span>
                {i.name}
                <small>{i.spec}</small>
              </span>
              <span className="spec">{i.spec}</span>
              <span className="category">{i.cat}</span>
              <span>
                {need(i)} {i.unit}
              </span>
              <span>
                {have(i)} {i.unit}
              </span>
              <span className="shortage">
                {missing(i)} {i.unit}
              </span>
              <span className="priority">
                <Tag size="sm" variant={i.extra || !need(i) ? "outline" : "muted"}>
                  {!need(i) ? "未列入" : i.extra ? "改善" : "必要"}
                </Tag>
              </span>
              <ChevronRight />
            </button>
          </div>
        ))}
        {!rows.length && (
          <p>
            没有符合条件的物资。
            <button
              onClick={() => {
                search("");
                choose(0);
                filterBy(0);
              }}
            >
              显示全部
            </button>
          </p>
        )}
      </section>
    </div>
  );
}
