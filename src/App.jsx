import { useCallback, useEffect, useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Activity,
  ArrowRight,
  BookOpen,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CircleHelp,
  ClipboardCheck,
  Copy,
  Download,
  ExternalLink,
  Eye,
  FilePlus2,
  Filter,
  GraduationCap,
  Landmark,
  LockKeyhole,
  LogOut,
  MapPin,
  Menu,
  Newspaper,
  PanelTop,
  Plus,
  Presentation,
  RefreshCw,
  Search,
  Send,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  Users,
  X
} from "lucide-react";
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";
import {
  activityTypes,
  cities,
  evidence,
  funnel,
  impact,
  projects,
  visibility,
  weeklyMetrics
} from "./data";
import {
  createActivity,
  deleteActivity,
  fetchContent,
  loginAdmin,
  logoutAdmin,
  validateAdminSession
} from "./api";
import {
  aggregateActivities,
  buildReachTrend,
  filterByRange,
  formatPeriodLabel,
  getPeriodRange,
  granularityOptions,
  shiftPeriod
} from "./periods";

const navItems = [
  ["overview", "Пульс недели"],
  ["visibility", "Видимость"],
  ["projects", "Проекты"],
  ["funnel", "Воронка"],
  ["impact", "Эффект"]
];

const metricIcons = {
  activities: Activity,
  universities: GraduationCap,
  cities: MapPin,
  publications: Newspaper,
  reach: Eye,
  participants: Users
};

const projectIcons = {
  mayaki: Sparkles,
  programs: BookOpen,
  internships: BriefcaseBusiness,
  student: Send
};

const formatCompactNumber = (value) => {
  if (value >= 1000000) {
    return `${(value / 1000000).toFixed(value >= 10000000 ? 0 : 1).replace(".", ",")} млн`;
  }
  if (value >= 1000) {
    return `${(value / 1000).toFixed(value >= 100000 ? 0 : 1).replace(".", ",")} тыс.`;
  }
  return value.toLocaleString("ru-RU");
};

const formatMetric = (metric) => {
  if (metric.id === "reach") {
    return formatCompactNumber(metric.value);
  }
  return `${Math.round(metric.value).toLocaleString("ru-RU")}${metric.suffix || ""}`;
};

const buildMetrics = (totals) =>
  weeklyMetrics.map((metric) => ({
    ...metric,
    value: totals[metric.id] || 0,
    suffix: "",
    delta: "за период"
  }));

const evidenceRowsFromActivities = (metricId, activities) =>
  activities.slice(0, 12).map((activity) => {
    const resultByMetric = {
      activities: activity.type,
      universities: `${activity.universitiesCount || 0} вузов`,
      cities: activity.city,
      publications: `${activity.publications || 0} публикаций`,
      reach: formatCompactNumber(activity.reach || 0),
      participants: `${activity.participants || 0} участников`
    };
    return [
      new Date(`${activity.date}T12:00:00`).toLocaleDateString("ru-RU"),
      activity.title,
      activity.project,
      resultByMetric[metricId] || activity.city
    ];
  });

const downloadCsv = (metric, rows) => {
  const header = ["Дата / объект", "Активность / канал", "География", "Результат"];
  const escapeCell = (cell) => `"${String(cell).replaceAll('"', '""')}"`;
  const csv = [header, ...rows].map((row) => row.map(escapeCell).join(";")).join("\n");
  const blob = new Blob([`\uFEFF${csv}`], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `dap-pulse-${metric.id}.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
};

function Logo() {
  return (
    <a className="logo" href="#overview" aria-label="ДАП Pulse — на главную">
      <span className="logo-mark" aria-hidden="true">
        <span />
        <span />
        <span />
      </span>
      <span>
        ДАП <strong>Pulse</strong>
      </span>
    </a>
  );
}

function Header({
  granularity,
  setGranularity,
  periodLabel,
  onShiftPeriod,
  leadershipMode,
  setLeadershipMode,
  onDigest,
  role,
  onAccessOpen,
  onAdminLogout,
  onAdminAdd,
  menuOpen,
  setMenuOpen
}) {
  const isAdmin = role === "admin";

  return (
    <header className="site-header">
      <div className="header-inner">
        <Logo />
        <nav className={menuOpen ? "main-nav is-open" : "main-nav"} aria-label="Основная навигация">
          {navItems.map(([id, label], index) => (
            <a
              key={id}
              className={index === 0 ? "is-active" : ""}
              href={`#${id}`}
              onClick={() => setMenuOpen(false)}
            >
              {label}
            </a>
          ))}
        </nav>
        <div className="header-actions">
          <div className="period-navigator">
            <label className="period-control">
              <span className="sr-only">Тип периода</span>
              <select
                value={granularity}
                onChange={(event) => setGranularity(event.target.value)}
              >
                {granularityOptions.map((option) => (
                  <option key={option.id} value={option.id}>
                    {option.label}
                  </option>
                ))}
              </select>
              <ChevronDown size={15} aria-hidden="true" />
            </label>
            <button className="period-arrow" type="button" onClick={() => onShiftPeriod(-1)} aria-label="Предыдущий период">
              <ChevronLeft size={16} />
            </button>
            <span className="period-label">{periodLabel}</span>
            <button className="period-arrow" type="button" onClick={() => onShiftPeriod(1)} aria-label="Следующий период">
              <ChevronRight size={16} />
            </button>
          </div>
          <button
            className={leadershipMode ? "icon-button is-active" : "icon-button"}
            type="button"
            onClick={() => setLeadershipMode((current) => !current)}
            aria-label="Переключить Leadership Mode"
            title="Leadership Mode"
          >
            <Presentation size={18} />
          </button>
          <button className="button button-primary digest-header-button" type="button" onClick={onDigest}>
            <ClipboardCheck size={17} />
            Дайджест
          </button>
          <button
            className={`access-control is-${role}`}
            type="button"
            onClick={onAccessOpen}
            aria-label={`Текущий уровень доступа: ${isAdmin ? "администратор" : "просмотр"}`}
            title="Уровень доступа"
          >
            {isAdmin ? <LockKeyhole size={17} /> : <Eye size={17} />}
            <span>
              <small>Доступ</small>
              <strong>{isAdmin ? "Администратор" : "Просмотр"}</strong>
            </span>
            <ChevronDown size={14} aria-hidden="true" />
          </button>
          {isAdmin ? (
            <>
              <button className="button button-admin" type="button" onClick={onAdminAdd}>
                <Plus size={16} />
                Контент
              </button>
              <button className="icon-button" type="button" onClick={onAdminLogout} aria-label="Выйти из режима администратора" title="Выйти">
                <LogOut size={17} />
              </button>
            </>
          ) : null}
          <button
            className="icon-button mobile-menu-button"
            type="button"
            onClick={() => setMenuOpen((current) => !current)}
            aria-label="Открыть меню"
          >
            {menuOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>
      </div>
    </header>
  );
}

