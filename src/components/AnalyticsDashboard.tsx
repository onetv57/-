import { useState } from 'react';
import { BarChart3, Globe2, Share2, TrendingUp, Users } from 'lucide-react';
import { ANALYTICS_REGIONAL, ANALYTICS_SERIES } from '../data/initialChannelData';
import { AnalyticsTimeframe, InterfaceIdentity, VideoItem } from '../types/channel';
import {
  getButtonRadiusClass,
  getIdentityInlineStyle,
  getRadiusClass,
  getSurfaceClasses,
} from '../utils/identityStyles';

interface AnalyticsDashboardProps {
  videos: VideoItem[];
  viewerCount: number;
  shareCount: number;
  notificationsSentCount: number;
  identity: InterfaceIdentity;
}

const TIMEFRAMES: { id: AnalyticsTimeframe; label: string }[] = [
  { id: '1h', label: 'آخر ساعة' },
  { id: '24h', label: 'اليوم' },
  { id: '7d', label: '7 أيام' },
  { id: '30d', label: '30 يوماً' },
];

const QUALITY_BREAKDOWN = [
  { label: '1080p Full HD', share: 48 },
  { label: '720p HD', share: 31 },
  { label: '480p SD', share: 14 },
  { label: '360p توفير البيانات', share: 7 },
];

