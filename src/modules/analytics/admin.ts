// Panel bileşenleri: yalnız /admin içe aktarır. index.ts'te dururken ziyaretçi sayfaları (sunucu bileşeni) index'i içe aktarınca
// Next bu istemci bileşenlerini de her sayfanın paketine ekliyordu (ana sayfada 30+ panel formu).
export { AnalyticsSettingsForm } from './components/admin/AnalyticsAdmin';
export { AnalyticsOverview } from './components/admin/AnalyticsOverview';
export { HeatmapPanels, FunnelResultTable, FormStatsTable, JourneyPanels } from './components/admin/InsightViews';
export { FunnelForm } from './components/admin/FunnelForm';
