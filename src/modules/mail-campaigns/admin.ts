// Panel bileşenleri: yalnız /admin içe aktarır. index.ts'te dururken ziyaretçi sayfaları (sunucu bileşeni) index'i içe aktarınca
// Next bu istemci bileşenlerini de her sayfanın paketine ekliyordu (ana sayfada 30+ panel formu).
export { CampaignForm } from './components/admin/CampaignForm';
export { CampaignStatusBadge } from './components/admin/CampaignStatusBadge';
export { AutoRefresh } from './components/admin/AutoRefresh';
export { SuppressionForm } from './components/admin/SuppressionForm';
export { BulkSettingsForm } from './components/admin/BulkSettingsForm';
export { TemplateForm } from './components/admin/TemplateForm';
