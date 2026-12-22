// Panel bileşenleri: yalnız /admin içe aktarır. index.ts'te dururken ziyaretçi sayfaları (sunucu bileşeni) index'i içe aktarınca
// Next bu istemci bileşenlerini de her sayfanın paketine ekliyordu (ana sayfada 30+ panel formu).
export { AdminShell } from './components/admin/AdminShell';
export { ActionMessage, FieldError, FormSection, LocalizedField, MediaSelect, PublishFields, type MediaOption, type PublishValue } from './components/admin/fields';
export { AdminPageHeader } from './components/admin/AdminPageHeader';
export { StatusBadge } from './components/admin/StatusBadge';
export { ContentTable, type ContentRow } from './components/admin/ContentTable';
export { Thumb, type ThumbSrc } from './components/admin/Thumb';