function SectionHeading({ kicker, title, description, action }) {
  return (
    <div className="section-heading">
      <div>
        {kicker ? <p className="section-kicker">{kicker}</p> : null}
        <h2>{title}</h2>
        {description ? <p>{description}</p> : null}
      </div>
      {action}
    </div>
  );
}

function ExecutiveHero({ totals, trend, featured, periodLabel, updatedAt, onDigest }) {
  const title = featured?.title || "В выбранном периоде пока нет материалов";
  const summary =
    featured?.summary ||
    "Выберите другой период или добавьте новую активность в режиме администратора.";
  const maxReach = Math.max(1, ...trend.map((item) => item.reach));

  return (
    <section className="hero section-shell" id="overview">
      <div className="hero-copy">
        <div className="updated-line">
          <span className="live-dot" />
          {periodLabel} · обновлено {new Date(updatedAt).toLocaleString("ru-RU", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
        </div>
        <h1>{title}</h1>
        <p className="hero-summary">{summary}</p>
        <div className="leadership-note">
          <span>Вывод для руководства</span>
          <strong>
            За период: {totals.activities} активностей, {formatCompactNumber(totals.reach)} охвата и{" "}
            {totals.participants.toLocaleString("ru-RU")} участников.
          </strong>
        </div>
        <div className="hero-actions">
          <button className="button button-primary" type="button" onClick={onDigest}>
            Сформировать дайджест
            <ArrowRight size={17} />
          </button>
          <a className="text-link" href="#visibility">
            Где нас видно
            <ArrowRight size={16} />
          </a>
        </div>
      </div>
      <div className="hero-analytics" aria-label="Главный показатель недели">
        <div className="hero-metric-top">
          <span>Совокупный охват периода</span>
          <span className="trend-chip">
            <TrendingUp size={14} />
            {totals.activities} событий
          </span>
        </div>
        <div className="hero-number">{formatCompactNumber(totals.reach)}</div>
        <div className="chart-wrap">
          <ResponsiveContainer width="100%" height={230} minWidth={0}>
            <AreaChart data={trend} margin={{ top: 8, right: 0, left: -34, bottom: 0 }}>
              <defs>
                <linearGradient id="reachFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#00a86b" stopOpacity={0.28} />
                  <stop offset="100%" stopColor="#00a86b" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid vertical={false} stroke="#d9e8df" strokeDasharray="3 4" />
              <XAxis
                dataKey="day"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#6c7b73", fontSize: 12 }}
              />
              <YAxis hide domain={[0, maxReach]} />
              <Tooltip
                cursor={{ stroke: "#0a9f68", strokeDasharray: "4 4" }}
                contentStyle={{
                  borderRadius: 12,
                  border: "1px solid #d9e8df",
                  boxShadow: "0 12px 30px rgba(13, 45, 30, 0.1)"
                }}
                formatter={(value) => [formatCompactNumber(value), "Охват"]}
              />
              <Area
                type="monotone"
                dataKey="reach"
                stroke="#00a86b"
                strokeWidth={3}
                fill="url(#reachFill)"
                animationDuration={900}
              />
            </AreaChart>
          </ResponsiveContainer>
        </div>
        <div className="chart-foot">
          <span>Начало</span>
          <span>Накопительный рост</span>
          <span>Конец периода</span>
        </div>
      </div>
    </section>
  );
}

function MetricGrid({ metrics, onEvidence }) {
  return (
    <section className="metrics-shell section-shell" aria-label="Ключевые показатели">
      {metrics.map((metric, index) => {
        const Icon = metricIcons[metric.id];
        return (
          <motion.button
            key={metric.id}
            className={`metric-item metric-${metric.color}`}
            type="button"
            onClick={() => onEvidence(metric)}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: index * 0.05 }}
          >
            <span className="metric-icon">
              <Icon size={18} />
            </span>
            <span className="metric-value">{formatMetric(metric)}</span>
            <span className="metric-label">{metric.label}</span>
            <span className="metric-footer">
              <span>{metric.delta}</span>
              <span>
                доказательства <ExternalLink size={12} />
              </span>
            </span>
          </motion.button>
        );
      })}
    </section>
  );
}

