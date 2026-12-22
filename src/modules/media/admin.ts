// Panel bileşenleri: yalnız /admin içe aktarır. index.ts'te dururken ziyaretçi sayfaları (sunucu bileşeni) index'i içe aktarınca
// Next bu istemci bileşenlerini de her sayfanın paketine ekliyordu (ana sayfada 30+ panel formu).
export { MediaCard } from './components/admin/MediaCard';
export { UploadForm } from './components/admin/UploadForm';
export { MediaPicker, type PickerOption, type PickerKind } from './components/admin/MediaPicker';
