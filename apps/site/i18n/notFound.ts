import type { Locale } from './config';

/** 404 copy for every language. Kept apart from the main dictionaries so the 404 page stays small. */
export const notFoundText: Record<Locale, { title: string; body: string; home: string; docs: string }> = {
  en: {
    title: 'Page not found',
    body: 'This page does not exist or has moved.',
    home: 'Back to home',
    docs: 'Read the docs',
  },
  'pt-PT': {
    title: 'Página não encontrada',
    body: 'Esta página não existe ou foi movida.',
    home: 'Voltar ao início',
    docs: 'Ler a documentação',
  },
  'pt-BR': {
    title: 'Página não encontrada',
    body: 'Esta página não existe ou mudou de endereço.',
    home: 'Voltar para o início',
    docs: 'Ler a documentação',
  },
  es: {
    title: 'Página no encontrada',
    body: 'Esta página no existe o se ha movido.',
    home: 'Volver al inicio',
    docs: 'Leer la documentación',
  },
  fr: {
    title: 'Page introuvable',
    body: 'Cette page n’existe pas ou a été déplacée.',
    home: 'Retour à l’accueil',
    docs: 'Lire la documentation',
  },
  de: {
    title: 'Seite nicht gefunden',
    body: 'Diese Seite existiert nicht oder wurde verschoben.',
    home: 'Zur Startseite',
    docs: 'Zur Dokumentation',
  },
  it: {
    title: 'Pagina non trovata',
    body: 'Questa pagina non esiste o è stata spostata.',
    home: 'Torna alla home',
    docs: 'Leggi la documentazione',
  },
  ja: {
    title: 'ページが見つかりません',
    body: 'このページは存在しないか、移動しました。',
    home: 'ホームに戻る',
    docs: 'ドキュメントを読む',
  },
  ko: {
    title: '페이지를 찾을 수 없습니다',
    body: '이 페이지는 존재하지 않거나 이동되었습니다.',
    home: '홈으로 돌아가기',
    docs: '문서 보기',
  },
  'zh-TW': {
    title: '找不到頁面',
    body: '這個頁面不存在或已移動。',
    home: '回到首頁',
    docs: '閱讀文件',
  },
  id: {
    title: 'Halaman tidak ditemukan',
    body: 'Halaman ini tidak ada atau sudah dipindahkan.',
    home: 'Kembali ke beranda',
    docs: 'Baca dokumentasi',
  },
};
