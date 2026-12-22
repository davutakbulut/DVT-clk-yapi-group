// Panel bileşenleri: yalnız /admin içe aktarır. index.ts'te dururken ziyaretçi sayfaları (sunucu bileşeni) index'i içe aktarınca
// Next bu istemci bileşenlerini de her sayfanın paketine ekliyordu (ana sayfada 30+ panel formu).
export { SaleForm } from './components/admin/SaleForm';
export { ConvertLeadToSaleButton, ProjectFromSaleButton } from './components/admin/SaleButtons';
export { SalesForCustomer } from './components/admin/SalesForCustomer';
