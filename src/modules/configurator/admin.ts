// Panel bileşenleri: yalnız /admin içe aktarır. index.ts'te dururken ziyaretçi sayfaları (sunucu bileşeni) index'i içe aktarınca
// Next bu istemci bileşenlerini de her sayfanın paketine ekliyordu (ana sayfada 30+ panel formu).
export { SteelProfileForm } from './components/admin/SteelProfileForm';
export { RulesForm } from './components/admin/RulesForm';
export { EngineRuleForm } from './components/admin/EngineRuleForm';