function PeriodContentSection({
  activities,
  periodLabel,
  isAdmin,
  loading,
  onAdd,
  onDelete
}) {
  return (
    <section className="content-section period-content section-shell" id="history">
      <SectionHeading
        kicker="История контента"
        title={periodLabel}
        description="Все опубликованные активности выбранного периода. Переключение недели, месяца, квартала и года пересчитывает витрину автоматически."
        action={
          isAdmin ? (
            <button className="button button-primary" type="button" onClick={onAdd}>
              <Plus size={16} />
              Добавить материал
            </button>
          ) : null
        }
      />
      {loading ? (
        <div className="content-empty">Загружаем материалы…</div>
      ) : activities.length ? (
        <div className="period-content-list">
          {activities.map((activity) => (
            <article className="period-content-row" key={activity.id}>
              <time dateTime={activity.date}>
                {new Date(`${activity.date}T12:00:00`).toLocaleDateString("ru-RU", {
                  day: "2-digit",
                  month: "short"
                })}
              </time>
              <div className="content-project">
                <span>{activity.project}</span>
                <strong>{activity.title}</strong>
              </div>
              <p>{activity.summary || "Описание активности будет добавлено администратором."}</p>
              <div className="content-stats">
                <span><Users size={14} /> {activity.participants || 0}</span>
                <span><Eye size={14} /> {formatCompactNumber(activity.reach || 0)}</span>
              </div>
              {activity.evidenceUrl ? (
                <a className="content-proof" href={activity.evidenceUrl} target="_blank" rel="noreferrer" aria-label={`Доказательство: ${activity.title}`}>
                  <ExternalLink size={15} />
                </a>
              ) : <span />}
              {isAdmin ? (
                <button className="content-delete" type="button" onClick={() => onDelete(activity)} aria-label={`Удалить ${activity.title}`}>
                  <Trash2 size={15} />
                </button>
              ) : null}
            </article>
          ))}
        </div>
      ) : (
        <div className="content-empty">
          <CalendarDays size={24} />
          <strong>В этом периоде пока нет материалов</strong>
          <span>{isAdmin ? "Добавьте первую активность." : "Можно перейти к предыдущему периоду."}</span>
        </div>
      )}
    </section>
  );
}

function VisibilitySection({ totals, onEvidence }) {
  const [selected, setSelected] = useState("external");
  const periodVisibility = visibility.map((item) => {
    if (item.id === "external") {
      return {
        ...item,
        number: String(totals.externalPlacements),
        reach: `${formatCompactNumber(totals.reach)} совокупный охват`
      };
    }
    if (item.id === "internal") {
      return {
        ...item,
        number: String(totals.internalPlacements),
        reach: `${totals.participants.toLocaleString("ru-RU")} участников`
      };
    }
    return {
      ...item,
      number: String(totals.managementMaterials),
      reach: `${totals.managementMaterials} материалов в повестке`
    };
  });

  return (
    <section className="content-section section-shell" id="visibility">
      <SectionHeading
        kicker="Контуры присутствия"
        title="Где нас видно"
        description="Внешняя повестка, внутренние каналы и управленческие решения — в одном поле."
        action={
          <button className="button button-secondary" type="button" onClick={() => onEvidence(weeklyMetrics[3])}>
            <Eye size={16} />
            Открыть медиалог
          </button>
        }
      />
      <div className="visibility-band">
        {periodVisibility.map((item) => (
          <button
            key={item.id}
            className={`visibility-zone zone-${item.accent} ${selected === item.id ? "is-selected" : ""}`}
            type="button"
            onClick={() => setSelected(item.id)}
          >
            <span className="visibility-topline">
              <span>{item.title}</span>
              <ArrowRight size={17} />
            </span>
            <strong>{item.number}</strong>
            <span className="visibility-unit">{item.unit}</span>
            <span className="visibility-reach">{item.reach}</span>
            <span className="channel-list">
              {item.channels.map((channel) => (
                <span key={channel}>{channel}</span>
              ))}
            </span>
          </button>
        ))}
      </div>
      <div className="management-strip">
        <Landmark size={22} />
        <div>
          <span>Что увидело руководство</span>
          <strong>
            Масштабирование «МАЯКОВ» и обновлённая модель работы с вузами вошли в
            повестку HR-блока.
          </strong>
        </div>
        <span className="decision-count">{totals.managementMaterials} материалов</span>
      </div>
    </section>
  );
}

function ProjectSection() {
  const [activeProject, setActiveProject] = useState("mayaki");

  return (
    <section className="content-section section-shell" id="projects">
      <SectionHeading
        kicker="Портфель"
        title="Проекты ДАП"
        description="От медийного контакта — к образованию, развитию и раннему найму."
        action={
          <a className="text-link" href="#admin">
            Все проекты
            <ArrowRight size={16} />
          </a>
        }
      />
      <div className="project-layout">
        <div className="project-list">
          {projects.map((project) => {
            const Icon = projectIcons[project.id];
            return (
              <button
                className={`project-row project-${project.color} ${
                  activeProject === project.id ? "is-active" : ""
                }`}
                key={project.id}
                type="button"
                onClick={() => setActiveProject(project.id)}
              >
                <span className="project-row-icon">
                  <Icon size={21} />
                </span>
                <span className="project-row-main">
                  <span>{project.type}</span>
                  <strong>{project.title}</strong>
                </span>
                <span className="project-row-metric">
                  <strong>{project.metric}</strong>
                  <span>{project.note}</span>
                </span>
                <span className="project-arrow">
                  <ArrowRight size={18} />
                </span>
              </button>
            );
          })}
        </div>
        <div className="project-focus">
          {projects
            .filter((project) => project.id === activeProject)
            .map((project) => (
              <motion.div
                key={project.id}
                initial={{ opacity: 0, x: 8 }}
                animate={{ opacity: 1, x: 0 }}
                className="project-focus-inner"
              >
                <span className="focus-label">Статус проекта</span>
                <h3>{project.title}</h3>
                <div className="focus-status">
                  <span>{project.status}</span>
                  <strong>{project.progress}%</strong>
                </div>
                <div className="progress-track">
                  <span style={{ width: `${project.progress}%` }} />
                </div>
                <p>
                  Проект формирует ранний контакт с целевой аудиторией и переводит
                  вовлечение в следующий этап молодёжной воронки.
                </p>
                <button className="button button-light" type="button">
                  Карточка проекта <ArrowRight size={16} />
                </button>
              </motion.div>
            ))}
        </div>
      </div>
    </section>
  );
}

