// Panel bileşenleri: yalnız /admin içe aktarır. index.ts'te dururken ziyaretçi sayfaları (sunucu bileşeni) index'i içe aktarınca
// Next bu istemci bileşenlerini de her sayfanın paketine ekliyordu (ana sayfada 30+ panel formu).
export { PagesSettingsForm } from './components/admin/PagesSettingsForm';
export { HomePageSettingsForm } from './components/admin/HomePageSettingsForm';
export { SettingsForm } from './components/admin/SettingsForm';
export { ModulesForm } from './components/admin/ModulesForm';
export { CookieBannerForm, MaintenanceForm, SeoSettingsForm } from './components/admin/ExtraSettingsForms';
export { SocialLinksForm } from './components/admin/SocialLinksForm';