export function AnalyticsDashboard({
  videos,
  viewerCount,
  shareCount,
  notificationsSentCount,
  identity,
}: AnalyticsDashboardProps) {
  const [timeframe, setTimeframe] = useState<AnalyticsTimeframe>('24h');
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const series = ANALYTICS_SERIES[timeframe];
  const regional = ANALYTICS_REGIONAL[timeframe];

  const totalViews =
    timeframe === '1h'
      ? 4820 + viewerCount
      : timeframe === '24h'
      ? 24680 + viewerCount
      : timeframe === '7d'
      ? 126500 + viewerCount
      : 327900 + viewerCount;

  const avgWatchMinutes =
    timeframe === '1h' ? '18:40' : timeframe === '24h' ? '22:15' : timeframe === '7d' ? '24:50' : '26:10';

  const avgEngagement = Math.round(
    series.reduce((sum, p) => sum + p.engagement, 0) / series.length
  );

  // Build SVG polyline/area coordinates
  const svgW = 680;
  const svgH = 220;
  const padX = 24;
  const padY = 24;
  const maxVal = Math.max(...series.map((s) => s.viewers), 1);

  const points = series.map((pt, idx) => {
    const x =
      series.length === 1
        ? svgW / 2
        : padX + (idx / (series.length - 1)) * (svgW - padX * 2);
    const y = svgH - padY - (pt.viewers / maxVal) * (svgH - padY * 2);
    return { x, y, ...pt };
  });

  const linePath = points.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x} ${svgH - padY} L ${points[0].x} ${
          svgH - padY
        } Z`
      : '';

  const activePoint = hoveredIdx !== null ? points[hoveredIdx] : points[points.length - 1];

  const radiusClass = getRadiusClass(identity.radiusStyle);
  const btnRadiusClass = getButtonRadiusClass(identity.radiusStyle);
  const surfaceClasses = getSurfaceClasses(identity.surfaceTone);

  return (
    <section style={getIdentityInlineStyle(identity)} className="space-y-6">
      {/* Header + Timeframe Filter */}
      <div
        className={`border p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 ${surfaceClasses} ${radiusClass}`}
      >
        <div>
          <h1 className="text-xl font-bold">{identity.interfaceTitle}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            رصد دقيق لنسب المشاهدة، توزيع الجودات، والتفاعل الإقليمي في عمّان والقاهرة والقدس وبغداد.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg shrink-0">
          {TIMEFRAMES.map((tf) => (
            <button
              key={tf.id}
              type="button"
              onClick={() => {
                setTimeframe(tf.id);
                setHoveredIdx(null);
              }}
              style={
                timeframe === tf.id
                  ? { backgroundColor: identity.accentColor, color: '#ffffff' }
                  : undefined
              }
              className={`px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${btnRadiusClass} ${
                timeframe === tf.id
                  ? ''
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              {tf.label}
            </button>
          ))}
        </div>
      </div>

      {/* 4 KPI Summary Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className={`border p-4 ${surfaceClasses} ${radiusClass}`}>
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>المشاهدون على الهواء الآن</span>
            <Users className="w-4 h-4" style={{ color: identity.accentColor }} />
          </div>
          <div className="text-2xl font-bold font-mono-tabular mt-2">
            {viewerCount.toLocaleString('en-US')}
          </div>
          <div className="text-xs text-emerald-600 dark:text-emerald-400 mt-1">
            +12.4% عن متوسط الساعة السابقة
          </div>
        </div>

        <div className={`border p-4 ${surfaceClasses} ${radiusClass}`}>
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>إجمالي المشاهدات ({TIMEFRAMES.find((t) => t.id === timeframe)?.label})</span>
            <TrendingUp className="w-4 h-4" style={{ color: identity.accentColor }} />
          </div>
          <div className="text-2xl font-bold font-mono-tabular mt-2">
            {totalViews.toLocaleString('en-US')}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            متوسط مدة البقاء: {avgWatchMinutes} دقيقة
          </div>
        </div>

        <div className={`border p-4 ${surfaceClasses} ${radiusClass}`}>
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>معدل التفاعل والاحتفاظ</span>
            <BarChart3 className="w-4 h-4" style={{ color: identity.secondaryColor }} />
          </div>
          <div className="text-2xl font-bold font-mono-tabular mt-2">{avgEngagement}%</div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            نسبة إكمال البرامج المجدولة
          </div>
        </div>

        <div className={`border p-4 ${surfaceClasses} ${radiusClass}`}>
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>المشاركات والتنبيهات المرسلة</span>
            <Share2 className="w-4 h-4" style={{ color: identity.secondaryColor }} />
          </div>
          <div className="text-2xl font-bold font-mono-tabular mt-2">
            {(342 + shareCount).toLocaleString('en-US')}
          </div>
          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            {notificationsSentCount} إشعار ذكي نشط للجمهور
          </div>
        </div>
      </div>

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Audience Trend Chart */}
        <div className={`lg:col-span-8 border p-5 space-y-4 ${surfaceClasses} ${radiusClass}`}>
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-200 dark:border-slate-800 pb-3">
            <div>
              <h2 className="text-base font-bold">منحنى المشاهدات وتفاعل الجمهور</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                مرر المؤشر على النقاط لعرض القراءة التفصيلية
              </p>
            </div>
            {activePoint && (
              <div className="text-xs font-mono-tabular bg-slate-100 dark:bg-slate-800 px-3 py-1.5 rounded-md">
                {activePoint.label} · {activePoint.viewers.toLocaleString('en-US')} مشاهد · تفاعل{' '}
                {activePoint.engagement}%
              </div>
            )}
          </div>

          <div className="w-full overflow-hidden">
            <svg viewBox={`0 0 ${svgW} ${svgH}`} className="w-full h-56 overflow-visible">
              <defs>
                <linearGradient id="audienceAreaGrad" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor={identity.accentColor} stopOpacity="0.28" />
                  <stop offset="100%" stopColor={identity.accentColor} stopOpacity="0.01" />
                </linearGradient>
              </defs>

              {/* Horizontal Gridlines */}
              {[0.25, 0.5, 0.75, 1].map((ratio) => {
                const y = svgH - padY - ratio * (svgH - padY * 2);
                return (
                  <line
                    key={ratio}
                    x1={padX}
                    x2={svgW - padX}
                    y1={y}
                    y2={y}
                    stroke="currentColor"
                    className="text-slate-200 dark:text-slate-800"
                    strokeDasharray="4 4"
                  />
                );
              })}

              <path d={areaPath} fill="url(#audienceAreaGrad)" />
              <path
                d={linePath}
                fill="none"
                stroke={identity.accentColor}
                strokeWidth={2.5}
                strokeLinejoin="round"
              />

              {points.map((pt, idx) => (
                <g key={pt.label}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={hoveredIdx === idx ? 6 : 4}
                    fill={identity.accentColor}
                    className="cursor-pointer transition-all"
                    onMouseEnter={() => setHoveredIdx(idx)}
                  />
                  <text
                    x={pt.x}
                    y={svgH - 4}
                    textAnchor="middle"
                    className="fill-slate-500 dark:fill-slate-400 text-[11px]"
                  >
                    {pt.label}
                  </text>
                </g>
              ))}
            </svg>
          </div>
        </div>

        {/* Regional Viewership + Quality Distribution */}
        <div className={`lg:col-span-4 border p-5 space-y-5 ${surfaceClasses} ${radiusClass}`}>
          <div>
            <div className="flex items-center gap-2 border-b border-slate-200 dark:border-slate-800 pb-2.5 mb-3">
              <Globe2 className="w-4 h-4" style={{ color: identity.accentColor }} />
              <h2 className="text-sm font-bold">التوزيع الجغرافي للمشاهدين</h2>
            </div>

            <div className="space-y-3">
              {regional.map((item) => (
                <div key={item.city} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold">{item.city}</span>
                    <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                      {item.viewers.toLocaleString('en-US')} ({item.sharePercent}%)
                    </span>
                  </div>
                  <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-300"
                      style={{
                        width: `${item.sharePercent}%`,
                        backgroundColor: identity.accentColor,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 dark:border-slate-800">
            <h3 className="text-sm font-bold mb-3">استهلاك جودات البث</h3>
            <div className="space-y-2.5">
              {QUALITY_BREAKDOWN.map((q) => (
                <div key={q.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span>{q.label}</span>
                    <span className="font-mono-tabular text-slate-500 dark:text-slate-400">
                      {q.share}%
                    </span>
                  </div>
                  <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${q.share}%`,
                        backgroundColor: identity.secondaryColor,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Program-level Analytics Table */}
      <div className={`border p-5 space-y-4 ${surfaceClasses} ${radiusClass}`}>
        <h2 className="text-base font-bold">أداء البرامج والمواد المعروضة</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-right border-collapse">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-slate-400">
                <th className="py-2.5 px-2 font-semibold">البرنامج</th>
                <th className="py-2.5 px-2 font-semibold">التصنيف</th>
                <th className="py-2.5 px-2 font-semibold">الترخيص</th>
                <th className="py-2.5 px-2 font-semibold">المشاهدات</th>
                <th className="py-2.5 px-2 font-semibold">معدل الإكمال</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs sm:text-sm">
              {videos.map((v) => (
                <tr key={v.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="py-3 px-2 font-semibold max-w-md truncate">{v.title}</td>
                  <td className="py-3 px-2 text-slate-500 dark:text-slate-400">{v.category}</td>
                  <td className="py-3 px-2 text-slate-500 dark:text-slate-400">{v.license}</td>
                  <td className="py-3 px-2 font-mono-tabular">
                    {v.playsCount.toLocaleString('en-US')}
                  </td>
                  <td className="py-3 px-2 font-mono-tabular font-semibold">
                    {v.completionRate}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