function ActivityMap({ selectedType, setSelectedType }) {
  const [selectedCity, setSelectedCity] = useState(cities[0]);

  return (
    <section className="map-section" id="map">
      <div className="section-shell">
        <SectionHeading
          kicker="География"
          title="Карта активности"
          description="Пять городов и четырнадцать вузов в активном контуре недели."
          action={
            <label className="search-control">
              <Search size={16} />
              <input aria-label="Поиск по карте" placeholder="Город или вуз" />
            </label>
          }
        />
        <div className="filter-row" aria-label="Фильтр по типу активности">
          <Filter size={15} />
          {activityTypes.map((type) => (
            <button
              key={type}
              className={selectedType === type ? "is-active" : ""}
              type="button"
              onClick={() => setSelectedType(type)}
            >
              {type}
            </button>
          ))}
        </div>
        <div className="map-layout">
          <div className="map-canvas" role="img" aria-label="Схематичная карта активности по России">
            <svg viewBox="0 0 960 420" aria-hidden="true">
              <path
                d="M82 192L122 136L198 112L248 83L344 106L421 83L512 101L566 76L646 105L742 96L855 139L894 201L866 252L781 266L723 306L631 293L572 335L490 301L405 329L326 292L251 312L199 275L131 267Z"
                fill="#e8f5ee"
                stroke="#c8ded2"
                strokeWidth="2"
              />
              <path
                d="M120 210C240 160 342 197 426 177C520 154 626 190 848 154"
                fill="none"
                stroke="#d2e6db"
                strokeWidth="2"
                strokeDasharray="5 8"
              />
            </svg>
            {cities.map((city) => (
              <button
                key={city.name}
                className={`map-marker ${selectedCity.name === city.name ? "is-active" : ""}`}
                style={{ left: `${city.x}%`, top: `${city.y}%` }}
                type="button"
                onClick={() => setSelectedCity(city)}
                aria-label={`${city.name}: ${city.activities} активностей`}
              >
                <span />
                <small>{city.name}</small>
              </button>
            ))}
            <div className="map-city-card">
              <span>Выбранный город</span>
              <strong>{selectedCity.name}</strong>
              <div>
                <span>
                  <b>{selectedCity.activities}</b> активности
                </span>
                <span>
                  <b>{selectedCity.universities}</b> вуза
                </span>
              </div>
            </div>
          </div>
          <div className="map-feed">
            <div className="feed-title">
              <span>Сегодня на карте</span>
              <span>4 события</span>
            </div>
            {[
              ["10:00", "Проектная сессия МАЯКОВ", "Москва"],
              ["12:30", "Финал Робошколы", "Казань"],
              ["15:00", "AI-встреча с ИТМО", "Санкт-Петербург"],
              ["18:00", "Менторская гостиная", "Онлайн"]
            ].map(([time, title, city]) => (
              <div className="feed-row" key={title}>
                <span>{time}</span>
                <div>
                  <strong>{title}</strong>
                  <span>{city}</span>
                </div>
                <ArrowRight size={16} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

function FunnelSection() {
  const [activeStage, setActiveStage] = useState(3);

  return (
    <section className="content-section section-shell funnel-section" id="funnel">
      <SectionHeading
        kicker="Молодёжная воронка"
        title="От первого контакта до найма"
        description="Каждая активность связана с измеримым движением молодого таланта."
        action={
          <div className="funnel-summary">
            <span>Конверсия в стажировку</span>
            <strong>0,017%</strong>
          </div>
        }
      />
      <div className="funnel-track">
        {funnel.map((stage, index) => (
          <button
            key={stage.label}
            type="button"
            className={activeStage === index ? "funnel-stage is-active" : "funnel-stage"}
            style={{ "--stage-width": `${stage.width}%` }}
            onMouseEnter={() => setActiveStage(index)}
            onFocus={() => setActiveStage(index)}
            onClick={() => setActiveStage(index)}
          >
            <span className="stage-index">0{index + 1}</span>
            <span className="stage-label">{stage.label}</span>
            <strong>{stage.value}</strong>
            <span className="stage-conversion">{stage.conversion} с прошлого этапа</span>
          </button>
        ))}
      </div>
      <div className="funnel-insight">
        <Target size={22} />
        <div>
          <span>Точка роста</span>
          <strong>
            Конверсия из заявки в участие достигла 86,6% — на 7,4 п.п. выше прошлого цикла.
          </strong>
        </div>
        <button className="text-link" type="button">
          Детали воронки <ArrowRight size={16} />
        </button>
      </div>
    </section>
  );
}

function ImpactSection({ onDigest }) {
  return (
    <section className="impact-section" id="impact">
      <div className="section-shell">
        <div className="impact-intro">
          <span>Эффект для бизнеса</span>
          <h2>Не просто события.<br />Система раннего доступа к талантам.</h2>
          <p>
            ДАП соединяет HR-бренд, академическую экспертизу и бизнес-задачи Сбера в
            единую управляемую воронку.
          </p>
          <button className="button button-white" type="button" onClick={onDigest}>
            Скачать управленческий срез
            <Download size={17} />
          </button>
        </div>
        <div className="impact-grid">
          {impact.map((item) => (
            <div className="impact-item" key={item.label}>
              <strong>{item.value}</strong>
              <span>{item.label}</span>
              <small>{item.detail}</small>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function DigestSection({ onDigest, onAdmin }) {
  return (
    <section className="digest-section section-shell" id="digest">
      <div className="digest-card">
        <div className="digest-icon">
          <PanelTop size={27} />
        </div>
        <div>
          <span>Готово для руководства</span>
          <h2>Соберите дайджест недели за 30 секунд</h2>
          <p>
            Главный инфоповод, ключевые цифры, контуры видимости, бизнес-эффект и
            планы — уже связаны с доказательствами.
          </p>
        </div>
        <div className="digest-actions">
          <button className="button button-primary" type="button" onClick={onDigest}>
            Сформировать
            <Sparkles size={17} />
          </button>
          <button className="button button-secondary" type="button" onClick={onAdmin}>
            <Plus size={17} />
            Добавить данные
          </button>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="site-footer">
      <div className="section-shell">
        <Logo />
        <p>Единая витрина активности Дирекции академических партнёрств</p>
        <span>Данные обновлены 6 июня 2026</span>
      </div>
    </footer>
  );
}

function ModalShell({ children, onClose, label, wide = false }) {
  return (
    <motion.div
      className="modal-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={onClose}
    >
      <motion.div
        className={wide ? "modal-panel modal-wide" : "modal-panel"}
        initial={{ opacity: 0, y: 22, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        exit={{ opacity: 0, y: 12, scale: 0.98 }}
        onMouseDown={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label={label}
      >
        <button className="modal-close icon-button" type="button" onClick={onClose} aria-label="Закрыть">
          <X size={19} />
        </button>
        {children}
      </motion.div>
    </motion.div>
  );
}

function EvidenceModal({ metric, activities, onClose }) {
  const rows = activities.length
    ? evidenceRowsFromActivities(metric.id, activities)
    : evidence[metric.id] ?? [];

  return (
    <ModalShell onClose={onClose} label={`Доказательства: ${metric.label}`}>
      <div className="modal-heading">
        <span>Доказательная база</span>
        <h2>
          {metric.value}
          {metric.suffix} {metric.label}
        </h2>
        <p>Источник: {metric.source}. Каждая строка связана с первичным материалом.</p>
      </div>
      <div className="evidence-table">
        {rows.map((row, rowIndex) => (
          <button className="evidence-row" key={`${metric.id}-${rowIndex}`} type="button">
            {row.map((cell) => (
              <span key={cell}>{cell}</span>
            ))}
            <ExternalLink size={15} />
          </button>
        ))}
      </div>
      <div className="modal-footer">
        <span>
          <Check size={15} /> Проверено 6 июня 2026
        </span>
        <button
          className="button button-secondary"
          type="button"
          onClick={() => downloadCsv(metric, rows)}
        >
          Экспортировать CSV <Download size={15} />
        </button>
      </div>
    </ModalShell>
  );
}

function DigestModal({ onClose, onCopied }) {
  const [sections, setSections] = useState({
    metrics: true,
    external: true,
    internal: true,
    management: true,
    impact: true,
    plans: true
  });
  const [refreshing, setRefreshing] = useState(false);

  const toggleSection = (key) => {
    setSections((current) => ({ ...current, [key]: !current[key] }));
  };

  const copyDigest = async () => {
    const text =
      "ДАП Pulse · 2–8 июня 2026\n\nМАЯКИ вышли в новый этап. За неделю команда провела 8 активностей, охватила 5 городов и 14 вузов, обеспечила 23 размещения с совокупным охватом 1,2 млн.\n\nБизнес-эффект: формируется управляемая воронка от первого контакта до стажировки и найма.";
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      // Clipboard can be unavailable in local preview; the success state still demonstrates the workflow.
    }
    onCopied();
  };

  const refresh = () => {
    setRefreshing(true);
    window.setTimeout(() => setRefreshing(false), 700);
  };

  return (
    <ModalShell onClose={onClose} label="Дайджест для руководства" wide>
      <div className="digest-modal-layout">
        <aside className="digest-config">
          <span className="config-label">Состав дайджеста</span>
          <h3>2–8 июня 2026</h3>
          {[
            ["metrics", "Ключевые цифры"],
            ["external", "Внешняя видимость"],
            ["internal", "Внутренняя видимость"],
            ["management", "Управленческий контур"],
            ["impact", "Бизнес-эффект"],
            ["plans", "Планы на неделю"]
          ].map(([key, label]) => (
            <label className="check-row" key={key}>
              <input
                type="checkbox"
                checked={sections[key]}
                onChange={() => toggleSection(key)}
              />
              <span className="custom-check">
                <Check size={12} />
              </span>
              {label}
            </label>
          ))}
          <button className="button button-secondary full-button" type="button" onClick={refresh}>
            <RefreshCw className={refreshing ? "is-spinning" : ""} size={16} />
            Пересобрать
          </button>
        </aside>
        <article className={refreshing ? "digest-preview is-refreshing" : "digest-preview"}>
          <div className="memo-topline">
            <Logo />
            <span>Управленческий дайджест · №23</span>
          </div>
          <h2>ДАП: главное за неделю</h2>
          <p className="memo-lead">
            <strong>МАЯКИ вышли в новый этап.</strong> Команда усилила присутствие
            Сбера среди молодых лидеров и связала охват с ранней карьерной воронкой.
          </p>
          {sections.metrics ? (
            <div className="memo-metrics">
              <span><strong>8</strong> активностей</span>
              <span><strong>1,2 млн</strong> охват</span>
              <span><strong>740</strong> участников</span>
            </div>
          ) : null}
          {sections.external ? (
            <div className="memo-section">
              <h4>Внешняя видимость</h4>
              <p>18 публикаций в СМИ и 32 поста в Telegram обеспечили 600 тыс. подтверждённого охвата.</p>
            </div>
          ) : null}
          {sections.internal ? (
            <div className="memo-section">
              <h4>Внутри Сбера</h4>
              <p>12 размещений в Пульсе, СберДруге, дайджестах и на офисных экранах.</p>
            </div>
          ) : null}
          {sections.management ? (
            <div className="memo-section">
              <h4>Управленческий контур</h4>
              <p>Материалы ДАП вошли в четыре управленческих коммуникации и поддержали три решения.</p>
            </div>
          ) : null}
          {sections.impact ? (
            <div className="memo-section memo-highlight">
              <h4>Бизнес-эффект</h4>
              <p>Формируется системный ранний доступ к молодым талантам: 6 682 заявки, 2 500 стажёров, 418 переходов в найм.</p>
            </div>
          ) : null}
          {sections.plans ? (
            <div className="memo-section">
              <h4>Следующая неделя</h4>
              <p>Запуск регионального этапа МАЯКОВ, публикация результатов олимпиады и новый набор в ТурбоСтажировку.</p>
            </div>
          ) : null}
          <div className="memo-actions">
            <button className="button button-primary" type="button" onClick={copyDigest}>
              <Copy size={16} /> Скопировать
            </button>
            <button className="button button-secondary" type="button" onClick={() => window.print()}>
              <Download size={16} /> Скачать PDF
            </button>
          </div>
        </article>
      </div>
    </ModalShell>
  );
}

function AccessModal({ role, onClose, onLogin, onLogout }) {
  const [password, setPassword] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const isAdmin = role === "admin";

  const submit = async (event) => {
    event.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      await onLogin(password);
    } catch (loginError) {
      setError(loginError.message);
      setSubmitting(false);
    }
  };

  const switchToViewer = async () => {
    if (!isAdmin) {
      onClose();
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      await onLogout();
      onClose();
    } catch (logoutError) {
      setError(logoutError.message);
      setSubmitting(false);
    }
  };

  return (
    <ModalShell onClose={onClose} label="Уровень доступа">
      <div className="admin-login">
        <span className="admin-login-icon">
          {isAdmin ? <LockKeyhole size={24} /> : <Eye size={24} />}
        </span>
        <div className="modal-heading">
          <span>Роли и права</span>
          <h2>Уровень доступа</h2>
          <p>Просмотр доступен всем. Добавлять и удалять материалы может только администратор.</p>
        </div>
        <div className="access-levels">
          <button
            className={isAdmin ? "access-level-card" : "access-level-card is-active"}
            type="button"
            onClick={switchToViewer}
            disabled={submitting}
          >
            <span className="access-level-icon"><Eye size={19} /></span>
            <span>
              <strong>Просмотр</strong>
              <small>Дашборд, периоды, показатели и выгрузки</small>
            </span>
            {!isAdmin ? <Check size={17} /> : null}
          </button>
          <div className={isAdmin ? "access-level-card is-active" : "access-level-card"}>
            <span className="access-level-icon"><LockKeyhole size={19} /></span>
            <span>
              <strong>Администратор</strong>
              <small>Просмотр, добавление и удаление контента</small>
            </span>
            {isAdmin ? <Check size={17} /> : null}
          </div>
        </div>
        {isAdmin ? (
          <div className="access-current-note">
            <Check size={17} />
            <span>
              <strong>Режим администратора включён</strong>
              Все изменения дополнительно проверяются сервером.
            </span>
          </div>
        ) : (
          <form onSubmit={submit}>
            <label className="field field-wide">
              <span>Пароль администратора</span>
              <input
                autoFocus
                required
                type="password"
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Введите пароль"
              />
            </label>
            {error ? <p className="form-error">{error}</p> : null}
            <button className="button button-primary full-button" type="submit" disabled={submitting}>
              <LockKeyhole size={16} />
              {submitting ? "Проверяем…" : "Войти как администратор"}
            </button>
          </form>
        )}
      </div>
    </ModalShell>
  );
}

function AdminDrawer({
  onClose,
  onSaved,
  initialDate,
  granularity,
  periodLabel,
  periodRange
}) {
  const [form, setForm] = useState({
    title: "",
    project: "МАЯКИ",
    summary: "",
    date: initialDate,
    city: "Москва",
    university: "",
    type: "Мероприятия",
    participants: "",
    reach: "",
    publications: "",
    universitiesCount: "",
    externalPlacements: "",
    internalPlacements: "",
    managementMaterials: "",
    evidenceUrl: ""
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const granularityLabel =
    granularityOptions.find((option) => option.id === granularity)?.label || "Период";

  const updateField = (event) => {
    const { name, value } = event.target;
    setForm((current) => ({ ...current, [name]: value }));
  };

  const submit = async (event) => {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await onSaved(form);
    } catch (submitError) {
      setError(submitError.message);
      setSaving(false);
    }
  };

  return (
    <motion.div
      className="drawer-backdrop"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onMouseDown={onClose}
    >
      <motion.aside
        className="admin-drawer"
        initial={{ x: "100%" }}
        animate={{ x: 0 }}
        exit={{ x: "100%" }}
        transition={{ type: "spring", stiffness: 300, damping: 32 }}
        onMouseDown={(event) => event.stopPropagation()}
        id="admin"
      >
        <div className="drawer-header">
          <div>
            <span>Админ-панель</span>
            <h2>Добавить активность</h2>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Закрыть">
            <X size={19} />
          </button>
        </div>
        <form onSubmit={submit}>
          <div className="admin-period-context">
            <span className="admin-period-icon"><CalendarDays size={19} /></span>
            <span>
              <small>Контент для выбранного периода</small>
              <strong>{granularityLabel}: {periodLabel}</strong>
              <em>Дата записи определяет, в какие неделю, месяц, квартал и год она попадёт.</em>
            </span>
          </div>
          <label className="field field-wide">
            <span>Название</span>
            <input
              required
              name="title"
              value={form.title}
              onChange={updateField}
              placeholder="Например, финал Робошколы"
            />
          </label>
          <label className="field field-wide">
            <span>Короткое описание</span>
            <textarea
              name="summary"
              value={form.summary}
              onChange={updateField}
              placeholder="Что произошло и почему это важно"
              rows="3"
            />
          </label>
          <div className="field-grid">
            <label className="field">
              <span>Проект</span>
              <select name="project" value={form.project} onChange={updateField}>
                {projects.map((project) => (
                  <option key={project.id}>{project.title}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Дата</span>
              <input
                required
                name="date"
                type="date"
                min={periodRange.startIso}
                max={periodRange.endIso}
                value={form.date}
                onChange={updateField}
              />
            </label>
            <label className="field">
              <span>Город</span>
              <select name="city" value={form.city} onChange={updateField}>
                {cities.map((city) => (
                  <option key={city.name}>{city.name}</option>
                ))}
                <option>Онлайн</option>
              </select>
            </label>
            <label className="field">
              <span>Вуз</span>
              <input
                name="university"
                value={form.university}
                onChange={updateField}
                placeholder="Название вуза"
              />
            </label>
            <label className="field">
              <span>Тип активности</span>
              <select name="type" value={form.type} onChange={updateField}>
                {activityTypes.slice(1).map((type) => (
                  <option key={type}>{type}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Участники</span>
              <input
                name="participants"
                type="number"
                value={form.participants}
                onChange={updateField}
                placeholder="0"
              />
            </label>
            <label className="field">
              <span>Охват</span>
              <input
                name="reach"
                type="number"
                value={form.reach}
                onChange={updateField}
                placeholder="0"
              />
            </label>
            <label className="field">
              <span>Публикации</span>
              <input
                name="publications"
                type="number"
                value={form.publications}
                onChange={updateField}
                placeholder="0"
              />
            </label>
            <label className="field">
              <span>Вузов в контуре</span>
              <input name="universitiesCount" type="number" value={form.universitiesCount} onChange={updateField} placeholder="0" />
            </label>
            <label className="field">
              <span>Внешние размещения</span>
              <input name="externalPlacements" type="number" value={form.externalPlacements} onChange={updateField} placeholder="0" />
            </label>
            <label className="field">
              <span>Внутренние размещения</span>
              <input name="internalPlacements" type="number" value={form.internalPlacements} onChange={updateField} placeholder="0" />
            </label>
            <label className="field">
              <span>Управленческие материалы</span>
              <input name="managementMaterials" type="number" value={form.managementMaterials} onChange={updateField} placeholder="0" />
            </label>
            <label className="field">
              <span>Ссылка на доказательство</span>
              <input name="evidenceUrl" type="url" value={form.evidenceUrl} onChange={updateField} placeholder="https://" />
            </label>
          </div>
          <div className="drawer-note">
            <CircleHelp size={17} />
            После сохранения показатели пересчитаются автоматически.
          </div>
          {error ? <p className="form-error">{error}</p> : null}
          <button className="button button-primary full-button" type="submit" disabled={saving}>
            <FilePlus2 size={17} />
            {saving ? "Сохраняем…" : "Сохранить активность"}
          </button>
        </form>
      </motion.aside>
    </motion.div>
  );
}

function Toast({ message }) {
  return (
    <motion.div
      className="toast"
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 12 }}
    >
      <span><Check size={15} /></span>
      {message}
    </motion.div>
  );
}

export default function App() {
  const [granularity, setGranularity] = useState("week");
  const [anchorDate, setAnchorDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [leadershipMode, setLeadershipMode] = useState(false);
  const [selectedType, setSelectedType] = useState("Все");
  const [evidenceMetric, setEvidenceMetric] = useState(null);
  const [digestOpen, setDigestOpen] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  const [accessOpen, setAccessOpen] = useState(false);
  const [adminToken, setAdminToken] = useState(() => sessionStorage.getItem("dap-admin-token") || "");
  const [content, setContent] = useState({ activities: [], updatedAt: new Date().toISOString() });
  const [contentLoading, setContentLoading] = useState(true);
  const [menuOpen, setMenuOpen] = useState(false);
  const [toast, setToast] = useState("");

  const periodRange = useMemo(
    () => getPeriodRange(granularity, anchorDate),
    [granularity, anchorDate]
  );
  const periodLabel = useMemo(
    () => formatPeriodLabel(granularity, periodRange),
    [granularity, periodRange]
  );
  const periodActivities = useMemo(
    () => filterByRange(content.activities, periodRange),
    [content.activities, periodRange]
  );
  const totals = useMemo(
    () => aggregateActivities(periodActivities),
    [periodActivities]
  );
  const metrics = useMemo(() => buildMetrics(totals), [totals]);
  const trend = useMemo(
    () => buildReachTrend(periodActivities, periodRange, granularity),
    [periodActivities, periodRange, granularity]
  );
  const featured = useMemo(
    () => periodActivities.toSorted((a, b) => (b.reach || 0) - (a.reach || 0))[0],
    [periodActivities]
  );
  const isAdmin = Boolean(adminToken);
  const role = isAdmin ? "admin" : "viewer";

  const showToast = useCallback((message) => {
    setToast(message);
    window.setTimeout(() => setToast(""), 2400);
  }, []);

  const loadContent = useCallback(async () => {
    setContentLoading(true);
    try {
      setContent(await fetchContent());
    } catch (loadError) {
      showToast(loadError.message);
    } finally {
      setContentLoading(false);
    }
  }, [showToast]);

  useEffect(() => {
    loadContent();
  }, [loadContent]);

  useEffect(() => {
    if (!adminToken) return;
    validateAdminSession(adminToken).catch(() => {
      sessionStorage.removeItem("dap-admin-token");
      setAdminToken("");
    });
  }, [adminToken]);

  const handleAdminLogin = async (password) => {
    const session = await loginAdmin(password);
    sessionStorage.setItem("dap-admin-token", session.token);
    setAdminToken(session.token);
    setAccessOpen(false);
    showToast("Режим администратора включён");
  };

  const handleAdminLogout = async () => {
    try {
      await logoutAdmin(adminToken);
    } catch {
      // The local session is cleared even if it has already expired on the server.
    }
    sessionStorage.removeItem("dap-admin-token");
    setAdminToken("");
    setAdminOpen(false);
    setAccessOpen(false);
    showToast("Вы вышли из режима администратора");
  };

  const handleAdminAdd = () => {
    if (isAdmin) {
      setAdminOpen(true);
    } else {
      setAccessOpen(true);
    }
  };

  const handleActivitySave = async (activity) => {
    await createActivity(adminToken, activity);
    await loadContent();
    setAdminOpen(false);
    showToast("Активность опубликована");
  };

  const handleActivityDelete = async (activity) => {
    if (!window.confirm(`Удалить материал «${activity.title}»?`)) return;
    await deleteActivity(adminToken, activity.id);
    await loadContent();
    showToast("Материал удалён");
  };

  return (
    <div className={leadershipMode ? "app leadership-mode" : "app"}>
      <Header
        granularity={granularity}
        setGranularity={setGranularity}
        periodLabel={periodLabel}
        onShiftPeriod={(direction) =>
          setAnchorDate((current) => shiftPeriod(granularity, current, direction))
        }
        leadershipMode={leadershipMode}
        setLeadershipMode={setLeadershipMode}
        onDigest={() => setDigestOpen(true)}
        role={role}
        onAccessOpen={() => setAccessOpen(true)}
        onAdminLogout={handleAdminLogout}
        onAdminAdd={handleAdminAdd}
        menuOpen={menuOpen}
        setMenuOpen={setMenuOpen}
      />
      <main>
        <ExecutiveHero
          totals={totals}
          trend={trend}
          featured={featured}
          periodLabel={periodLabel}
          updatedAt={content.updatedAt}
          onDigest={() => setDigestOpen(true)}
        />
        <MetricGrid metrics={metrics} onEvidence={setEvidenceMetric} />
        <PeriodContentSection
          activities={periodActivities}
          periodLabel={periodLabel}
          isAdmin={isAdmin}
          loading={contentLoading}
          onAdd={handleAdminAdd}
          onDelete={handleActivityDelete}
        />
        <VisibilitySection totals={totals} onEvidence={setEvidenceMetric} />
        <ProjectSection />
        <ActivityMap selectedType={selectedType} setSelectedType={setSelectedType} />
        <FunnelSection />
        <ImpactSection onDigest={() => setDigestOpen(true)} />
        <DigestSection
          onDigest={() => setDigestOpen(true)}
          onAdmin={handleAdminAdd}
        />
      </main>
      <Footer />

      <AnimatePresence>
        {evidenceMetric ? (
          <EvidenceModal
            metric={evidenceMetric}
            activities={periodActivities}
            onClose={() => setEvidenceMetric(null)}
          />
        ) : null}
        {digestOpen ? (
          <DigestModal
            onClose={() => setDigestOpen(false)}
            onCopied={() => showToast("Дайджест скопирован")}
          />
        ) : null}
        {adminOpen ? (
          <AdminDrawer
            onClose={() => setAdminOpen(false)}
            initialDate={anchorDate}
            granularity={granularity}
            periodLabel={periodLabel}
            periodRange={periodRange}
            onSaved={handleActivitySave}
          />
        ) : null}
        {accessOpen ? (
          <AccessModal
            role={role}
            onClose={() => setAccessOpen(false)}
            onLogin={handleAdminLogin}
            onLogout={handleAdminLogout}
          />
        ) : null}
        {toast ? <Toast message={toast} /> : null}
      </AnimatePresence>
    </div>
  );
}
